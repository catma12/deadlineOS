import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const getDate = (daysFromNow: number) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
};

const today = () => new Date().toISOString().split('T')[0];

const SYSTEM_PROMPT = `You are a deadline extraction assistant. Extract every deadline, assignment, quiz, project, survey, and administrative task from the provided content.

Return ONLY a JSON array with this exact structure, no other text or explanation:
[{"title":"...","course":"course name or Unknown Course","dueDate":"YYYY-MM-DD","dueTime":"H:MM AM/PM","taskType":"Project|Homework|Quiz|Survey|Admin","confidenceScore":0.9,"notes":"any relevant detail"}]

Rules:
- If a date is relative (e.g. "next Wednesday"), resolve it from today's date.
- If a date is ambiguous, estimate from context and lower the confidence score.
- Use "11:59 PM" for missing times.
- If no course is mentioned, use "Unknown Course".
- Omit anything that is clearly not a student task or deadline.`;

// ---- Claude helper ----

async function callClaude(apiKey: string, messages: object[]): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    // Surface billing errors with a recognisable prefix so the client can show a helpful message
    if (response.status === 400 && err.includes('credit balance is too low')) {
      throw new Error('ANTHROPIC_NO_CREDITS: Add credits at console.anthropic.com/settings/billing');
    }
    throw new Error(`Anthropic API error ${response.status}: ${err}`);
  }

  const result = await response.json();
  return result.content?.[0]?.text ?? '';
}

// deno-lint-ignore no-explicit-any
function parseItems(text: string, sourceType: string): any[] {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    // deno-lint-ignore no-explicit-any
    const items: any[] = JSON.parse(match[0]);
    return items.map(item => ({
      tempId: crypto.randomUUID(),
      title: item.title || 'Untitled',
      course: item.course || 'Unknown Course',
      dueDate: item.dueDate || getDate(7),
      dueTime: item.dueTime || '11:59 PM',
      taskType: item.taskType || 'Homework',
      sourceType,
      confidenceScore: typeof item.confidenceScore === 'number' ? item.confidenceScore : 0.8,
      status: 'pending',
      notes: item.notes || '',
    }));
  } catch {
    return [];
  }
}

// ---- PDF ----

// deno-lint-ignore no-explicit-any
async function extractFromPDF(pdfBase64: string): Promise<any[]> {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');

  if (!apiKey || !pdfBase64) {
    // Fallback mock when no API key is configured
    return [
      { tempId: crypto.randomUUID(), title: 'Case Write-Up: Netflix Strategy', course: '15.900 Strategy', dueDate: getDate(5), dueTime: '5:00 PM', taskType: 'Homework', sourceType: 'PDF', confidenceScore: 0.91, status: 'pending', notes: 'Extracted from syllabus' },
      { tempId: crypto.randomUUID(), title: 'Midterm Review Quiz', course: '15.401 Finance', dueDate: getDate(9), dueTime: '10:00 AM', taskType: 'Quiz', sourceType: 'PDF', confidenceScore: 0.85, status: 'pending', notes: 'Extracted from syllabus' },
      { tempId: crypto.randomUUID(), title: 'Team Evaluation Form', course: '15.322 Leading Organizations', dueDate: getDate(7), dueTime: '11:59 PM', taskType: 'Admin', sourceType: 'PDF', confidenceScore: 0.78, status: 'pending', notes: 'Extracted from syllabus' },
    ];
  }

  const text = await callClaude(apiKey, [{
    role: 'user',
    content: [
      {
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 },
      },
      {
        type: 'text',
        text: `Today is ${today()}. Extract all deadlines from this document.`,
      },
    ],
  }]);

  return parseItems(text, 'PDF');
}

// ---- Text ----

// deno-lint-ignore no-explicit-any
async function extractFromText(rawInput: string): Promise<any[]> {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');

  if (!apiKey || !rawInput.trim()) {
    const title = rawInput.trim().length > 60
      ? rawInput.trim().slice(0, 60) + '…'
      : rawInput.trim() || 'Untitled';
    return [
      { tempId: crypto.randomUUID(), title, course: 'Unknown Course', dueDate: getDate(3), dueTime: '11:59 PM', taskType: 'Homework', sourceType: 'Text', confidenceScore: 0.7, status: 'pending', notes: 'Parsed from text input' },
    ];
  }

  const text = await callClaude(apiKey, [{
    role: 'user',
    content: `Today is ${today()}. Extract all deadlines from the following text:\n\n${rawInput}`,
  }]);

  return parseItems(text, 'Text');
}

// ---- Email ----

// deno-lint-ignore no-explicit-any
async function extractFromEmail(rawInput: string): Promise<any[]> {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');

  if (!apiKey || !rawInput.trim()) {
    return [
      { tempId: crypto.randomUUID(), title: 'Career Trek RSVP', course: 'CDO (Career Development)', dueDate: getDate(1), dueTime: '5:00 PM', taskType: 'Admin', sourceType: 'Email', confidenceScore: 0.82, status: 'pending', notes: 'Extracted from forwarded email' },
    ];
  }

  const text = await callClaude(apiKey, [{
    role: 'user',
    content: `Today is ${today()}. Extract all deadlines from the following email content:\n\n${rawInput}`,
  }]);

  return parseItems(text, 'Email');
}

// ---- Handler ----

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { sourceType, rawInput } = await req.json();

    // deno-lint-ignore no-explicit-any
    let items: any[];
    switch (sourceType) {
      case 'PDF':   items = await extractFromPDF(rawInput || ''); break;
      case 'Text':  items = await extractFromText(rawInput || ''); break;
      case 'Email': items = await extractFromEmail(rawInput || ''); break;
      default:
        return new Response(
          JSON.stringify({ error: 'Invalid sourceType. Must be PDF, Text, or Email.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    return new Response(JSON.stringify({ items }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Extraction error:', error);
    const detail = String(error);
    const isNoCreds = detail.includes('ANTHROPIC_NO_CREDITS');
    return new Response(
      JSON.stringify({ error: isNoCreds ? 'ANTHROPIC_NO_CREDITS' : 'Extraction failed', detail }),
      {
        status: isNoCreds ? 402 : 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
