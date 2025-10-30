'use client';

import { Button } from './ui/button';
import { Sparkles, Code, Zap } from 'lucide-react';

export type AIMode = 'supervisor' | 'supervisor-builder' | 'streaming' | 'full-chain';

interface ModeSelectorProps {
  mode: AIMode;
  onModeChange: (mode: AIMode) => void;
}

export default function ModeSelector({ mode, onModeChange }: ModeSelectorProps) {
  return (
    <div className="flex gap-2 items-center">
      <span className="text-sm text-zinc-400 mr-2">Mode:</span>
      <Button
        variant={mode === 'supervisor' ? 'default' : 'outline'}
        size="sm"
        onClick={() => onModeChange('supervisor')}
        className={mode === 'supervisor' ? 'bg-blue-600 hover:bg-blue-700' : 'border-zinc-700 text-zinc-300 hover:bg-zinc-800'}
      >
        <Sparkles className="w-3 h-3 mr-1" />
        Supervisor
      </Button>
      <Button
        variant={mode === 'full-chain' ? 'default' : 'outline'}
        size="sm"
        onClick={() => onModeChange('full-chain')}
        className={mode === 'full-chain' ? 'bg-blue-600 hover:bg-blue-700' : 'border-zinc-700 text-zinc-300 hover:bg-zinc-800'}
      >
        <Code className="w-3 h-3 mr-1" />
        Full Chain
      </Button>
      <Button
        variant={mode === 'streaming' ? 'default' : 'outline'}
        size="sm"
        onClick={() => onModeChange('streaming')}
        className={mode === 'streaming' ? 'bg-blue-600 hover:bg-blue-700' : 'border-zinc-700 text-zinc-300 hover:bg-zinc-800'}
      >
        <Zap className="w-3 h-3 mr-1" />
        Stream
      </Button>
    </div>
  );
}
