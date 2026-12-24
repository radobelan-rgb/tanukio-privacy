// GET /api/stats – totals per day, campaign, device and event. Only counts, nothing personal.
// Needs ?key= or X-Stats-Key header when STATS_KEY is set. Optional filters: ?from=2026-12-24&campaign=payday_boost
import { ensureTable } from './e.js';

export async function onRequestGet({ request, env }) {
  if (!env.STATS) return Response.json({ error: 'STATS database is not bound' }, { status: 503 });
  // Private once STATS_KEY is set in Cloudflare (Pages › Settings › Variables, type Secret).
  if (env.STATS_KEY) {
    const u = new URL(request.url);
    const given = request.headers.get('X-Stats-Key') || u.searchParams.get('key') || '';
    if (given !== env.STATS_KEY) return Response.json({ error: 'key' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  await ensureTable(env.STATS);
  const url = new URL(request.url);
  const from = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('from') || '') ? url.searchParams.get('from') : '0000-00-00';
  const campaign = url.searchParams.get('campaign');
  let sql = 'SELECT day, source, medium, campaign, device, event, SUM(n) AS n FROM hits WHERE day >= ?';
  const args = [from];
  if (campaign) { sql += ' AND campaign = ?'; args.push(campaign.toLowerCase()); }
  sql += ' GROUP BY day, source, medium, campaign, device, event ORDER BY day, source, campaign, device, event';
  const { results } = await env.STATS.prepare(sql).bind(...args).all();
  return Response.json({ generated: new Date().toISOString(), rows: results }, { headers: { 'Cache-Control': 'no-store' } });
}
