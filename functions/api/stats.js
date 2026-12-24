// GET /api/stats – totals per day, campaign, device and event. Only counts, nothing personal.
// Needs the private key as ?key= or X-Stats-Key header. Optional filters: ?from=2026-12-24&campaign=payday_boost
import { ensureTable } from './e.js';

const KEY_SHA256 = '81ffbcef19470b8564c4e6ff7c3e1ed83b03ef9ac83769385cb8fa6fbb0d72cb';

export async function onRequestGet({ request, env }) {
  if (!env.STATS) return Response.json({ error: 'STATS database is not bound' }, { status: 503 });
  // Private: needs the key (?key= or X-Stats-Key header). Only its SHA-256 is stored here.
  const given = request.headers.get('X-Stats-Key') || new URL(request.url).searchParams.get('key') || '';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(given));
  const hex = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  if (hex !== KEY_SHA256) return Response.json({ error: 'key' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  await ensureTable(env.STATS);
  const url = new URL(request.url);
  const from = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('from') || '') ? url.searchParams.get('from') : '0000-00-00';
  const campaign = url.searchParams.get('campaign');
  let sql = 'SELECT day, source, medium, campaign, device, event, SUM(n) AS n FROM hits WHERE day >= ?';
  const args = [from];
  if (campaign) { sql += ' AND campaign = ?'; args.push(campaign.toLowerCase()); }
  sql += ' GROUP BY day, source, medium, campaign, device, event ORDER BY day, source, campaign, device, event';
  const { results } = await env.STATS.prepare(sql).bind(...args).all();
  const refs = (await env.STATS.prepare('SELECT day, ref, device, SUM(n) AS n FROM refs WHERE day >= ? GROUP BY day, ref, device ORDER BY day, ref').bind(from).all()).results;
  return Response.json({ generated: new Date().toISOString(), rows: results, refs }, { headers: { 'Cache-Control': 'no-store' } });
}
