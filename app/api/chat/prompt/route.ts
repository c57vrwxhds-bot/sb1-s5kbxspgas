import { NextRequest } from 'next/server';
import { callXAI } from '@/lib/xai';
import {
  getSessionState,
  setSessionState,
  appendToSessionHistory,
  createBreakpoint,
  getBreakpoint,
  setCurrentBreakpoint,
  type BreakpointState
} from '@/lib/redis';

const SUPERVISOR_PROMPT = `You are an expert coach AI named Supervisor. Your role is to interpret the user's app-building prompt and break it into step-by-step coaching instructions for the Builder AI.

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

const BUILDER_PROMPT = `You are a precise code-generating AI named Builder. Your role is to follow the Supervisor's coaching instructions exactly to build functional code iteratively.

Your responsibilities:
1. Follow the Supervisor's instructions precisely
2. Generate complete, production-ready code files
3. Use modern best practices and clean code principles
4. Output code with proper structure and organization
5. Include necessary imports, types, and error handling

Output format:
- Generate complete files in JSON format
- Use this structure: {"files": [{"path": "src/Component.tsx", "content": "...code..."}]}
- Ensure code is ready to run without modifications
- Follow the existing project conventions

Focus on building functional, secure, and well-structured code that meets the requirements exactly.`;

const REVIEW_PROMPT = `Analyze this code for faults, security issues, and inefficiencies:

{CODE}

List all issues found and suggest specific improvements. Be thorough but concise.`;

const MAX_ITERATIONS = 3;

interface OrchestrationStep {
  type: 'status' | 'supervisor' | 'builder' | 'review' | 'error' | 'done' | 'code' | 'validation' | 'deployment';
  content: string;
  iteration?: number;
  codeFiles?: Array<{ path: string; content: string }>;
  deployment?: {
    url?: string;
    downloadUrl?: string;
    status?: string;
  };
}

async function callSupervisorAI(prompt: string): Promise<string> {
  const response = await callXAI(
    [
      { role: 'system', content: SUPERVISOR_PROMPT },
      { role: 'user', content: prompt }
    ],
    { temperature: 0.7, maxTokens: 2000 }
  );

  if ('choices' in response) {
    return response.choices[0].message.content;
  }

  throw new Error('Invalid response from Supervisor AI');
}

async function callBuilderAI(supervisorInstructions: string): Promise<string> {
  const response = await callXAI(
    [
      { role: 'system', content: BUILDER_PROMPT },
      { role: 'user', content: `Supervisor Instructions:\n${supervisorInstructions}` }
    ],
    { temperature: 0.5, maxTokens: 3000 }
  );

  if ('choices' in response) {
    return response.choices[0].message.content;
  }

  throw new Error('Invalid response from Builder AI');
}

async function reviewCode(code: string): Promise<string> {
  const response = await callXAI(
    [
      { role: 'system', content: SUPERVISOR_PROMPT },
      { role: 'user', content: REVIEW_PROMPT.replace('{CODE}', code) }
    ],
    { temperature: 0.7, maxTokens: 1500 }
  );

  if ('choices' in response) {
    return response.choices[0].message.content;
  }

  throw new Error('Invalid response from code review');
}

function extractCodeFiles(builderOutput: string): Array<{ path: string; content: string }> | null {
  try {
    const jsonMatch = builderOutput.match(/\{[\s\S]*"files"[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return parsed.files || null;
    }

    const codeBlocks: Array<{ path: string; content: string }> = [];
    const fileRegex = /```(?:typescript|javascript|tsx|jsx|ts|js)?\s*(?:\/\/)?\s*(.+?\.(?:tsx?|jsx?))\s*\n([\s\S]*?)```/g;
    let match;

    while ((match = fileRegex.exec(builderOutput)) !== null) {
      codeBlocks.push({
        path: match[1].trim(),
        content: match[2].trim()
      });
    }

    return codeBlocks.length > 0 ? codeBlocks : null;
  } catch (error) {
    console.error('Error extracting code files:', error);
    return null;
  }
}

function hasCriticalIssues(reviewResponse: string): boolean {
  const criticalKeywords = [
    'security issue',
    'vulnerability',
    'critical error',
    'logic fault',
    'must fix',
    'serious problem',
    'will not work',
    'breaks'
  ];

  const lowerReview = reviewResponse.toLowerCase();
  return criticalKeywords.some(keyword => lowerReview.includes(keyword));
}

async function waitForBreakpointResolution(breakpointId: string): Promise<BreakpointState> {
  return new Promise((resolve, reject) => {
    const checkInterval = setInterval(async () => {
      const breakpoint = await getBreakpoint(breakpointId);

      if (!breakpoint) {
        clearInterval(checkInterval);
        reject(new Error('Breakpoint not found'));
        return;
      }

      if (breakpoint.status !== 'pending') {
        clearInterval(checkInterval);
        resolve(breakpoint);
      }
    }, 500);

    setTimeout(() => {
      clearInterval(checkInterval);
      reject(new Error('Breakpoint resolution timeout'));
    }, 300000);
  });
}

async function orchestrateAIs(
  userPrompt: string,
  sessionId: string,
  sendStep: (step: OrchestrationStep) => void
): Promise<void> {
  let sessionState = await getSessionState(sessionId);

  if (!sessionState) {
    sessionState = {
      userId: sessionId,
      sessionId,
      history: [],
      iterationCount: 0,
      lastUpdated: Date.now(),
      breakpointsEnabled: false
    };
    await setSessionState(sessionId, sessionState);
  }

  await appendToSessionHistory(sessionId, {
    role: 'user',
    content: userPrompt
  });

  sendStep({ type: 'status', content: 'Supervisor AI analyzing your request...' });

  let supervisorInstructions = await callSupervisorAI(userPrompt);

  await appendToSessionHistory(sessionId, {
    role: 'supervisor',
    content: supervisorInstructions
  });

  sendStep({
    type: 'supervisor',
    content: supervisorInstructions,
    iteration: 1
  });

  if (sessionState.breakpointsEnabled) {
    const breakpointId = `bp-${sessionId}-supervisor-${Date.now()}`;
    const breakpoint: BreakpointState = {
      id: breakpointId,
      sessionId,
      type: 'supervisor-planning',
      stage: 'Supervisor has completed the planning phase',
      content: supervisorInstructions,
      iteration: 1,
      status: 'pending',
      createdAt: Date.now()
    };

    await createBreakpoint(breakpoint);
    await setCurrentBreakpoint(sessionId, breakpointId);

    sendStep({
      type: 'status',
      content: 'Breakpoint triggered: Awaiting user review of supervisor plan...'
    });

    const resolvedBreakpoint = await waitForBreakpointResolution(breakpointId);

    if (resolvedBreakpoint.status === 'aborted') {
      sendStep({ type: 'error', content: 'Workflow aborted by user' });
      return;
    }

    if (resolvedBreakpoint.status === 'edited' && resolvedBreakpoint.userEdits?.content) {
      supervisorInstructions = resolvedBreakpoint.userEdits.content;
      sendStep({
        type: 'status',
        content: 'User edited supervisor plan. Continuing with updated instructions...'
      });
    }
  }

  let currentInstructions = supervisorInstructions;
  let builderOutput = '';
  let codeFiles: Array<{ path: string; content: string }> | null = null;

  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration++) {
    sendStep({
      type: 'status',
      content: `Builder AI generating code (Iteration ${iteration}/${MAX_ITERATIONS})...`,
      iteration
    });

    builderOutput = await callBuilderAI(currentInstructions);

    await appendToSessionHistory(sessionId, {
      role: 'builder',
      content: builderOutput
    });

    codeFiles = extractCodeFiles(builderOutput);

    sendStep({
      type: 'builder',
      content: builderOutput,
      iteration,
      codeFiles: codeFiles || undefined
    });

    if (codeFiles && codeFiles.length > 0) {
      sendStep({
        type: 'code',
        content: `Generated ${codeFiles.length} file(s)`,
        codeFiles,
        iteration
      });
    }

    if (sessionState.breakpointsEnabled) {
      const breakpointId = `bp-${sessionId}-builder-${iteration}-${Date.now()}`;
      const breakpoint: BreakpointState = {
        id: breakpointId,
        sessionId,
        type: 'builder-generation',
        stage: `Builder has completed code generation (Iteration ${iteration})`,
        content: builderOutput,
        iteration,
        codeFiles: codeFiles || undefined,
        status: 'pending',
        createdAt: Date.now()
      };

      await createBreakpoint(breakpoint);
      await setCurrentBreakpoint(sessionId, breakpointId);

      sendStep({
        type: 'status',
        content: 'Breakpoint triggered: Awaiting user review of generated code...'
      });

      const resolvedBreakpoint = await waitForBreakpointResolution(breakpointId);

      if (resolvedBreakpoint.status === 'aborted') {
        sendStep({ type: 'error', content: 'Workflow aborted by user' });
        return;
      }

      if (resolvedBreakpoint.status === 'edited') {
        if (resolvedBreakpoint.userEdits?.content) {
          builderOutput = resolvedBreakpoint.userEdits.content;
        }
        if (resolvedBreakpoint.userEdits?.codeFiles) {
          codeFiles = resolvedBreakpoint.userEdits.codeFiles;
        }
        sendStep({
          type: 'status',
          content: 'User edited builder output. Continuing with updated code...'
        });
      }
    }

    if (iteration < MAX_ITERATIONS) {
      sendStep({
        type: 'status',
        content: `Supervisor AI reviewing code (Iteration ${iteration})...`,
        iteration
      });

      const codeToReview = codeFiles
        ? codeFiles.map(f => `File: ${f.path}\n\`\`\`\n${f.content}\n\`\`\``).join('\n\n')
        : builderOutput;

      const reviewResponse = await reviewCode(codeToReview);

      sendStep({
        type: 'review',
        content: reviewResponse,
        iteration
      });

      const hasIssues = hasCriticalIssues(reviewResponse);

      if (sessionState.breakpointsEnabled) {
        const breakpointId = `bp-${sessionId}-review-${iteration}-${Date.now()}`;
        const breakpoint: BreakpointState = {
          id: breakpointId,
          sessionId,
          type: 'code-review',
          stage: `Code review completed (Iteration ${iteration})`,
          content: reviewResponse,
          iteration,
          metadata: { hasIssues },
          status: 'pending',
          createdAt: Date.now()
        };

        await createBreakpoint(breakpoint);
        await setCurrentBreakpoint(sessionId, breakpointId);

        sendStep({
          type: 'status',
          content: 'Breakpoint triggered: Awaiting user decision on review results...'
        });

        const resolvedBreakpoint = await waitForBreakpointResolution(breakpointId);

        if (resolvedBreakpoint.status === 'aborted') {
          sendStep({ type: 'error', content: 'Workflow aborted by user' });
          return;
        }
      }

      if (!hasIssues) {
        sendStep({
          type: 'status',
          content: 'Code review passed! No critical issues found.',
          iteration
        });
        break;
      }

      currentInstructions = `Previous attempt had issues. Review feedback:\n\n${reviewResponse}\n\nPlease fix these issues and regenerate the code following the original requirements:\n${supervisorInstructions}`;

      sessionState.iterationCount = iteration;
      await setSessionState(sessionId, sessionState);
    }
  }

  if (codeFiles && codeFiles.length > 0) {
    sendStep({
      type: 'status',
      content: 'Validating generated code...'
    });

    try {
      const validateResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/deploy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'validate',
          projectName: userPrompt.substring(0, 50).replace(/[^a-zA-Z0-9\s]/g, '').trim() || 'ai-generated-app',
          builderOutput,
        }),
      });

      const validateData = await validateResponse.json();

      if (validateData.success && validateData.validation.isValid) {
        sendStep({
          type: 'validation',
          content: `Code validation passed!\n${validateData.validation.warnings.length > 0 ? 'Warnings: ' + validateData.validation.warnings.join(', ') : 'No warnings.'}`,
        });

        sendStep({
          type: 'status',
          content: 'Attempting deployment to Vercel...'
        });

        const deployResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/deploy`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'deploy',
            projectName: userPrompt.substring(0, 50).replace(/[^a-zA-Z0-9\s]/g, '').trim() || 'ai-generated-app',
            builderOutput,
          }),
        });

        const deployData = await deployResponse.json();

        if (deployData.success) {
          sendStep({
            type: 'deployment',
            content: `Deployment successful! Your app is live at: ${deployData.deployment.url}`,
            deployment: {
              url: deployData.deployment.url,
              status: 'success',
            },
          });
        } else {
          sendStep({
            type: 'deployment',
            content: `Deployment not available. ${deployData.error || 'Download the project instead.'}\nGenerate download link...`,
            deployment: {
              downloadUrl: '/api/deploy?action=download',
              status: 'fallback',
            },
          });
        }
      } else {
        sendStep({
          type: 'validation',
          content: `Code validation failed:\n${validateData.validation?.errors.join('\n') || 'Unknown errors'}`,
        });
      }
    } catch (error: any) {
      sendStep({
        type: 'error',
        content: `Deployment preparation failed: ${error.message}`,
      });
    }
  }

  sendStep({ type: 'done', content: 'Orchestration complete!' });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { prompt, mode, stream, sessionId } = body;

  if (!prompt) {
    return new Response(JSON.stringify({ error: 'Prompt is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const xaiConfigured = process.env.XAI_API_KEY && process.env.XAI_API_KEY !== 'your-xai-api-key-here';

  if (!xaiConfigured) {
    const fallbackResponse = `I'm running in demo mode. You asked: "${prompt}"\n\nTo enable full AI capabilities with the Supervisor-Builder system:\n1. Add your xAI API key to the .env file (XAI_API_KEY)\n2. Restart the server\n\nThe Supervisor AI will then analyze your request and coach the Builder AI to generate complete, production-ready code.`;

    return new Response(JSON.stringify({
      response: fallbackResponse,
      timestamp: new Date().toISOString(),
      demo: true
    }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    if (stream && mode === 'full-chain') {
      const encoder = new TextEncoder();
      const streamResponse = new ReadableStream({
        async start(controller) {
          const sendStep = (step: OrchestrationStep) => {
            try {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify(step)}\n\n`));
            } catch (error) {
              console.error('Error encoding step:', error);
            }
          };

          try {
            await orchestrateAIs(prompt, sessionId || `session-${Date.now()}`, sendStep);
          } catch (error: any) {
            console.error('Orchestration error:', error);
            sendStep({
              type: 'error',
              content: error.message || 'Retry needed - orchestration failed'
            });
          } finally {
            controller.close();
          }
        }
      });

      return new Response(streamResponse, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    }

    if (mode === 'supervisor-builder' || mode === 'full-chain') {
      const steps: OrchestrationStep[] = [];

      const sendStep = (step: OrchestrationStep) => {
        steps.push(step);
      };

      await orchestrateAIs(prompt, sessionId || `session-${Date.now()}`, sendStep);

      return new Response(JSON.stringify({
        steps,
        timestamp: new Date().toISOString()
      }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supervisorResponse = await callSupervisorAI(prompt);

    return new Response(JSON.stringify({
      response: supervisorResponse,
      timestamp: new Date().toISOString()
    }), {
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    console.error('AI processing error:', error);
    return new Response(JSON.stringify({
      error: error.message || 'Retry needed - AI processing failed',
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
