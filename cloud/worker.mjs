// Sites populates the authenticated identity at the edge. Never accept a user ID
// from the URL or payload as the owner of a save.
function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' }
  });
}

async function account(request, db) {
  const player = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email');
  if (!player || !email) return json({ signedIn: false }, request.method === 'GET' ? 200 : 401);

  if (request.method === 'GET') {
    const row = await db.prepare(
      'SELECT revision, progress, updated_at FROM player_progress WHERE player_id = ?'
    ).bind(player).first();
    return json({
      signedIn: true, player, email,
      revision: row?.revision ?? 0,
      progress: row ? JSON.parse(row.progress) : null,
      updatedAt: row?.updated_at ?? null
    });
  }

  if (request.method !== 'PUT') return json({ error: 'method' }, 405);
  const origin = request.headers.get('origin');
  if ((origin && origin !== new URL(request.url).origin) ||
      request.headers.get('x-village-player') !== player) return json({ error: 'session' }, 403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'format' }, 415);
  if (Number(request.headers.get('content-length')) > 65536) return json({ error: 'size' }, 413);
  const raw = await request.text();
  if (raw.length > 65536) return json({ error: 'size' }, 413);
  let payload;
  try { payload = JSON.parse(raw); } catch { return json({ error: 'format' }, 400); }
  const { revision, progress } = payload || {};
  if (!Number.isSafeInteger(revision) || revision < 0 || !progress ||
      !Array.isArray(progress.known) || !Array.isArray(progress.chapters)) {
    return json({ error: 'progress' }, 400);
  }

  const now = Date.now();
  const data = JSON.stringify(progress);
  // A stale browser tab must fetch and merge before it can replace a newer save.
  const result = revision === 0
    ? await db.prepare('INSERT OR IGNORE INTO player_progress (player_id, revision, progress, updated_at) VALUES (?, 1, ?, ?)')
        .bind(player, data, now).run()
    : await db.prepare('UPDATE player_progress SET progress = ?, updated_at = ?, revision = revision + 1 WHERE player_id = ? AND revision = ?')
        .bind(data, now, player, revision).run();
  if (result.meta.changes !== 1) return json({ error: 'conflict' }, 409);
  return json({ revision: revision + 1, updatedAt: now });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/progress') {
      try { return await account(request, env.DB); }
      catch { return json({ error: 'storage' }, 503); }
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response(null, { status: 405 });
    let path;
    try { path = decodeURIComponent(url.pathname).normalize('NFC'); }
    catch { return new Response(null, { status: 400 }); }
    const key = path === '/' ? '/index.html' : path;
    if (!Object.hasOwn(gameAssets, key)) return new Response('Not found', { status: 404 });
    const [type, encoded] = gameAssets[key];
    const headers = {
      'Content-Type': type,
      'Cache-Control': type === 'audio/mp4' ? 'public, max-age=86400' : 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    };
    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const range = request.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/);
    if (type === 'audio/mp4') headers['Accept-Ranges'] = 'bytes';
    if (range && type === 'audio/mp4') {
      const start = Number(range[1]);
      const end = range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
      if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + bytes.length } });
      headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + bytes.length;
      headers['Content-Length'] = end - start + 1;
      return new Response(request.method === 'HEAD' ? null : bytes.slice(start,end+1), {status:206,headers});
    }
    headers['Content-Length'] = bytes.length;
    return new Response(request.method === 'HEAD' ? null : bytes, { headers });
  }
};
