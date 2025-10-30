import { NextRequest } from 'next/server';
import DOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';
import {
  getBreakpoint,
  updateBreakpoint,
  deleteBreakpoint,
  setCurrentBreakpoint
} from '@/lib/redis';

const window = new JSDOM('').window;
const purify = DOMPurify(window as any);

function sanitizeInput(input: string): string {
  return purify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: []
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const breakpointId = searchParams.get('id');

  if (!breakpointId) {
    return new Response(JSON.stringify({ error: 'Breakpoint ID is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const breakpoint = await getBreakpoint(breakpointId);

    if (!breakpoint) {
      return new Response(JSON.stringify({ error: 'Breakpoint not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ breakpoint }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error fetching breakpoint:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { breakpointId, action, edits } = body;

    if (!breakpointId || !action) {
      return new Response(JSON.stringify({ error: 'Breakpoint ID and action are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const breakpoint = await getBreakpoint(breakpointId);

    if (!breakpoint) {
      return new Response(JSON.stringify({ error: 'Breakpoint not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    switch (action) {
      case 'approve':
        await updateBreakpoint(breakpointId, {
          status: 'approved',
          resolvedAt: Date.now()
        });
        await setCurrentBreakpoint(breakpoint.sessionId, undefined);
        break;

      case 'edit':
        if (!edits) {
          return new Response(JSON.stringify({ error: 'Edits are required for edit action' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const sanitizedEdits: any = {};

        if (edits.content) {
          sanitizedEdits.content = sanitizeInput(edits.content);
        }

        if (edits.codeFiles && Array.isArray(edits.codeFiles)) {
          sanitizedEdits.codeFiles = edits.codeFiles.map((file: any) => ({
            path: sanitizeInput(file.path || ''),
            content: file.content || ''
          }));
        }

        await updateBreakpoint(breakpointId, {
          status: 'edited',
          userEdits: sanitizedEdits,
          resolvedAt: Date.now()
        });
        await setCurrentBreakpoint(breakpoint.sessionId, undefined);
        break;

      case 'abort':
        await updateBreakpoint(breakpointId, {
          status: 'aborted',
          resolvedAt: Date.now()
        });
        await setCurrentBreakpoint(breakpoint.sessionId, undefined);
        break;

      default:
        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
    }

    const updatedBreakpoint = await getBreakpoint(breakpointId);

    return new Response(JSON.stringify({
      success: true,
      breakpoint: updatedBreakpoint
    }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error updating breakpoint:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const breakpointId = searchParams.get('id');

  if (!breakpointId) {
    return new Response(JSON.stringify({ error: 'Breakpoint ID is required' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    await deleteBreakpoint(breakpointId);

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error deleting breakpoint:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
