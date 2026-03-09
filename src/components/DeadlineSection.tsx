import { Deadline } from '@/lib/types';
import { DeadlineCard } from './DeadlineCard';

interface Props {
  title: string;
  deadlines: Deadline[];
}

export const DeadlineSection = ({ title, deadlines }: Props) => (
  <div className="space-y-3">
    <div className="flex items-center gap-3">
      <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
      <span className="inline-flex items-center justify-center h-6 min-w-[1.5rem] px-2 rounded-full bg-primary/10 text-primary text-xs font-semibold">
        {deadlines.length}
      </span>
    </div>
    {deadlines.length === 0 ? (
      <div className="p-8 text-center rounded-lg border border-dashed border-border">
        <p className="text-muted-foreground text-sm">No deadlines in this period. You're all caught up! 🎉</p>
      </div>
    ) : (
      <div className="space-y-2">
        {deadlines.map((d, i) => (
          <DeadlineCard key={d.id} deadline={d} index={i} />
        ))}
      </div>
    )}
  </div>
);
