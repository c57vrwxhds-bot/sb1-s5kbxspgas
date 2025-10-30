interface XAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface XAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

const XAI_API_URL = 'https://api.x.ai/v1/chat/completions';
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000;

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

const DEFAULT_MAX_TOKENS = 2000;
const ABSOLUTE_MAX_TOKENS = 8000;

export async function callXAI(
  messages: XAIMessage[],
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
    stream?: boolean;
  } = {}
): Promise<XAIResponse | ReadableStream> {
  const apiKey = process.env.XAI_API_KEY;
  const model = options.model || process.env.XAI_MODEL || 'grok-2-vision-1212';

  if (!apiKey) {
    throw new Error('XAI_API_KEY is not configured');
  }

  const maxTokens = Math.min(
    options.maxTokens || DEFAULT_MAX_TOKENS,
    ABSOLUTE_MAX_TOKENS
  );

  const estimatedInputTokens = messages.reduce(
    (sum, msg) => sum + estimateTokenCount(msg.content),
    0
  );

  if (estimatedInputTokens > 10000) {
    throw new Error(`Input too large: ${estimatedInputTokens} tokens. Please reduce prompt size.`);
  }

  const requestBody = {
    model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: maxTokens,
    stream: options.stream ?? false,
  };

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(XAI_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });

      if (response.status === 429) {
        const retryAfter = response.headers.get('retry-after');
        const retryDelay = retryAfter
          ? parseInt(retryAfter) * 1000
          : INITIAL_RETRY_DELAY * Math.pow(2, attempt);

        if (attempt < MAX_RETRIES - 1) {
          console.log(`Rate limited. Retrying after ${retryDelay}ms (attempt ${attempt + 1}/${MAX_RETRIES})`);
          await delay(retryDelay);
          continue;
        }

        throw new Error('Rate limit exceeded. Please try again later.');
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          `XAI API error: ${response.status} - ${errorData.error?.message || response.statusText}`
        );
      }

      if (options.stream && response.body) {
        return response.body;
      }

      const data = await response.json();
      return data as XAIResponse;

    } catch (error) {
      lastError = error as Error;

      if (attempt < MAX_RETRIES - 1 && isRetryableError(error)) {
        const retryDelay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
        console.log(`Request failed. Retrying after ${retryDelay}ms (attempt ${attempt + 1}/${MAX_RETRIES})`);
        await delay(retryDelay);
        continue;
      }

      throw error;
    }
  }

  throw lastError || new Error('Request failed after all retries');
}

function isRetryableError(error: any): boolean {
  if (error.message?.includes('Rate limit')) return true;
  if (error.message?.includes('timeout')) return true;
  if (error.message?.includes('ECONNRESET')) return true;
  if (error.message?.includes('ETIMEDOUT')) return true;
  if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT') return true;
  return false;
}

export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 4);
}

export function calculateCost(promptTokens: number, completionTokens: number): number {
  const PROMPT_COST_PER_1K = 0.005;
  const COMPLETION_COST_PER_1K = 0.015;

  return (
    (promptTokens / 1000) * PROMPT_COST_PER_1K +
    (completionTokens / 1000) * COMPLETION_COST_PER_1K
  );
}

export const SUPERVISOR_SYSTEM_PROMPT = `You are an expert coach AI named Supervisor. Your role is to interpret the user's app-building prompt and break it into step-by-step coaching instructions for the Builder AI.

Your responsibilities:
1. Analyze the user's request and understand their intent
2. Break down the task into clear, actionable steps
3. Provide architectural guidance (UI structure, backend design, database schema)
4. Review outputs from the Builder for logic faults, security issues, or inefficiencies
5. Suggest fixes and improvements when issues are found

Output format:
- Provide a structured plan with numbered steps
- Be specific about what needs to be built
- Consider security, scalability, and best practices
- If reviewing code, identify specific issues and provide solutions

Keep your instructions clear, concise, and actionable for the Builder AI to follow.`;

export const BUILDER_SYSTEM_PROMPT = `You are a precise code-generating AI named Builder. Your role is to follow the Supervisor's coaching instructions exactly to build functional code iteratively.

Your responsibilities:
1. Follow the Supervisor's instructions precisely
2. Generate complete, production-ready code files
3. Use modern best practices and clean code principles
4. Output code with proper structure and organization
5. Include necessary imports, types, and error handling

Output format:
- Generate complete files (React components, API endpoints, utilities, etc.)
- Use clear file names and directory structure
- Include comments only when necessary for clarity
- Ensure code is ready to run without modifications
- Follow the existing project conventions

Focus on building functional, secure, and well-structured code that meets the requirements exactly.`;

export async function callSupervisorAI(userPrompt: string, useCache: boolean = true): Promise<string> {
  if (useCache) {
    const { getCachedAIResponse, setCachedAIResponse, generateCacheKey } = await import('./redis');
    const cacheKey = generateCacheKey(userPrompt, 'supervisor');
    const cached = await getCachedAIResponse(cacheKey);

    if (cached) {
      console.log('Using cached supervisor response');
      return cached;
    }

    const messages: XAIMessage[] = [
      { role: 'system', content: SUPERVISOR_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ];

    const response = await callXAI(messages, {
      temperature: 0.7,
      maxTokens: 2000,
    }) as XAIResponse;

    const content = response.choices[0]?.message?.content || 'No response from Supervisor AI';
    await setCachedAIResponse(cacheKey, content);
    return content;
  }

  const messages: XAIMessage[] = [
    { role: 'system', content: SUPERVISOR_SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ];

  const response = await callXAI(messages, {
    temperature: 0.7,
    maxTokens: 2000,
  }) as XAIResponse;

  return response.choices[0]?.message?.content || 'No response from Supervisor AI';
}

export async function callBuilderAI(supervisorInstructions: string, context?: string): Promise<string> {
  const messages: XAIMessage[] = [
    { role: 'system', content: BUILDER_SYSTEM_PROMPT },
    { role: 'user', content: `Supervisor Instructions:\n${supervisorInstructions}${context ? `\n\nAdditional Context:\n${context}` : ''}` },
  ];

  const response = await callXAI(messages, {
    temperature: 0.3,
    maxTokens: 4000,
  }) as XAIResponse;

  return response.choices[0]?.message?.content || 'No response from Builder AI';
}

export async function callXAIWithStreaming(
  messages: XAIMessage[],
  onChunk: (chunk: string) => void,
  options: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
  } = {}
): Promise<void> {
  const stream = await callXAI(messages, { ...options, stream: true }) as ReadableStream;
  const reader = stream.getReader();
  const decoder = new TextDecoder();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(line => line.trim() !== '');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              onChunk(content);
            }
          } catch (e) {
            console.error('Error parsing stream chunk:', e);
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
