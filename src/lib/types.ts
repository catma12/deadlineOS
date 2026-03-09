export type TaskType = 'Project' | 'Homework' | 'Quiz' | 'Survey' | 'Admin';
export type SourceType = 'PDF' | 'Email' | 'Text';
export type DeadlineStatus = 'pending' | 'confirmed';

export interface Deadline {
  id: string;
  title: string;
  course: string;
  dueDate: string; // ISO date
  dueTime: string; // e.g. "2:00 PM"
  taskType: TaskType;
  sourceType: SourceType;
  confidenceScore: number; // 0-1
  status: DeadlineStatus;
  reminderPreset: string;
  notes: string;
}

export interface ReminderConfig {
  Project: number; // hours before
  Homework: number;
  Quiz: number;
  Survey: number;
  Admin: number;
  weeklyDigest: boolean;
}
