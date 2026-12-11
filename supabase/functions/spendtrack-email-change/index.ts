import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function respond(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  const visible = localPart.length > 1 ? localPart[0] : '';
  return `${visible}***@${domain}`;
}

Deno.serve(async (request: Request): Promise<Response> => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return respond({ error: 'Method not allowed.' }, 405);

  try {
    const body: unknown = await request.json();
    if (!isRecord(body)) return respond({ error: 'Invalid request.' }, 400);

    const { action, sessionToken } = body;
    if (
      typeof sessionToken !== 'string' ||
      !/^[0-9a-f]{64}$/.test(sessionToken) ||
      typeof action !== 'string'
    ) {
      return respond({ error: 'Your session is invalid. Please log in again.' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('Email verification is missing Supabase server configuration.');
      return respond({ error: 'Email verification is not configured. Please try again later.' }, 500);
    }

    const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    if (action === 'send') {
      const newEmail = body.newEmail;
      const resendApiKey = Deno.env.get('RESEND_API_KEY');
      const emailFrom = Deno.env.get('EMAIL_FROM');
      if (!resendApiKey || !emailFrom) {
        console.error('Email verification is missing Resend server configuration.');
        return respond({ error: 'Email verification is not configured. Please try again later.' }, 500);
      }
      if (typeof newEmail !== 'string' || newEmail.length > 254) {
        return respond({ error: 'Enter a valid email address.' }, 400);
      }

      const { data, error } = await serviceClient.rpc('spendtrack_begin_email_change', {
        p_session_token: sessionToken,
        p_new_email: newEmail,
      });
      if (error) return respond({ error: error.message }, 400);
      if (!isRecord(data) || typeof data.code !== 'string' || typeof data.recipient !== 'string') {
        console.error('The email verification RPC returned an invalid response.');
        return respond({ error: 'Could not prepare an email verification code.' }, 500);
      }

      const emailResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [data.recipient],
          subject: 'Your SpendTrack email change code',
          text: `Your SpendTrack verification code is ${data.code}. It expires in 10 minutes. If you did not request this change, you can ignore this email.`,
          html: `<p>Your SpendTrack verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:6px">${data.code}</p><p>It expires in 10 minutes. If you did not request this change, you can ignore this email.</p>`,
        }),
      });
      if (!emailResponse.ok) {
        console.error('Resend could not deliver the SpendTrack verification email.', emailResponse.status);
        const { error: cancelError } = await serviceClient.rpc('spendtrack_cancel_email_change', {
          p_session_token: sessionToken,
        });
        if (cancelError) console.error('Could not invalidate an undelivered verification code.', cancelError);
        return respond({ error: 'Could not send the verification email. Please try again later.' }, 502);
      }

      return respond({ destination: maskEmail(data.recipient) });
    }

    if (action === 'verify') {
      const { code, firstName, lastName } = body;
      if (
        typeof code !== 'string' ||
        typeof firstName !== 'string' ||
        typeof lastName !== 'string'
      ) {
        return respond({ error: 'Enter the 4-digit verification code.' }, 400);
      }

      const { data, error } = await serviceClient.rpc('spendtrack_confirm_email_change', {
        p_session_token: sessionToken,
        p_code: code,
        p_first_name: firstName,
        p_last_name: lastName,
      });
      if (error) return respond({ error: error.message }, 400);
      if (!isRecord(data)) {
        console.error('The email confirmation RPC returned an invalid response.');
        return respond({ error: 'Could not verify the email change.' }, 500);
      }
      if (typeof data.error === 'string') return respond({ error: data.error }, 400);
      return respond({ user: data });
    }

    if (action === 'cancel') {
      const { error } = await serviceClient.rpc('spendtrack_cancel_email_change', {
        p_session_token: sessionToken,
      });
      if (error) return respond({ error: error.message }, 400);
      return respond({ cancelled: true });
    }

    return respond({ error: 'Unknown email verification action.' }, 400);
  } catch (error) {
    console.error('SpendTrack email verification request failed.', error);
    return respond({ error: 'Could not process the email verification request.' }, 500);
  }
});
