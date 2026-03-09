import { useState, useRef, useEffect } from 'react';
import { Deadline } from '@/lib/types';
import { extractDeadlines, ExtractedItem } from '@/lib/api';
import { TypeBadge } from './TypeBadge';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, Mail, Check, X, Loader2, ChevronRight } from 'lucide-react';
import { Button } from './ui/button';
import { toast } from 'sonner';

type CaptureMode = 'idle' | 'pdf' | 'text' | 'email';

interface Props {
  initialMode?: 'idle' | 'pdf' | 'email' | 'text';
  onAdd: (deadlines: Deadline[]) => void;
  onClose: () => void;
}

function extractedToDeadline(item: ExtractedItem): Deadline {
  return {
    id: item.tempId,
    title: item.title,
    course: item.course,
    dueDate: item.dueDate,
    dueTime: item.dueTime,
    taskType: item.taskType as Deadline['taskType'],
    sourceType: item.sourceType as Deadline['sourceType'],
    confidenceScore: item.confidenceScore,
    status: 'pending',
    reminderPreset: '24h',
    notes: item.notes,
  };
}

async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export const CapturePanel = ({ initialMode = 'idle', onAdd, onClose }: Props) => {
  const [mode, setMode] = useState<CaptureMode>(initialMode);
  const [loading, setLoading] = useState(false);
  const [extracted, setExtracted] = useState<Deadline[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [textInput, setTextInput] = useState('');
  const [fileName, setFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-trigger file picker when opened directly in PDF mode
  useEffect(() => {
    if (initialMode === 'pdf') {
      fileInputRef.current?.click();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runExtract = async (sourceType: string, rawInput: string) => {
    setLoading(true);
    setExtracted([]);
    setSelected(new Set());
    try {
      const items = await extractDeadlines(sourceType, rawInput);
      const deadlines = items.map(extractedToDeadline);
      setExtracted(deadlines);
      setSelected(new Set(deadlines.map(d => d.id)));
    } catch (err: unknown) {
      console.error('Extraction failed:', err);
      const msg = String(err);
      if (msg.includes('ANTHROPIC_NO_CREDITS') || msg.includes('credit balance')) {
        toast.error('Anthropic API has no credits — add some at console.anthropic.com/settings/billing', { duration: 8000 });
      } else {
        toast.error('Failed to extract deadlines');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }
    setMode('pdf');
    setFileName(file.name);
    setExtracted([]);
    try {
      const base64 = await fileToBase64(file);
      await runExtract('PDF', base64);
    } catch {
      toast.error('Failed to read file');
      setLoading(false);
    }
    e.target.value = '';
  };

  const handleParse = () => {
    if (!textInput.trim()) return;
    const sourceType = mode === 'email' ? 'Email' : 'Text';
    runExtract(sourceType, textInput);
  };

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleConfirm = () => {
    const toAdd = extracted.filter(d => selected.has(d.id)).map(d => ({ ...d, status: 'confirmed' as const }));
    onAdd(toAdd);
  };

  const showTextArea = (mode === 'text' || mode === 'email') && extracted.length === 0 && !loading;

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 250 }}
      className="fixed inset-y-0 right-0 w-full max-w-md bg-card border-l border-border shadow-2xl z-50 flex flex-col"
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-border">
        <div>
          <h2 className="font-display text-lg font-semibold">Capture Deadlines</h2>
          <p className="text-sm text-muted-foreground">Import from fragmented sources</p>
        </div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Source buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => { fileInputRef.current?.click(); }}
            className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
              mode === 'pdf' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'
            }`}
          >
            <Upload className={`w-5 h-5 mb-2 ${mode === 'pdf' ? 'text-primary' : 'text-muted-foreground'}`} />
            <p className="text-sm font-medium">Upload PDF</p>
            <p className="text-xs text-muted-foreground">Syllabus, handout</p>
          </button>
          <button
            onClick={() => { setMode('email'); setExtracted([]); setTextInput(''); }}
            className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
              mode === 'email' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'
            }`}
          >
            <Mail className={`w-5 h-5 mb-2 ${mode === 'email' ? 'text-primary' : 'text-muted-foreground'}`} />
            <p className="text-sm font-medium">Forward Email</p>
            <p className="text-xs text-muted-foreground">Paste email content</p>
          </button>
          <button
            onClick={() => { setMode('text'); setExtracted([]); setTextInput(''); }}
            className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
              mode === 'text' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/30'
            }`}
          >
            <FileText className={`w-5 h-5 mb-2 ${mode === 'text' ? 'text-primary' : 'text-muted-foreground'}`} />
            <p className="text-sm font-medium">Paste Text</p>
            <p className="text-xs text-muted-foreground">Quick capture</p>
          </button>
        </div>

        {/* PDF file selected indicator */}
        {mode === 'pdf' && fileName && !loading && extracted.length === 0 && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
            <Upload className="w-4 h-4 text-primary shrink-0" />
            <p className="text-sm text-muted-foreground truncate">{fileName}</p>
          </div>
        )}

        {/* PDF drop zone (no file selected yet) */}
        {mode === 'pdf' && !fileName && !loading && extracted.length === 0 && (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-primary/30 rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
          >
            <Upload className="w-8 h-8 mx-auto mb-3 text-primary/50" />
            <p className="text-sm font-medium">Drop your syllabus PDF here</p>
            <p className="text-xs text-muted-foreground mt-1">or click to browse</p>
          </div>
        )}

        {/* Text / Email textarea */}
        {showTextArea && (
          <div className="space-y-3">
            <textarea
              value={textInput}
              onChange={e => setTextInput(e.target.value)}
              autoFocus
              placeholder={
                mode === 'email'
                  ? 'Paste the forwarded email content here…'
                  : 'e.g. "Quiz 3 due Wednesday 2PM for Marketing Analytics"'
              }
              className="w-full h-32 p-3 rounded-lg border border-border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <Button onClick={handleParse} disabled={!textInput.trim() || loading} className="w-full">
              {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ChevronRight className="w-4 h-4 mr-2" />}
              {mode === 'email' ? 'Extract from Email' : 'Parse Text'}
            </Button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center py-8 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Extracting deadlines…</p>
          </div>
        )}

        {/* Extracted items */}
        {extracted.length > 0 && !loading && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">Review extracted items</p>
              <span className="text-xs text-muted-foreground">{selected.size} of {extracted.length} selected</span>
            </div>
            <AnimatePresence>
              {extracted.map((d, i) => (
                <motion.div
                  key={d.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                    selected.has(d.id) ? 'border-primary/40 bg-primary/5' : 'border-border'
                  }`}
                  onClick={() => toggle(d.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                      selected.has(d.id) ? 'bg-primary border-primary' : 'border-muted-foreground/30'
                    }`}>
                      {selected.has(d.id) && <Check className="w-3 h-3 text-primary-foreground" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{d.title}</p>
                      <p className="text-xs text-muted-foreground">{d.course}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <TypeBadge type={d.taskType} />
                        <span className="text-xs text-muted-foreground">{d.dueTime}</span>
                        {d.confidenceScore < 0.9 && (
                          <span className="text-xs text-warning font-medium">{Math.round(d.confidenceScore * 100)}% conf.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Footer */}
      {extracted.length > 0 && !loading && (
        <div className="p-5 border-t border-border">
          <Button onClick={handleConfirm} disabled={selected.size === 0} className="w-full">
            Add {selected.size} to Dashboard
          </Button>
        </div>
      )}
    </motion.div>
  );
};
