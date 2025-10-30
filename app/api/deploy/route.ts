import { NextRequest, NextResponse } from 'next/server';
import { createProjectStructure, generateZipBuffer, extractCodeFiles } from '@/lib/code-generator';
import { validateJavaScriptCode, validateProjectStructure } from '@/lib/code-validator';
import { deployToVercel, checkDeploymentStatus } from '@/lib/vercel-deployer';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, projectName, builderOutput, deploymentId } = body;

    if (action === 'generate') {
      return handleGenerate(projectName, builderOutput);
    } else if (action === 'validate') {
      return handleValidate(projectName, builderOutput);
    } else if (action === 'deploy') {
      return handleDeploy(projectName, builderOutput);
    } else if (action === 'status') {
      return handleStatus(deploymentId);
    } else if (action === 'download') {
      return handleDownload(projectName, builderOutput);
    }

    return NextResponse.json(
      { error: 'Invalid action. Use: generate, validate, deploy, status, or download' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Deployment API error:', error);
    return NextResponse.json(
      { error: error.message || 'Deployment failed' },
      { status: 500 }
    );
  }
}

async function handleGenerate(projectName: string, builderOutput: string) {
  if (!projectName || !builderOutput) {
    return NextResponse.json(
      { error: 'Project name and builder output are required' },
      { status: 400 }
    );
  }

  const files = extractCodeFiles(builderOutput);

  if (files.length === 0) {
    return NextResponse.json(
      { error: 'No code files found in builder output' },
      { status: 400 }
    );
  }

  const project = createProjectStructure(files, projectName);

  return NextResponse.json({
    success: true,
    project: {
      name: project.projectName,
      fileCount: project.files.length,
      files: project.files.map(f => ({
        path: f.path,
        size: f.content.length,
      })),
    },
  });
}

async function handleValidate(projectName: string, builderOutput: string) {
  if (!projectName || !builderOutput) {
    return NextResponse.json(
      { error: 'Project name and builder output are required' },
      { status: 400 }
    );
  }

  const files = extractCodeFiles(builderOutput);

  if (files.length === 0) {
    return NextResponse.json(
      { error: 'No code files found in builder output' },
      { status: 400 }
    );
  }

  const project = createProjectStructure(files, projectName);

  const structureValidation = validateProjectStructure(project.files);
  const codeValidation = await validateJavaScriptCode(project.files);

  const allErrors = [
    ...structureValidation.errors,
    ...codeValidation.errors,
  ];

  const allWarnings = [
    ...structureValidation.warnings,
    ...codeValidation.warnings,
  ];

  return NextResponse.json({
    success: allErrors.length === 0,
    validation: {
      isValid: allErrors.length === 0,
      errors: allErrors,
      warnings: allWarnings,
      fileCount: project.files.length,
    },
  });
}

async function handleDeploy(projectName: string, builderOutput: string) {
  if (!projectName || !builderOutput) {
    return NextResponse.json(
      { error: 'Project name and builder output are required' },
      { status: 400 }
    );
  }

  const vercelToken = process.env.VERCEL_TOKEN;

  if (!vercelToken || vercelToken === 'your-vercel-token-here') {
    return NextResponse.json({
      success: false,
      error: 'Vercel deployment not configured. Please add VERCEL_TOKEN to environment variables.',
      fallback: 'download',
    });
  }

  const files = extractCodeFiles(builderOutput);

  if (files.length === 0) {
    return NextResponse.json(
      { error: 'No code files found in builder output' },
      { status: 400 }
    );
  }

  const project = createProjectStructure(files, projectName);

  const structureValidation = validateProjectStructure(project.files);
  const codeValidation = await validateJavaScriptCode(project.files);

  const allErrors = [
    ...structureValidation.errors,
    ...codeValidation.errors,
  ];

  if (allErrors.length > 0) {
    return NextResponse.json({
      success: false,
      error: 'Validation failed',
      validation: {
        isValid: false,
        errors: allErrors,
        warnings: [
          ...structureValidation.warnings,
          ...codeValidation.warnings,
        ],
      },
    });
  }

  const deploymentResult = await deployToVercel({
    projectName,
    files: project.files,
    token: vercelToken,
    teamId: process.env.VERCEL_TEAM_ID,
  });

  if (!deploymentResult.success) {
    return NextResponse.json({
      success: false,
      error: deploymentResult.error,
      fallback: 'download',
    });
  }

  return NextResponse.json({
    success: true,
    deployment: {
      url: deploymentResult.url,
      deploymentId: deploymentResult.deploymentId,
      logs: deploymentResult.logs,
    },
  });
}

async function handleStatus(deploymentId: string) {
  if (!deploymentId) {
    return NextResponse.json(
      { error: 'Deployment ID is required' },
      { status: 400 }
    );
  }

  const vercelToken = process.env.VERCEL_TOKEN;

  if (!vercelToken) {
    return NextResponse.json(
      { error: 'Vercel token not configured' },
      { status: 500 }
    );
  }

  const status = await checkDeploymentStatus(deploymentId, vercelToken);

  return NextResponse.json({
    success: true,
    status,
  });
}

async function handleDownload(projectName: string, builderOutput: string) {
  if (!projectName || !builderOutput) {
    return NextResponse.json(
      { error: 'Project name and builder output are required' },
      { status: 400 }
    );
  }

  const files = extractCodeFiles(builderOutput);

  if (files.length === 0) {
    return NextResponse.json(
      { error: 'No code files found in builder output' },
      { status: 400 }
    );
  }

  const project = createProjectStructure(files, projectName);
  const zipBuffer = await generateZipBuffer(project);

  const fileName = `${projectName.toLowerCase().replace(/\s+/g, '-')}.zip`;

  return new NextResponse(zipBuffer, {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Length': zipBuffer.length.toString(),
    },
  });
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    status: 'ok',
    message: 'Deployment API ready',
    actions: ['generate', 'validate', 'deploy', 'status', 'download'],
    vercelConfigured: !!(process.env.VERCEL_TOKEN && process.env.VERCEL_TOKEN !== 'your-vercel-token-here'),
  });
}
