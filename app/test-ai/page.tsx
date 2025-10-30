'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Sparkles } from 'lucide-react';

export default function TestAIPage() {
  const router = useRouter();
  const [prompt, setPrompt] = useState('Build a simple counter app with increment and decrement buttons');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTest = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/test-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Test failed');
      } else {
        setResult(data);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <Button
            variant="outline"
            onClick={() => router.push('/chat')}
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            Back to Chat
          </Button>
        </div>

        <Card className="bg-zinc-900 border-zinc-800 mb-6">
          <CardHeader>
            <CardTitle className="text-2xl text-zinc-100 flex items-center gap-2">
              <Sparkles className="w-6 h-6" />
              Test Supervisor-Builder AI Chain
            </CardTitle>
            <CardDescription className="text-zinc-400">
              Test the xAI Grok integration with the Supervisor-Builder system
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm text-zinc-300 mb-2 block">
                Enter your prompt:
              </label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Build a simple counter app..."
                className="bg-zinc-800 border-zinc-700 text-zinc-100 min-h-[100px]"
              />
            </div>

            <Button
              onClick={handleTest}
              disabled={loading || !prompt.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Run Test
                </>
              )}
            </Button>

            {error && (
              <Alert className="bg-red-900/20 border-red-800">
                <AlertDescription className="text-red-300">
                  {error}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {result && (
          <div className="space-y-6">
            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader>
                <CardTitle className="text-zinc-100">Metadata</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <div className="text-zinc-400">Duration</div>
                    <div className="text-zinc-100 font-semibold">{result.metadata?.duration}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Estimated Tokens</div>
                    <div className="text-zinc-100 font-semibold">{result.metadata?.estimatedTokens}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Estimated Cost</div>
                    <div className="text-zinc-100 font-semibold">{result.metadata?.estimatedCost}</div>
                  </div>
                  <div>
                    <div className="text-zinc-400">Timestamp</div>
                    <div className="text-zinc-100 font-semibold text-xs">
                      {new Date(result.metadata?.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader>
                <CardTitle className="text-emerald-400">Supervisor Instructions</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-zinc-300 whitespace-pre-wrap text-sm">
                  {result.supervisorInstructions}
                </pre>
              </CardContent>
            </Card>

            <Card className="bg-zinc-900 border-zinc-800">
              <CardHeader>
                <CardTitle className="text-blue-400">Builder Output</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-zinc-300 whitespace-pre-wrap text-sm">
                  {result.builderOutput}
                </pre>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
