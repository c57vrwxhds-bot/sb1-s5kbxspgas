'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { FileCode, Copy, Check } from 'lucide-react';

interface CodeFile {
  path: string;
  content: string;
}

interface CodeViewerProps {
  files: CodeFile[];
  iteration?: number;
}

export default function CodeViewer({ files, iteration }: CodeViewerProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const copyToClipboard = (content: string, index: number) => {
    navigator.clipboard.writeText(content);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (files.length === 0) return null;

  return (
    <Card className="bg-zinc-900 border-zinc-800 my-4">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-zinc-100 flex items-center gap-2">
            <FileCode className="h-5 w-5" />
            Generated Code Files
          </CardTitle>
          {iteration && (
            <Badge variant="outline" className="border-zinc-700 text-zinc-400">
              Iteration {iteration}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={files[0]?.path || '0'} className="w-full">
          <TabsList className="bg-zinc-800 border border-zinc-700 w-full justify-start overflow-x-auto flex-nowrap">
            {files.map((file, index) => (
              <TabsTrigger
                key={index}
                value={file.path}
                className="data-[state=active]:bg-zinc-700 text-zinc-300 whitespace-nowrap"
              >
                {file.path.split('/').pop()}
              </TabsTrigger>
            ))}
          </TabsList>
          {files.map((file, index) => (
            <TabsContent key={index} value={file.path} className="mt-4">
              <div className="relative">
                <div className="absolute right-2 top-2 z-10">
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-zinc-800 border-zinc-700 hover:bg-zinc-700"
                    onClick={() => copyToClipboard(file.content, index)}
                  >
                    {copiedIndex === index ? (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4 overflow-x-auto">
                  <div className="text-xs text-zinc-500 mb-2 font-mono">
                    {file.path}
                  </div>
                  <pre className="text-sm text-zinc-300 font-mono leading-relaxed">
                    <code>{file.content}</code>
                  </pre>
                </div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
