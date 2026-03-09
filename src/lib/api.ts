import { supabase } from '@/integrations/supabase/client';
import { Deadline, ReminderConfig } from './types';
import type { Tables } from '@/integrations/supabase/types';
import { sampleDeadlines, extractedFromPDF, extractedFromEmail, defaultReminderConfig } from './mockData';

const MOCK = import.meta.env.VITE_MOCK === 'true';

type DbDeadline = Tables<'deadlines'>;
type DbSettings = Tables<'reminder_settings'>;

// Map DB row to frontend Deadline type
function mapDeadline(row: DbDeadline): Deadline {
  return {
    id: row.id,
    title: row.title,
    course: row.course,
    dueDate: row.due_date,
    dueTime: row.due_time,
    taskType: row.task_type,
    sourceType: row.source_type,
    confidenceScore: Number(row.confidence_score),
    status: row.status,
    reminderPreset: row.reminder_preset,
    notes: row.notes,
  };
}

function mapSettings(row: DbSettings): ReminderConfig {
  return {
    Project: row.project_lead_hours,
    Homework: row.homework_lead_hours,
    Quiz: row.quiz_lead_hours,
    Survey: row.survey_lead_hours,
    Admin: row.admin_lead_hours,
    weeklyDigest: row.weekly_digest_enabled,
  };
}

// ---- Deadlines ----

export async function fetchDeadlines(status?: string): Promise<Deadline[]> {
  if (MOCK) {
    return status ? sampleDeadlines.filter(d => d.status === status) : sampleDeadlines;
  }
  let query = supabase.from('deadlines').select('*').order('due_date', { ascending: true });
  if (status) query = query.eq('status', status as 'pending' | 'confirmed');
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(mapDeadline);
}

export async function createDeadline(deadline: Omit<Deadline, 'id'>): Promise<Deadline> {
  if (MOCK) return { ...deadline, id: `mock-${Date.now()}` };
  const { data, error } = await supabase.from('deadlines').insert({
    title: deadline.title,
    course: deadline.course,
    due_date: deadline.dueDate,
    due_time: deadline.dueTime,
    task_type: deadline.taskType,
    source_type: deadline.sourceType,
    confidence_score: deadline.confidenceScore,
    status: deadline.status,
    reminder_preset: deadline.reminderPreset,
    notes: deadline.notes,
  }).select().single();
  if (error) throw error;
  return mapDeadline(data);
}

export async function updateDeadline(id: string, updates: Partial<Deadline>): Promise<Deadline> {
  if (MOCK) {
    const existing = sampleDeadlines.find(d => d.id === id) ?? ({ id } as Deadline);
    return { ...existing, ...updates };
  }
  const dbUpdates: Record<string, unknown> = {};
  if (updates.title !== undefined) dbUpdates.title = updates.title;
  if (updates.course !== undefined) dbUpdates.course = updates.course;
  if (updates.dueDate !== undefined) dbUpdates.due_date = updates.dueDate;
  if (updates.dueTime !== undefined) dbUpdates.due_time = updates.dueTime;
  if (updates.taskType !== undefined) dbUpdates.task_type = updates.taskType;
  if (updates.sourceType !== undefined) dbUpdates.source_type = updates.sourceType;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.reminderPreset !== undefined) dbUpdates.reminder_preset = updates.reminderPreset;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
  if (updates.confidenceScore !== undefined) dbUpdates.confidence_score = updates.confidenceScore;

  const { data, error } = await supabase.from('deadlines').update(dbUpdates).eq('id', id).select().single();
  if (error) throw error;
  return mapDeadline(data);
}

export async function deleteDeadline(id: string): Promise<void> {
  if (MOCK) return;
  const { error } = await supabase.from('deadlines').delete().eq('id', id);
  if (error) throw error;
}

// ---- Confirm extracted items ----

export async function confirmExtractedItems(items: Omit<Deadline, 'id'>[]): Promise<Deadline[]> {
  if (MOCK) return items.map((d, i) => ({ ...d, id: `mock-${Date.now()}-${i}`, status: 'confirmed' as const }));
  const rows = items.map(d => ({
    title: d.title,
    course: d.course,
    due_date: d.dueDate,
    due_time: d.dueTime,
    task_type: d.taskType,
    source_type: d.sourceType,
    confidence_score: d.confidenceScore,
    status: 'confirmed' as const,
    reminder_preset: d.reminderPreset,
    notes: d.notes,
  }));
  const { data, error } = await supabase.from('deadlines').insert(rows).select();
  if (error) throw error;
  return (data || []).map(mapDeadline);
}

// ---- Extract (edge function) ----

export interface ExtractedItem {
  tempId: string;
  title: string;
  course: string;
  dueDate: string;
  dueTime: string;
  taskType: string;
  sourceType: string;
  confidenceScore: number;
  status: string;
  notes: string;
}

export async function extractDeadlines(sourceType: string, rawInput: string): Promise<ExtractedItem[]> {
  if (MOCK) {
    const pool = sourceType === 'Email' ? extractedFromEmail : extractedFromPDF;
    return pool.map(d => ({
      tempId: d.id,
      title: d.title,
      course: d.course,
      dueDate: d.dueDate,
      dueTime: d.dueTime,
      taskType: d.taskType,
      sourceType: d.sourceType,
      confidenceScore: d.confidenceScore,
      status: d.status,
      notes: d.notes,
    }));
  }
  const { data, error } = await supabase.functions.invoke('extract', {
    body: { sourceType, rawInput },
  });
  if (error) throw error;
  return data.items;
}

// ---- Reminder Settings ----

export async function fetchReminderSettings(): Promise<ReminderConfig> {
  if (MOCK) return defaultReminderConfig;
  const { data, error } = await supabase.from('reminder_settings').select('*').limit(1).single();
  if (error) throw error;
  return mapSettings(data);
}

export async function updateReminderSettings(config: ReminderConfig): Promise<ReminderConfig> {
  if (MOCK) return config;
  // Get the existing settings row id
  const { data: existing } = await supabase.from('reminder_settings').select('id').limit(1).single();
  if (!existing) throw new Error('No settings found');

  const { data, error } = await supabase.from('reminder_settings').update({
    project_lead_hours: config.Project,
    homework_lead_hours: config.Homework,
    quiz_lead_hours: config.Quiz,
    survey_lead_hours: config.Survey,
    admin_lead_hours: config.Admin,
    weekly_digest_enabled: config.weeklyDigest,
  }).eq('id', existing.id).select().single();
  if (error) throw error;
  return mapSettings(data);
}
