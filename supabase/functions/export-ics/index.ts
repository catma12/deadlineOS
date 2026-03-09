import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function formatICSDate(dateStr: string, timeStr: string): string {
  const date = new Date(dateStr + 'T12:00:00');
  // Parse time like "2:00 PM", "11:59 PM"
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (match) {
    let hours = parseInt(match[1]);
    const minutes = parseInt(match[2]);
    const ampm = match[3].toUpperCase();
    if (ampm === 'PM' && hours !== 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
    date.setHours(hours, minutes, 0, 0);
  }
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json().catch(() => ({}));
    const deadlineIds = body.deadlineIds as string[] | undefined;

    let query = supabase.from('deadlines').select('*').eq('status', 'confirmed');
    if (deadlineIds && deadlineIds.length > 0) {
      query = query.in('id', deadlineIds);
    }
    const { data: deadlines, error } = await query;
    if (error) throw error;

    const events = (deadlines || []).map(d => {
      const dtStart = formatICSDate(d.due_date, d.due_time);
      const dtEnd = formatICSDate(d.due_date, d.due_time);
      return `BEGIN:VEVENT
DTSTART:${dtStart}
DTEND:${dtEnd}
SUMMARY:${d.title}
DESCRIPTION:Course: ${d.course}\\nType: ${d.task_type}\\n${d.notes || ''}
UID:${d.id}@deadlineos
END:VEVENT`;
    });

    const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//DeadlineOS//EN
CALSCALE:GREGORIAN
${events.join('\n')}
END:VCALENDAR`;

    return new Response(ics, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/calendar',
        'Content-Disposition': 'attachment; filename="deadlines.ics"',
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: 'Export failed' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
