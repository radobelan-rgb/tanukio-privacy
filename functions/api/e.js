// POST /api/e – stores one anonymous count (view, play_click or ios_interest) in the D1 database bound as STATS.
// Stored: day (UTC), event, utm_source, utm_medium, utm_campaign, language, device type,
// and for views without utm tags the domain of the referring site (table refs).
// Not stored: IP address, full user agent, cookies or any identifier.
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|meta-externalagent|whatsapp|telegram|curl|wget|python|okhttp|java\//i;
const EVENTS = new Set(['view', 'play_click', 'ios_interest', 'life_view', 'life_start', 'life_print', 'life_share']);

const clean = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60);

function device(ua) {
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && /mobile/i.test(ua))) return 'ios';
  return 'other';
}

export async function ensureTable(db) {
  await db.prepare(
    'CREATE TABLE IF NOT EXISTS hits (day TEXT NOT NULL, event TEXT NOT NULL, source TEXT, medium TEXT, campaign TEXT, lang TEXT, device TEXT, n INTEGER NOT NULL DEFAULT 0, ' +
    'PRIMARY KEY (day, event, source, medium, campaign, lang, device))'
  ).run();
  await db.prepare(
    'CREATE TABLE IF NOT EXISTS refs (day TEXT NOT NULL, ref TEXT NOT NULL, device TEXT, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, ref, device))'
  ).run();
}

const cleanHost = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9.-]/g, '').slice(0, 80);

export async function onRequestPost({ request, env }) {
  const ua = request.headers.get('user-agent') || '';
  if (!env.STATS || BOTS.test(ua)) return new Response(null, { status: 204 });
  let data = {};
  try { data = await request.json(); } catch (e) { return new Response(null, { status: 204 }); }
  const event = clean(data.event);
  if (!EVENTS.has(event)) return new Response(null, { status: 204 });
  const day = new Date().toISOString().slice(0, 10);
  const row = [day, event, clean(data.source), clean(data.medium), clean(data.campaign), clean(data.lang).slice(0, 5), device(ua)];
  const upsert = 'INSERT INTO hits (day, event, source, medium, campaign, lang, device, n) VALUES (?, ?, ?, ?, ?, ?, ?, 1) ' +
    'ON CONFLICT (day, event, source, medium, campaign, lang, device) DO UPDATE SET n = n + 1';
  try {
    await env.STATS.prepare(upsert).bind(...row).run();
  } catch (e) {
    await ensureTable(env.STATS);
    await env.STATS.prepare(upsert).bind(...row).run();
  }
  if (event === 'view' && !row[2] && !row[4]) {
    const ref = 'INSERT INTO refs (day, ref, device, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, ref, device) DO UPDATE SET n = n + 1';
    const args = [day, cleanHost(data.ref), row[6]];
    try { await env.STATS.prepare(ref).bind(...args).run(); }
    catch (e) { await ensureTable(env.STATS); await env.STATS.prepare(ref).bind(...args).run(); }
  }
  return new Response(null, { status: 204 });
}
