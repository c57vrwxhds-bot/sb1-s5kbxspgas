import { NextRequest, NextResponse } from 'next/server';
import { callSupervisorAI, callBuilderAI, estimateTokenCount, calculateCost } from '@/lib/xai';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const userPrompt = body.prompt || 'Build a simple counter app with increment and decrement buttons';

    console.log('Testing AI chain with prompt:', userPrompt);

    const startTime = Date.now();

    console.log('Step 1: Calling Supervisor AI...');
    const supervisorResponse = await callSupervisorAI(userPrompt);
    console.log('Supervisor response received');

    const supervisorTokens = estimateTokenCount(supervisorResponse);

    console.log('Step 2: Calling Builder AI...');
    const builderResponse = await callBuilderAI(supervisorResponse);
    console.log('Builder response received');

    const builderTokens = estimateTokenCount(builderResponse);
    const totalTokens = supervisorTokens + builderTokens;
    const estimatedCost = calculateCost(totalTokens, totalTokens);

    const endTime = Date.now();
    const duration = endTime - startTime;

    const result = {
      success: true,
      userPrompt,
      supervisorInstructions: supervisorResponse,
      builderOutput: builderResponse,
      metadata: {
        duration: `${(duration / 1000).toFixed(2)}s`,
        estimatedTokens: totalTokens,
        estimatedCost: `$${estimatedCost.toFixed(4)}`,
        timestamp: new Date().toISOString(),
      },
    };

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Test AI error:', error);
    return NextResponse.json(
      {
        error: error.message || 'AI processing failed',
        details: error.toString(),
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: 'ready',
    message: 'AI test endpoint is ready',
    example: {
      method: 'POST',
      body: {
        prompt: 'Build a simple counter app',
      },
    },
  });
}
