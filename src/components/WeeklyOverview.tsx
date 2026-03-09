import { Deadline, TaskType } from '@/lib/types';
import { motion } from 'framer-motion';
import { TrendingUp, Calendar, AlertCircle } from 'lucide-react';

const typeColors: Record<TaskType, string> = {
  Project: 'bg-badge-project',
  Homework: 'bg-badge-homework',
  Quiz: 'bg-badge-quiz',
  Survey: 'bg-badge-survey',
  Admin: 'bg-badge-admin',
};

const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const WeeklyOverview = ({ deadlines }: { deadlines: Deadline[] }) => {
  // Count by type
  const typeCounts = deadlines.reduce<Record<string, number>>((acc, d) => {
    acc[d.taskType] = (acc[d.taskType] || 0) + 1;
    return acc;
  }, {});

  // Count by day of week
  const dayCounts = deadlines.reduce<Record<number, number>>((acc, d) => {
    const day = new Date(d.dueDate + 'T12:00:00').getDay();
    // Convert to Mon=0...Sun=6
    const idx = day === 0 ? 6 : day - 1;
    acc[idx] = (acc[idx] || 0) + 1;
    return acc;
  }, {});

  const maxCount = Math.max(...Object.values(dayCounts), 1);
  const busiestIdx = Object.entries(dayCounts).sort(([, a], [, b]) => b - a)[0];
  const busiestDay = busiestIdx ? dayNames[Number(busiestIdx[0])] : '—';

  return (
    <div className="bg-panel rounded-xl p-5 space-y-5">
      <h3 className="font-display text-base font-semibold text-panel-foreground flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-primary" />
        Weekly Overview
      </h3>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-panel-muted rounded-lg p-3 text-center">
          <p className="text-2xl font-display font-bold text-primary">{deadlines.length}</p>
          <p className="text-xs text-panel-foreground/60">Total</p>
        </motion.div>
        <div className="bg-panel-muted rounded-lg p-3 text-center">
          <p className="text-2xl font-display font-bold text-panel-foreground">{Object.keys(typeCounts).length}</p>
          <p className="text-xs text-panel-foreground/60">Types</p>
        </div>
        <div className="bg-panel-muted rounded-lg p-3 text-center flex flex-col items-center justify-center">
          <div className="flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-primary" />
            <p className="text-sm font-display font-bold text-panel-foreground">{busiestDay}</p>
          </div>
          <p className="text-xs text-panel-foreground/60">Busiest</p>
        </div>
      </div>

      {/* Day density chart */}
      <div>
        <p className="text-xs text-panel-foreground/50 mb-3 uppercase tracking-wider">Workload density</p>
        <div className="flex gap-1.5">
          {dayNames.map((day, i) => {
            const count = dayCounts[i] || 0;
            const BAR_MAX_PX = 52;
            const barPx = count > 0 ? Math.max(Math.round((count / maxCount) * BAR_MAX_PX), 10) : 3;
            const isBusiest = count > 0 && count === maxCount;
            return (
              <div key={day} className="flex-1 flex flex-col items-center gap-1">
                {/* Fixed-height chart area — bars grow upward from the bottom */}
                <div className="w-full flex flex-col justify-end" style={{ height: BAR_MAX_PX + 18 }}>
                  {/* Count label */}
                  {count > 0 && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.05 + 0.3 }}
                      className={`text-[10px] font-semibold text-center mb-0.5 ${isBusiest ? 'text-primary' : 'text-panel-foreground/60'}`}
                    >
                      {count}
                    </motion.span>
                  )}
                  {/* Bar */}
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: barPx }}
                    transition={{ delay: i * 0.05, duration: 0.45, ease: 'easeOut' }}
                    className={`w-full rounded-sm ${
                      isBusiest
                        ? 'bg-primary'
                        : count > 0
                        ? 'bg-primary/50'
                        : 'bg-panel-muted/40'
                    }`}
                  />
                </div>
                {/* Day label */}
                <span className={`text-[10px] ${isBusiest ? 'text-primary font-semibold' : 'text-panel-foreground/50'}`}>
                  {day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Type breakdown */}
      <div>
        <p className="text-xs text-panel-foreground/50 mb-2 uppercase tracking-wider">By type</p>
        <div className="space-y-1.5">
          {(Object.entries(typeCounts) as [TaskType, number][]).map(([type, count]) => (
            <div key={type} className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${typeColors[type]}`} />
              <span className="text-xs text-panel-foreground/80 flex-1">{type}</span>
              <span className="text-xs font-medium text-panel-foreground">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
