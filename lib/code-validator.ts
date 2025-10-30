import vm from 'vm';
import { GeneratedFile } from './code-generator';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export async function validateJavaScriptCode(files: GeneratedFile[]): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];

  const jsFiles = files.filter(f =>
    f.path.endsWith('.js') ||
    f.path.endsWith('.jsx') ||
    f.path.endsWith('.ts') ||
    f.path.endsWith('.tsx')
  );

  if (jsFiles.length === 0) {
    return {
      isValid: true,
      errors: [],
      warnings: ['No JavaScript/TypeScript files found to validate']
    };
  }

  for (const file of jsFiles.filter(f => f.path.endsWith('.js') || f.path.endsWith('.jsx'))) {
    try {
      validateSyntax(file);
    } catch (error: any) {
      errors.push(`Syntax error in ${file.path}: ${error.message}`);
    }
  }

  for (const file of jsFiles) {
    const commonIssues = performBasicLinting(file);
    errors.push(...commonIssues.errors);
    warnings.push(...commonIssues.warnings);
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

function performBasicLinting(file: GeneratedFile): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const lines = file.content.split('\n');

  lines.forEach((line, index) => {
    const lineNum = index + 1;

    if (line.includes('eval(')) {
      errors.push(`${file.path}:${lineNum} - Use of eval() is prohibited`);
    }

    if (line.includes('Function(')) {
      warnings.push(`${file.path}:${lineNum} - Use of Function() constructor is discouraged`);
    }

    if (line.match(/var\s+\w+/)) {
      warnings.push(`${file.path}:${lineNum} - Use 'const' or 'let' instead of 'var'`);
    }

    if (line.includes('console.log') && !file.path.includes('test')) {
      warnings.push(`${file.path}:${lineNum} - Remove console.log before production`);
    }
  });

  return { errors, warnings };
}

function validateSyntax(file: GeneratedFile): void {
  const sandbox = {
    console: {
      log: () => {},
      error: () => {},
      warn: () => {},
    },
    require: () => ({}),
    module: { exports: {} },
    exports: {},
    process: {
      env: {},
    },
    Buffer: Buffer,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    setInterval: setInterval,
    clearInterval: clearInterval,
  };

  try {
    const script = new vm.Script(file.content, {
      filename: file.path,
    });

    const context = vm.createContext(sandbox);

    script.runInContext(context, {
      timeout: 5000,
    });
  } catch (error: any) {
    if (error.message && error.message.includes('timeout')) {
      throw new Error('Code execution timeout');
    }
    throw error;
  }
}

export function validateProjectStructure(files: GeneratedFile[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const hasSrcFiles = files.some(f =>
    f.path.endsWith('.js') ||
    f.path.endsWith('.jsx') ||
    f.path.endsWith('.ts') ||
    f.path.endsWith('.tsx')
  );

  if (!hasSrcFiles) {
    errors.push('No source code files found in the project');
  }

  const hasPackageJson = files.some(f => f.path === 'package.json' || f.path.endsWith('/package.json'));
  if (!hasPackageJson) {
    warnings.push('No package.json found - will be auto-generated');
  }

  const suspiciousPatterns = [
    { pattern: /eval\s*\(/g, message: 'Use of eval() detected - security risk' },
    { pattern: /Function\s*\(/g, message: 'Use of Function() constructor detected - security risk' },
    { pattern: /dangerouslySetInnerHTML/g, message: 'Use of dangerouslySetInnerHTML detected - ensure content is sanitized' },
    { pattern: /process\.env\.[A-Z_]+/g, message: 'Environment variables detected - ensure they are properly configured' },
  ];

  for (const file of files) {
    for (const { pattern, message } of suspiciousPatterns) {
      if (pattern.test(file.content)) {
        warnings.push(`${file.path}: ${message}`);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}
