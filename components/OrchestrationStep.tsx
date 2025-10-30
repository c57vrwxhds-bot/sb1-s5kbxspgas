'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Brain,
  Code,
  Search,
  AlertCircle,
  CheckCircle,
  Loader2,
  Rocket,
  Download,
  ShieldCheck
} from 'lucide-react';
import CodeViewer from './CodeViewer';
import { Button } from './ui/button';

interface OrchestrationStepProps {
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

export default function OrchestrationStep({
  type,
  content,
  iteration,
  codeFiles,
  deployment
}: OrchestrationStepProps) {
  const getIcon = () => {
    switch (type) {
      case 'status':
        return <Loader2 className="h-5 w-5 animate-spin text-blue-400" />;
      case 'supervisor':
        return <Brain className="h-5 w-5 text-purple-400" />;
      case 'builder':
        return <Code className="h-5 w-5 text-green-400" />;
      case 'review':
        return <Search className="h-5 w-5 text-yellow-400" />;
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-400" />;
      case 'done':
        return <CheckCircle className="h-5 w-5 text-green-400" />;
      case 'code':
        return <Code className="h-5 w-5 text-cyan-400" />;
      case 'validation':
        return <ShieldCheck className="h-5 w-5 text-blue-400" />;
      case 'deployment':
        return <Rocket className="h-5 w-5 text-emerald-400" />;
      default:
        return null;
    }
  };

  const getLabel = () => {
    switch (type) {
      case 'status':
        return 'Processing';
      case 'supervisor':
        return 'Supervisor AI';
      case 'builder':
        return 'Builder AI';
      case 'review':
        return 'Code Review';
      case 'error':
        return 'Error';
      case 'done':
        return 'Complete';
      case 'code':
        return 'Code Generated';
      case 'validation':
        return 'Code Validation';
      case 'deployment':
        return 'Deployment';
      default:
        return type;
    }
  };

  const getBgColor = () => {
    switch (type) {
      case 'supervisor':
        return 'bg-purple-500/10 border-purple-500/30';
      case 'builder':
        return 'bg-green-500/10 border-green-500/30';
      case 'review':
        return 'bg-yellow-500/10 border-yellow-500/30';
      case 'error':
        return 'bg-red-500/10 border-red-500/30';
      case 'done':
        return 'bg-green-500/10 border-green-500/30';
      case 'code':
        return 'bg-cyan-500/10 border-cyan-500/30';
      case 'validation':
        return 'bg-blue-500/10 border-blue-500/30';
      case 'deployment':
        return 'bg-emerald-500/10 border-emerald-500/30';
      default:
        return 'bg-zinc-800/50 border-zinc-700';
    }
  };

  if (type === 'status' && !content.includes('reviewing') && !content.includes('analyzing')) {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-400 my-2 px-4">
        {getIcon()}
        <span className="italic">{content}</span>
      </div>
    );
  }

  return (
    <div className="my-4">
      <Card className={`${getBgColor()} border`}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5">{getIcon()}</div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="font-semibold text-zinc-100">{getLabel()}</span>
                {iteration && (
                  <Badge
                    variant="outline"
                    className="border-zinc-600 text-zinc-400 text-xs"
                  >
                    Iteration {iteration}
                  </Badge>
                )}
              </div>
              <div className="text-sm text-zinc-300 whitespace-pre-wrap">
                {content}
              </div>
              {codeFiles && codeFiles.length > 0 && (
                <CodeViewer files={codeFiles} iteration={iteration} />
              )}
              {deployment && (
                <div className="mt-4 flex flex-col gap-2">
                  {deployment.url && (
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => window.open(deployment.url, '_blank')}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        size="sm"
                      >
                        <Rocket className="w-4 h-4 mr-2" />
                        View Live App
                      </Button>
                      <code className="text-xs text-zinc-400 bg-zinc-800 px-2 py-1 rounded">
                        {deployment.url}
                      </code>
                    </div>
                  )}
                  {deployment.downloadUrl && (
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => window.open(deployment.downloadUrl, '_blank')}
                        variant="outline"
                        className="border-zinc-600 text-zinc-300 hover:bg-zinc-800"
                        size="sm"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download Project ZIP
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
