'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import ChatMessage from '@/components/ChatMessage';
import InputForm from '@/components/InputForm';
import TypingIndicator from '@/components/TypingIndicator';
import Sidebar from '@/components/Sidebar';
import ModeSelector, { AIMode } from '@/components/ModeSelector';
import OrchestrationStep from '@/components/OrchestrationStep';
import BreakpointModal, { BreakpointData } from '@/components/BreakpointModal';
import { Message, ChatSession } from '@/lib/supabase';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Pause, Play } from 'lucide-react';

interface OrchestrationStepData {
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

export default function ChatPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [aiMode, setAIMode] = useState<AIMode>('supervisor');
  const [orchestrationSteps, setOrchestrationSteps] = useState<OrchestrationStepData[]>([]);
  const [showOrchestration, setShowOrchestration] = useState(false);
  const [breakpointsEnabled, setBreakpointsEnabled] = useState(false);
  const [currentBreakpoint, setCurrentBreakpoint] = useState<BreakpointData | null>(null);
  const [isBreakpointModalOpen, setIsBreakpointModalOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const breakpointCheckInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    if (currentSessionId) {
      loadMessages(currentSessionId);
    }
  }, [currentSessionId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, orchestrationSteps]);

  useEffect(() => {
    if (breakpointsEnabled) {
      breakpointCheckInterval.current = setInterval(checkForBreakpoint, 2000);
    } else {
      if (breakpointCheckInterval.current) {
        clearInterval(breakpointCheckInterval.current);
      }
    }
    return () => {
      if (breakpointCheckInterval.current) {
        clearInterval(breakpointCheckInterval.current);
      }
    };
  }, [breakpointsEnabled]);

  const checkForBreakpoint = async () => {
    try {
      const response = await fetch('/api/breakpoint');
      const data = await response.json();
      
      if (data.breakpoint) {
        setCurrentBreakpoint(data.breakpoint);
        setIsBreakpointModalOpen(true);
      }
    } catch (error) {
      console.error('Failed to check breakpoint:', error);
    }
  };

  const handleBreakpointAction = async (action: 'continue' | 'modify', modifiedPrompt?: string) => {
    try {
      await fetch('/api/breakpoint/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          modifiedPrompt
        }),
      });
      
      setIsBreakpointModalOpen(false);
      setCurrentBreakpoint(null);
    } catch (error) {
      console.error('Failed to handle breakpoint:', error);
    }
  };

  const loadSessions = async () => {
    try {
      const response = await fetch('/api/chat/sessions');
      const data = await response.json();

      if (Array.isArray(data)) {
        setSessions(data);

        if (data.length > 0 && !currentSessionId) {
          setCurrentSessionId(data[0].id);
        }
      } else {
        console.error('Sessions data is not an array:', data);
        setSessions([]);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
      setSessions([]);
    }
  };

  const loadMessages = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/chat/messages?sessionId=${sessionId}`);
      const data = await response.json();

      if (Array.isArray(data)) {
        setMessages(data);
      } else {
        console.error('Messages data is not an array:', data);
        setMessages([]);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
      setMessages([]);
    }
  };

  const createNewSession = async () => {
    try {
      const response = await fetch('/api/chat/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'New Chat',
        }),
      });
      
      const newSession = await response.json();
      setSessions([newSession, ...sessions]);
      setCurrentSessionId(newSession.id);
      setMessages([]);
      setOrchestrationSteps([]);
    } catch (error) {
      console.error('Failed to create session:', error);
    }
  };

  const deleteSession = async (sessionId: string) => {
    try {
      await fetch(`/api/chat/sessions/${sessionId}`, {
        method: 'DELETE',
      });
      
      setSessions(sessions.filter(s => s.id !== sessionId));
      
      if (currentSessionId === sessionId) {
        const remainingSessions = sessions.filter(s => s.id !== sessionId);
        if (remainingSessions.length > 0) {
          setCurrentSessionId(remainingSessions[0].id);
        } else {
          setCurrentSessionId(null);
          setMessages([]);
        }
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  const handleSendMessage = async (content: string, imageUrl?: string) => {
    if (!currentSessionId) {
      await createNewSession();
    }

    const sessionId = currentSessionId || sessions[0]?.id;
    if (!sessionId) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      session_id: sessionId,
      role: 'user',
      content,
      image_url: imageUrl,
      created_at: new Date().toISOString(),
    };

    setMessages([...messages, userMessage]);
    setIsTyping(true);
    setOrchestrationSteps([]);

    try {
      const response = await fetch('/api/chat/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          message: content,
          imageUrl,
          mode: aiMode,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      if (aiMode === 'supervisor') {
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (reader) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.type && data.content) {
                  setOrchestrationSteps(prev => [...prev, data]);
                }
              } catch (e) {
                console.error('Failed to parse SSE data:', e);
              }
            }
          }
        }
      }

      await loadMessages(sessionId);
      await loadSessions();
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex h-screen bg-zinc-950">
      <Sidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={setCurrentSessionId}
        onNewSession={createNewSession}
        onDeleteSession={deleteSession}
      />

      <div className="flex-1 flex flex-col">
        <div className="border-b border-zinc-800 p-4 bg-zinc-900">
          <div className="flex items-center justify-between max-w-4xl mx-auto">
            <h1 className="text-xl font-semibold text-zinc-100">AI Chat</h1>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-zinc-400">Breakpoints</span>
                <Switch
                  checked={breakpointsEnabled}
                  onCheckedChange={setBreakpointsEnabled}
                />
              </div>
              <ModeSelector mode={aiMode} onModeChange={setAIMode} />
            </div>
          </div>
        </div>

        {aiMode === 'supervisor' && (
          <div className="border-b border-zinc-800 p-2 bg-zinc-900/50">
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowOrchestration(!showOrchestration)}
                className="text-zinc-400 hover:text-zinc-100"
              >
                {showOrchestration ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                {showOrchestration ? 'Hide' : 'Show'} Orchestration
              </Button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-hidden flex">
          <ScrollArea className="flex-1" ref={scrollRef}>
            <div className="max-w-4xl mx-auto p-4 space-y-4">
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
              {isTyping && <TypingIndicator />}
            </div>
          </ScrollArea>

          {showOrchestration && aiMode === 'supervisor' && (
            <div className="w-96 border-l border-zinc-800 bg-zinc-900/50">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-2">
                  <h3 className="text-sm font-semibold text-zinc-100 mb-4">Orchestration Steps</h3>
                  {orchestrationSteps.map((step, index) => (
                    <OrchestrationStep
                      key={index}
                      type={step.type}
                      content={step.content}
                      iteration={step.iteration}
                      codeFiles={step.codeFiles}
                      deployment={step.deployment}
                    />
                  ))}
                  {orchestrationSteps.length === 0 && (
                    <p className="text-sm text-zinc-500">No orchestration steps yet</p>
                  )}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>

        <div className="border-t border-zinc-800 p-4 bg-zinc-900">
          <div className="max-w-4xl mx-auto">
            <InputForm onSubmit={handleSendMessage} disabled={isTyping} />
          </div>
        </div>
      </div>

      {currentBreakpoint && (
        <BreakpointModal
          isOpen={isBreakpointModalOpen}
          onClose={() => setIsBreakpointModalOpen(false)}
          breakpoint={currentBreakpoint}
          onApprove={() => handleBreakpointAction('continue')}
          onEdit={(updatedContent, updatedFiles) => handleBreakpointAction('modify', updatedContent)}
          onAbort={() => setIsBreakpointModalOpen(false)}
        />
      )}
    </div>
  );
}
