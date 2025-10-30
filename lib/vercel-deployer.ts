import { GeneratedFile } from './code-generator';

export interface DeploymentResult {
  success: boolean;
  url?: string;
  deploymentId?: string;
  error?: string;
  logs?: string[];
}

export interface VercelDeploymentOptions {
  projectName: string;
  files: GeneratedFile[];
  token: string;
  teamId?: string;
}

export async function deployToVercel(options: VercelDeploymentOptions): Promise<DeploymentResult> {
  const { projectName, files, token, teamId } = options;

  if (!token || token === 'your-vercel-token-here') {
    return {
      success: false,
      error: 'Vercel token not configured. Please add VERCEL_TOKEN to your environment variables.',
    };
  }

  try {
    const fileMap: Record<string, { file: string }> = {};

    for (const file of files) {
      const content = Buffer.from(file.content).toString('base64');
      fileMap[file.path] = {
        file: content,
      };
    }

    const deploymentPayload = {
      name: projectName.toLowerCase().replace(/\s+/g, '-'),
      files: fileMap,
      projectSettings: {
        framework: 'nextjs',
        buildCommand: 'npm run build',
        devCommand: 'npm run dev',
        installCommand: 'npm install',
        outputDirectory: '.next',
      },
      target: 'production',
    };

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    if (teamId) {
      headers['teamId'] = teamId;
    }

    const response = await fetch('https://api.vercel.com/v13/deployments', {
      method: 'POST',
      headers,
      body: JSON.stringify(deploymentPayload),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error?.message || `Deployment failed: ${response.statusText}`,
      };
    }

    const deploymentUrl = `https://${data.url}`;
    const inspectUrl = data.inspectorUrl || `https://vercel.com/${data.creator.username}/${projectName}`;

    return {
      success: true,
      url: deploymentUrl,
      deploymentId: data.id,
      logs: [
        `Deployment created: ${data.id}`,
        `URL: ${deploymentUrl}`,
        `Inspect: ${inspectUrl}`,
      ],
    };
  } catch (error: any) {
    return {
      success: false,
      error: `Deployment error: ${error.message}`,
    };
  }
}

export async function checkDeploymentStatus(
  deploymentId: string,
  token: string
): Promise<{ state: string; ready: boolean; error?: string }> {
  try {
    const response = await fetch(`https://api.vercel.com/v13/deployments/${deploymentId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return {
        state: 'ERROR',
        ready: false,
        error: `Failed to check status: ${response.statusText}`,
      };
    }

    const data = await response.json();

    return {
      state: data.readyState || data.state,
      ready: data.readyState === 'READY' || data.state === 'READY',
      error: data.error?.message,
    };
  } catch (error: any) {
    return {
      state: 'ERROR',
      ready: false,
      error: error.message,
    };
  }
}

export function getVercelProjectUrl(projectName: string, username?: string): string {
  const slug = projectName.toLowerCase().replace(/\s+/g, '-');
  if (username) {
    return `https://vercel.com/${username}/${slug}`;
  }
  return `https://${slug}.vercel.app`;
}
