'use client';

import { useState, useEffect } from 'react';
import Modal from 'react-modal';
import Editor from '@monaco-editor/react';
import DOMPurify from 'dompurify';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertCircle,
  CheckCircle,
  Edit,
  X,
  Play,
  Ban
} from 'lucide-react';

export type BreakpointType =
  | 'supervisor-planning'
  | 'builder-generation'
  | 'code-review'
  | 'iteration-complete';

export interface BreakpointData {
  type: BreakpointType;
  stage: string;
  content: string;
  iteration?: number;
  codeFiles?: Array<{ path: string; content: string }>;
  metadata?: Record<string, any>;
}

interface BreakpointModalProps {
  isOpen: boolean;
  breakpoint: BreakpointData | null;
  onApprove: () => void;
  onEdit: (updatedContent: string, updatedFiles?: Array<{ path: string; content: string }>) => void;
  onAbort: () => void;
  onClose: () => void;
}

Modal.setAppElement('#__next');

export default function BreakpointModal({
  isOpen,
  breakpoint,
  onApprove,
  onEdit,
  onAbort,
  onClose
}: BreakpointModalProps) {
  const [editMode, setEditMode] = useState(false);
  const [editedContent, setEditedContent] = useState('');
  const [editedFiles, setEditedFiles] = useState<Array<{ path: string; content: string }>>([]);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);

  useEffect(() => {
    if (breakpoint) {
      setEditedContent(breakpoint.content || '');
      setEditedFiles(breakpoint.codeFiles || []);
      setSelectedFileIndex(0);
      setEditMode(false);
    }
  }, [breakpoint]);

  if (!breakpoint) return null;

  const sanitizeInput = (input: string): string => {
    return DOMPurify.sanitize(input, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: []
    });
  };

  const handleApprove = () => {
    onApprove();
    setEditMode(false);
  };

  const handleEdit = () => {
    if (editMode) {
      const sanitizedContent = sanitizeInput(editedContent);
      const sanitizedFiles = editedFiles.map(file => ({
        path: sanitizeInput(file.path),
        content: file.content
      }));
      onEdit(sanitizedContent, sanitizedFiles.length > 0 ? sanitizedFiles : undefined);
      setEditMode(false);
    } else {
      setEditMode(true);
    }
  };

  const handleAbort = () => {
    onAbort();
    setEditMode(false);
  };

  const handleFileContentChange = (value: string | undefined) => {
    if (value !== undefined && editedFiles.length > 0) {
      const updatedFiles = [...editedFiles];
      updatedFiles[selectedFileIndex] = {
        ...updatedFiles[selectedFileIndex],
        content: value
      };
      setEditedFiles(updatedFiles);
    }
  };

  const getStageTitle = () => {
    switch (breakpoint.type) {
      case 'supervisor-planning':
        return 'Supervisor Planning Complete';
      case 'builder-generation':
        return 'Builder Code Generation Complete';
      case 'code-review':
        return 'Code Review Complete';
      case 'iteration-complete':
        return 'Iteration Complete';
      default:
        return 'Workflow Paused';
    }
  };

  const getStageIcon = () => {
    switch (breakpoint.type) {
      case 'supervisor-planning':
        return <CheckCircle className="h-6 w-6 text-purple-400" />;
      case 'builder-generation':
        return <CheckCircle className="h-6 w-6 text-green-400" />;
      case 'code-review':
        return <AlertCircle className="h-6 w-6 text-yellow-400" />;
      case 'iteration-complete':
        return <CheckCircle className="h-6 w-6 text-blue-400" />;
      default:
        return <AlertCircle className="h-6 w-6 text-zinc-400" />;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onClose}
      className="modal-content"
      overlayClassName="modal-overlay"
      contentLabel={getStageTitle()}
      aria-labelledby="breakpoint-modal-title"
      aria-describedby="breakpoint-modal-description"
    >
      <div className="bg-zinc-900 rounded-lg shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col border border-zinc-800">
        <div className="flex items-center justify-between p-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            {getStageIcon()}
            <div>
              <h2
                id="breakpoint-modal-title"
                className="text-xl font-semibold text-zinc-100"
              >
                {getStageTitle()}
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                {breakpoint.stage}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {breakpoint.iteration && (
              <Badge variant="outline" className="border-zinc-700 text-zinc-400">
                Iteration {breakpoint.iteration}
              </Badge>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-zinc-800 rounded-lg transition-colors"
              aria-label="Close modal"
            >
              <X className="h-5 w-5 text-zinc-400" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6" id="breakpoint-modal-description">
          {!editMode ? (
            <div className="space-y-4">
              <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4">
                <h3 className="text-sm font-semibold text-zinc-300 mb-3">
                  Summary
                </h3>
                <div className="text-sm text-zinc-400 whitespace-pre-wrap">
                  {breakpoint.content}
                </div>
              </div>

              {breakpoint.codeFiles && breakpoint.codeFiles.length > 0 && (
                <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4">
                  <h3 className="text-sm font-semibold text-zinc-300 mb-3">
                    Generated Files ({breakpoint.codeFiles.length})
                  </h3>
                  <Tabs defaultValue="0" className="w-full">
                    <TabsList className="bg-zinc-800 border border-zinc-700 w-full justify-start overflow-x-auto flex-nowrap mb-4">
                      {breakpoint.codeFiles.map((file, index) => (
                        <TabsTrigger
                          key={index}
                          value={index.toString()}
                          className="data-[state=active]:bg-zinc-700 text-zinc-300 whitespace-nowrap"
                        >
                          {file.path.split('/').pop()}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    {breakpoint.codeFiles.map((file, index) => (
                      <TabsContent key={index} value={index.toString()}>
                        <div className="bg-zinc-900 rounded border border-zinc-800 p-3">
                          <div className="text-xs text-zinc-500 mb-2 font-mono">
                            {file.path}
                          </div>
                          <pre className="text-xs text-zinc-300 font-mono overflow-x-auto max-h-60">
                            <code>{file.content}</code>
                          </pre>
                        </div>
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4">
                <h3 className="text-sm font-semibold text-zinc-300 mb-3">
                  Edit Content
                </h3>
                <textarea
                  value={editedContent}
                  onChange={(e) => setEditedContent(e.target.value)}
                  className="w-full h-40 bg-zinc-900 border border-zinc-700 rounded p-3 text-sm text-zinc-300 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Edit the content..."
                  aria-label="Edit content text area"
                />
              </div>

              {editedFiles.length > 0 && (
                <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-4">
                  <h3 className="text-sm font-semibold text-zinc-300 mb-3">
                    Edit Code Files
                  </h3>
                  <Tabs
                    value={selectedFileIndex.toString()}
                    onValueChange={(value) => setSelectedFileIndex(parseInt(value))}
                    className="w-full"
                  >
                    <TabsList className="bg-zinc-800 border border-zinc-700 w-full justify-start overflow-x-auto flex-nowrap mb-4">
                      {editedFiles.map((file, index) => (
                        <TabsTrigger
                          key={index}
                          value={index.toString()}
                          className="data-[state=active]:bg-zinc-700 text-zinc-300 whitespace-nowrap"
                        >
                          {file.path.split('/').pop()}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    {editedFiles.map((file, index) => (
                      <TabsContent key={index} value={index.toString()}>
                        <div className="border border-zinc-800 rounded overflow-hidden">
                          <div className="bg-zinc-800 px-3 py-2 text-xs text-zinc-400 font-mono">
                            {file.path}
                          </div>
                          <Editor
                            height="400px"
                            language={
                              file.path.endsWith('.tsx') || file.path.endsWith('.ts')
                                ? 'typescript'
                                : file.path.endsWith('.jsx') || file.path.endsWith('.js')
                                ? 'javascript'
                                : 'plaintext'
                            }
                            theme="vs-dark"
                            value={file.content}
                            onChange={handleFileContentChange}
                            options={{
                              minimap: { enabled: false },
                              fontSize: 13,
                              lineNumbers: 'on',
                              scrollBeyondLastLine: false,
                              automaticLayout: true,
                              tabSize: 2,
                              wordWrap: 'on'
                            }}
                          />
                        </div>
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between p-6 border-t border-zinc-800 bg-zinc-900/50">
          <div className="text-sm text-zinc-400">
            {editMode ? 'Make changes and click Save to continue' : 'Review and decide next action'}
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={handleAbort}
              className="border-red-700 text-red-400 hover:bg-red-900/20"
              aria-label="Abort workflow"
            >
              <Ban className="h-4 w-4 mr-2" />
              Abort
            </Button>
            <Button
              variant="outline"
              onClick={handleEdit}
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
              aria-label={editMode ? 'Save edits' : 'Edit content'}
            >
              <Edit className="h-4 w-4 mr-2" />
              {editMode ? 'Save Edits' : 'Edit'}
            </Button>
            {!editMode && (
              <Button
                onClick={handleApprove}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                aria-label="Approve and continue"
              >
                <Play className="h-4 w-4 mr-2" />
                Approve
              </Button>
            )}
          </div>
        </div>
      </div>

      <style jsx global>{`
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: rgba(0, 0, 0, 0.75);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          padding: 1rem;
        }

        .modal-content {
          position: relative;
          outline: none;
          width: 100%;
          max-width: 1200px;
        }

        @media (max-width: 768px) {
          .modal-overlay {
            padding: 0.5rem;
          }

          .modal-content {
            max-width: 100%;
          }
        }
      `}</style>
    </Modal>
  );
}
