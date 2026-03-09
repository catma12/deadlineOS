import { ReminderConfig, TaskType } from '@/lib/types';
import { X, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  config: ReminderConfig;
  onChange: (config: ReminderConfig) => void;
  onClose: () => void;
}

const taskTypes: TaskType[] = ['Project', 'Homework', 'Quiz', 'Survey', 'Admin'];

const presets = [
  { label: '2h', value: 2 },
  { label: '4h', value: 4 },
  { label: '12h', value: 12 },
  { label: '24h', value: 24 },
  { label: '48h', value: 48 },
];

export const ReminderSettings = ({ config, onChange, onClose }: Props) => {
  const setTiming = (type: TaskType, hours: number) => {
    onChange({ ...config, [type]: hours });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-foreground/30 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="w-full max-w-lg bg-card rounded-2xl shadow-2xl border border-border overflow-hidden"
      >
        <div className="flex items-center justify-between p-5 border-b border-border">
          <h2 className="font-display text-lg font-semibold">Reminder Settings</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        <div className="p-5 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Timing by type */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-primary" />
              <p className="text-sm font-medium">Reminder lead time by task type</p>
            </div>
            <div className="space-y-3">
              {taskTypes.map(type => (
                <div key={type} className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{type}</span>
                  <div className="flex gap-1">
                    {presets.map(p => (
                      <button
                        key={p.value}
                        onClick={() => setTiming(type, p.value)}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                          config[type] === p.value
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground hover:bg-muted/80'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly digest */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
            <div>
              <p className="text-sm font-medium">Weekly Digest</p>
              <p className="text-xs text-muted-foreground">Get a summary every Sunday at 8 PM</p>
            </div>
            <button
              onClick={() => onChange({ ...config, weeklyDigest: !config.weeklyDigest })}
              className={`relative w-11 h-6 rounded-full transition-colors ${
                config.weeklyDigest ? 'bg-primary' : 'bg-border'
              }`}
            >
              <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-card shadow transition-transform ${
                config.weeklyDigest ? 'translate-x-[22px]' : 'translate-x-0.5'
              }`} />
            </button>
          </div>

        </div>
      </motion.div>
    </motion.div>
  );
};
