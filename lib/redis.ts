import Redis from 'ioredis';

let redis: Redis | null = null;

export function getRedisClient(): Redis | null {
  if (process.env.REDIS_URL) {
    if (!redis) {
      redis = new Redis(process.env.REDIS_URL, {
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: true,
      });

      redis.on('error', (err) => {
        console.error('Redis connection error:', err);
      });

      redis.on('connect', () => {
        console.log('Redis connected successfully');
      });
    }
    return redis;
  }

  console.warn('Redis not configured, using in-memory fallback');
  return null;
}

export interface BreakpointState {
  id: string;
  sessionId: string;
  type: 'supervisor-planning' | 'builder-generation' | 'code-review' | 'iteration-complete';
  stage: string;
  content: string;
  iteration?: number;
  codeFiles?: Array<{ path: string; content: string }>;
  metadata?: Record<string, any>;
  status: 'pending' | 'approved' | 'edited' | 'aborted';
  userEdits?: {
    content?: string;
    codeFiles?: Array<{ path: string; content: string }>;
  };
  createdAt: number;
  resolvedAt?: number;
}

interface SessionState {
  userId: string;
  sessionId: string;
  history: Array<{
    role: 'user' | 'supervisor' | 'builder';
    content: string;
    timestamp: number;
  }>;
  iterationCount: number;
  lastUpdated: number;
  currentBreakpoint?: string;
  breakpointsEnabled: boolean;
}

const inMemoryStore = new Map<string, SessionState>();
const breakpointStore = new Map<string, BreakpointState>();
const aiCacheStore = new Map<string, { response: string; timestamp: number }>();

const AI_CACHE_TTL = 60 * 60 * 24;
const MAX_CACHE_SIZE = 1000;

export async function getSessionState(sessionId: string): Promise<SessionState | null> {
  const client = getRedisClient();

  if (client) {
    try {
      await client.connect();
      const data = await client.get(`session:${sessionId}`);
      if (data) {
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Redis get error:', error);
    }
  }

  return inMemoryStore.get(sessionId) || null;
}

export async function setSessionState(sessionId: string, state: SessionState): Promise<void> {
  const client = getRedisClient();

  if (client) {
    try {
      await client.connect();
      await client.set(
        `session:${sessionId}`,
        JSON.stringify(state),
        'EX',
        3600
      );
    } catch (error) {
      console.error('Redis set error:', error);
      inMemoryStore.set(sessionId, state);
    }
  } else {
    inMemoryStore.set(sessionId, state);
  }
}

export async function deleteSessionState(sessionId: string): Promise<void> {
  const client = getRedisClient();

  if (client) {
    try {
      await client.connect();
      await client.del(`session:${sessionId}`);
    } catch (error) {
      console.error('Redis delete error:', error);
    }
  }

  inMemoryStore.delete(sessionId);
}

export async function appendToSessionHistory(
  sessionId: string,
  entry: { role: 'user' | 'supervisor' | 'builder'; content: string }
): Promise<void> {
  const state = await getSessionState(sessionId);

  if (state) {
    state.history.push({
      ...entry,
      timestamp: Date.now(),
    });
    state.lastUpdated = Date.now();
    await setSessionState(sessionId, state);
  }
}

export async function createBreakpoint(breakpoint: BreakpointState): Promise<void> {
  const client = getRedisClient();

  if (client) {
    try {
      await client.connect();
      await client.set(
        `breakpoint:${breakpoint.id}`,
        JSON.stringify(breakpoint),
        'EX',
        3600
      );
    } catch (error) {
      console.error('Redis set breakpoint error:', error);
      breakpointStore.set(breakpoint.id, breakpoint);
    }
  } else {
    breakpointStore.set(breakpoint.id, breakpoint);
  }
}

export async function getBreakpoint(breakpointId: string): Promise<BreakpointState | null> {
  const client = getRedisClient();

  if (client) {
    try {
      await client.connect();
      const data = await client.get(`breakpoint:${breakpointId}`);
      if (data) {
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Redis get breakpoint error:', error);
    }
  }

  return breakpointStore.get(breakpointId) || null;
}

export async function updateBreakpoint(
  breakpointId: string,
  updates: Partial<BreakpointState>
): Promise<void> {
  const existing = await getBreakpoint(breakpointId);
  if (existing) {
    const updated = { ...existing, ...updates };
    await createBreakpoint(updated);
  }
}

export async function deleteBreakpoint(breakpointId: string): Promise<void> {
  const client = getRedisClient();

  if (client) {
    try {
      await client.connect();
      await client.del(`breakpoint:${breakpointId}`);
    } catch (error) {
      console.error('Redis delete breakpoint error:', error);
    }
  }

  breakpointStore.delete(breakpointId);
}

export async function setCurrentBreakpoint(
  sessionId: string,
  breakpointId: string | undefined
): Promise<void> {
  const state = await getSessionState(sessionId);
  if (state) {
    state.currentBreakpoint = breakpointId;
    state.lastUpdated = Date.now();
    await setSessionState(sessionId, state);
  }
}

export async function setBreakpointsEnabled(
  sessionId: string,
  enabled: boolean
): Promise<void> {
  const state = await getSessionState(sessionId);
  if (state) {
    state.breakpointsEnabled = enabled;
    state.lastUpdated = Date.now();
    await setSessionState(sessionId, state);
  }
}

export async function getCachedAIResponse(cacheKey: string): Promise<string | null> {
  const client = getRedisClient();

  if (client) {
    try {
      await client.connect();
      const cached = await client.get(`ai-cache:${cacheKey}`);
      return cached;
    } catch (error) {
      console.error('Redis cache get error:', error);
    }
  }

  const cached = aiCacheStore.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < AI_CACHE_TTL * 1000) {
    return cached.response;
  }

  return null;
}

export async function setCachedAIResponse(cacheKey: string, response: string): Promise<void> {
  const client = getRedisClient();

  if (client) {
    try {
      await client.connect();
      await client.setex(`ai-cache:${cacheKey}`, AI_CACHE_TTL, response);
      return;
    } catch (error) {
      console.error('Redis cache set error:', error);
    }
  }

  if (aiCacheStore.size >= MAX_CACHE_SIZE) {
    const firstKey = aiCacheStore.keys().next().value;
    if (firstKey) {
      aiCacheStore.delete(firstKey);
    }
  }

  aiCacheStore.set(cacheKey, {
    response,
    timestamp: Date.now(),
  });
}

export function generateCacheKey(prompt: string, mode: string): string {
  const crypto = require('crypto');
  const normalized = `${mode}:${prompt.toLowerCase().trim()}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}
