import { useState, useMemo, useEffect, useCallback } from 'react';
import { Deadline, ReminderConfig } from '@/lib/types';
import { defaultReminderConfig } from '@/lib/mockData';
import { fetchDeadlines, fetchReminderSettings, updateReminderSettings, confirmExtractedItems } from '@/lib/api';
import { DeadlineSection } from '@/components/DeadlineSection';
import { WeeklyOverview } from '@/components/WeeklyOverview';
import { CapturePanel } from '@/components/CapturePanel';
import { ReminderSettings } from '@/components/ReminderSettings';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Download, Settings, Zap, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

const isThisWeek = (dateStr: string) => {
  const now = new Date();
  const date = new Date(dateStr + 'T12:00:00');
  const sevenDays = new Date(now);
  sevenDays.setDate(now.getDate() + 7);
  return date <= sevenDays && date >= new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const isNextWeek = (dateStr: string) => {
  const now = new Date();
  const date = new Date(dateStr + 'T12:00:00');
  const sevenDays = new Date(now);
  sevenDays.setDate(now.getDate() + 7);
  const fourteenDays = new Date(now);
  fourteenDays.setDate(now.getDate() + 14);
  return date > sevenDays && date <= fourteenDays;
};

const isLater = (dateStr: string) => {
  const now = new Date();
  const date = new Date(dateStr + 'T12:00:00');
  const fourteenDays = new Date(now);
  fourteenDays.setDate(now.getDate() + 14);
  return date > fourteenDays;
};

const Index = () => {
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [loading, setLoading] = useState(true);
  const [captureMode, setCaptureMode] = useState<'idle' | 'pdf' | 'email' | 'text' | null>(null);
  const [showReminders, setShowReminders] = useState(false);
  const [reminderConfig, setReminderConfig] = useState<ReminderConfig>(defaultReminderConfig);

  const loadData = useCallback(async () => {
    try {
      const [dl, settings] = await Promise.all([
        fetchDeadlines('confirmed'),
        fetchReminderSettings(),
      ]);
      setDeadlines(dl);
      setReminderConfig(settings);
    } catch (err) {
      console.error('Failed to load data:', err);
      toast.error('Failed to load deadlines');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const confirmed = useMemo(() => deadlines.filter(d => d.status === 'confirmed'), [deadlines]);
  const thisWeek = useMemo(() => confirmed.filter(d => isThisWeek(d.dueDate)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [confirmed]);
  const nextWeek = useMemo(() => confirmed.filter(d => isNextWeek(d.dueDate)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [confirmed]);
  const later    = useMemo(() => confirmed.filter(d => isLater(d.dueDate)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [confirmed]);

  const handleAdd = async (newDeadlines: Deadline[]) => {
    try {
      const saved = await confirmExtractedItems(newDeadlines);
      setDeadlines(prev => [...prev, ...saved]);
      setCaptureMode(null);
      toast.success(`${saved.length} deadline${saved.length > 1 ? 's' : ''} added to dashboard`);
    } catch (err) {
      console.error('Failed to add deadlines:', err);
      toast.error('Failed to save deadlines');
    }
  };

  const handleSettingsChange = async (config: ReminderConfig) => {
    setReminderConfig(config);
    try {
      await updateReminderSettings(config);
    } catch (err) {
      console.error('Failed to save settings:', err);
      toast.error('Failed to save settings');
    }
  };

  const handleExport = () => {
    const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const rows = confirmed
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .map(d => `
        <tr>
          <td>${d.dueDate}</td>
          <td>${d.dueTime}</td>
          <td>${d.title}</td>
          <td>${d.course}</td>
          <td>${d.taskType}</td>
          ${d.notes ? `<td>${d.notes}</td>` : '<td></td>'}
        </tr>`)
      .join('');

    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>DeadlineOS — Deadlines</title>
  <style>
    body { font-family: sans-serif; padding: 2rem; color: #111; }
    h1 { font-size: 1.4rem; margin-bottom: 0.25rem; }
    p { font-size: 0.85rem; color: #555; margin-bottom: 1.5rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
    th { text-align: left; border-bottom: 2px solid #111; padding: 0.4rem 0.6rem; }
    td { padding: 0.4rem 0.6rem; border-bottom: 1px solid #ddd; vertical-align: top; }
    @media print { body { padding: 1rem; } }
  </style>
</head>
<body>
  <h1>DeadlineOS — Deadlines</h1>
  <p>Exported ${date} &nbsp;·&nbsp; ${confirmed.length} deadline${confirmed.length !== 1 ? 's' : ''}</p>
  <table>
    <thead><tr><th>Date</th><th>Time</th><th>Title</th><th>Course</th><th>Type</th><th>Notes</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (!win) { toast.error('Pop-up blocked — please allow pop-ups and try again'); return; }
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Zap className="w-6 h-6 text-primary" />
                <h1 className="font-display text-xl font-bold text-foreground">DeadlineOS</h1>
              </div>
              <span className="hidden sm:inline text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Dashboard</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowReminders(true)}>
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline ml-1.5">Settings</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline ml-1.5">Export</span>
              </Button>
              <Button size="sm" onClick={() => setCaptureMode('idle')}>
                <Plus className="w-4 h-4" />
                <span className="ml-1.5">Capture</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero message */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
            Stay ahead of every deadline.
          </h2>
          <p className="text-muted-foreground mt-1">
            A trusted overview of your upcoming deliverables — captured from fragmented sources.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Deadline lists */}
          <div className="lg:col-span-2 space-y-8">
            <DeadlineSection title="This Week" deadlines={thisWeek} />
            <DeadlineSection title="Next Week" deadlines={nextWeek} />
            <DeadlineSection title="Later" deadlines={later} />

            {/* Quick capture */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4">
              {[
                { label: 'Upload PDF', sub: 'Syllabus or handout', action: () => setCaptureMode('pdf') },
                { label: 'Forward Email', sub: 'Paste email content', action: () => setCaptureMode('email') },
              ].map(item => (
                <button
                  key={item.label}
                  onClick={item.action}
                  className="p-4 rounded-xl border border-dashed border-border hover:border-primary/40 hover:bg-primary/5 transition-all text-left group"
                >
                  <p className="text-sm font-medium group-hover:text-primary transition-colors">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.sub}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <WeeklyOverview deadlines={thisWeek} />
          </div>
        </div>
      </main>

      {/* Panels */}
      <AnimatePresence>
        {captureMode !== null && <CapturePanel initialMode={captureMode} onAdd={handleAdd} onClose={() => setCaptureMode(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {showReminders && (
          <ReminderSettings
            config={reminderConfig}
            onChange={handleSettingsChange}
            onClose={() => setShowReminders(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Index;
