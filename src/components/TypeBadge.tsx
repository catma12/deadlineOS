import { TaskType } from '@/lib/types';

const badgeColors: Record<TaskType, string> = {
  Project: 'bg-badge-project text-primary-foreground',
  Homework: 'bg-badge-homework text-primary-foreground',
  Quiz: 'bg-badge-quiz text-primary-foreground',
  Survey: 'bg-badge-survey text-primary-foreground',
  Admin: 'bg-badge-admin text-primary-foreground',
};

export const TypeBadge = ({ type }: { type: TaskType }) => (
  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badgeColors[type]}`}>
    {type}
  </span>
);
