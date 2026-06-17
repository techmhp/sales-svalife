/**
 * Netlify Function — save-lead
 * Saves contact/lead rows to Supabase contact_leads table.
 *
 * Env vars (set in Netlify dashboard):
 *   SUPABASE_URL – https://bovmaaszcrrlwiklfnpo.supabase.co
 *   SUPABASE_KEY – anon/publishable key
 */
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.error('[save-lead] Supabase env vars missing');
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Database not configured' }),
    };
  }

  try {
    const payload = JSON.parse(event.body ?? '{}');

    const res = await fetch(`${SUPABASE_URL}/rest/v1/contact_leads`, {
      method: 'POST',
      headers: {
        apikey:         SUPABASE_KEY,
        Authorization:  `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer:         'return=minimal',
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('[save-lead] Supabase error:', res.status, errText);
      return {
        statusCode: res.status,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: errText }),
      };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ success: true }),
    };
  } catch (err) {
    console.error('[save-lead] Unhandled error:', err);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};
