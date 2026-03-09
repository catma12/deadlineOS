import { Deadline } from '@/lib/types';
import { TypeBadge } from './TypeBadge';
import { Calendar, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr + 'T12:00:00');
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
};

export const DeadlineCard = ({ deadline, index = 0 }: { deadline: Deadline; index?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.05, duration: 0.25 }}
    className="group flex items-center justify-between p-4 bg-card rounded-lg border border-border hover:border-primary/30 hover:shadow-sm transition-all duration-200"
  >
    <div className="flex items-center gap-4 min-w-0">
      <div className="hidden sm:flex w-10 h-10 rounded-lg bg-muted items-center justify-center shrink-0">
        <Calendar className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <p className="font-medium text-card-foreground truncate">{deadline.title}</p>
        <p className="text-sm text-muted-foreground truncate">{deadline.course}</p>
      </div>
    </div>
    <div className="flex items-center gap-3 shrink-0 ml-4">
      <TypeBadge type={deadline.taskType} />
      <div className="hidden md:flex items-center gap-1 text-sm text-muted-foreground">
        <Clock className="w-3.5 h-3.5" />
        <span>{formatDate(deadline.dueDate)}, {deadline.dueTime}</span>
      </div>
    </div>
  </motion.div>
);
