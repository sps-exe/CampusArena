// Vercel runs this once a day (see vercel.json) so that Supabase does not pause the free database.
export default async function ping(request, response) {
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  try {
    const answer = await fetch(`${process.env.VITE_SUPABASE_URL}/rest/v1/rpc/ping`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: '{}'
    });
    response.status(answer.ok ? 200 : 502).json({ database: answer.ok });
  } catch {
    response.status(502).json({ database: false });
  }
}
