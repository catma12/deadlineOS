
-- Create enum types
CREATE TYPE public.task_type AS ENUM ('Project', 'Homework', 'Quiz', 'Survey', 'Admin');
CREATE TYPE public.source_type AS ENUM ('Canvas', 'PDF', 'Email', 'Text');
CREATE TYPE public.deadline_status AS ENUM ('pending', 'confirmed');
CREATE TYPE public.export_mode AS ENUM ('google', 'ics', 'dedicated');

-- Create deadlines table
CREATE TABLE public.deadlines (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  course TEXT NOT NULL DEFAULT '',
  due_date TEXT NOT NULL,
  due_time TEXT NOT NULL DEFAULT '11:59 PM',
  task_type public.task_type NOT NULL DEFAULT 'Homework',
  source_type public.source_type NOT NULL DEFAULT 'Text',
  confidence_score NUMERIC NOT NULL DEFAULT 1.0,
  status public.deadline_status NOT NULL DEFAULT 'confirmed',
  reminder_preset TEXT NOT NULL DEFAULT '24h',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create reminder_settings table (single row config)
CREATE TABLE public.reminder_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_lead_hours INTEGER NOT NULL DEFAULT 48,
  homework_lead_hours INTEGER NOT NULL DEFAULT 24,
  quiz_lead_hours INTEGER NOT NULL DEFAULT 4,
  survey_lead_hours INTEGER NOT NULL DEFAULT 4,
  admin_lead_hours INTEGER NOT NULL DEFAULT 12,
  weekly_digest_enabled BOOLEAN NOT NULL DEFAULT true,
  export_mode public.export_mode NOT NULL DEFAULT 'google',
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.deadlines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_settings ENABLE ROW LEVEL SECURITY;

-- Permissive policies (no auth required for this MVP)
CREATE POLICY "Allow all access to deadlines" ON public.deadlines FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to reminder_settings" ON public.reminder_settings FOR ALL USING (true) WITH CHECK (true);

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_deadlines_updated_at
  BEFORE UPDATE ON public.deadlines
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_reminder_settings_updated_at
  BEFORE UPDATE ON public.reminder_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
