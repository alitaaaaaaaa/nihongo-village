// Sites populates the authenticated identity at the edge. Never accept a user ID
// from the URL or payload as the owner of a save.
function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'Vary': 'Cookie' }
  });
}

async function account(request, db, player, email) {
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

const pagesOrigin = 'https://alitaaaaaaaa.github.io';
const pagesHome = pagesOrigin + '/nihongo-village/';
const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('');
const randomSecret = () => hex(crypto.getRandomValues(new Uint8Array(32)));
async function digest(value) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
}

function redirectHome(fragment = '') {
  return new Response(null, {status:302, headers:{
    'Location': pagesHome + fragment, 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer'
  }});
}

// Return a single-use code to the one registered Pages address. Only the
// initiating tab holds the matching verifier, which never appears in a URL.
async function beginLink(request, db, url) {
  const challenge = url.searchParams.get('challenge');
  if (!/^[a-f0-9]{64}$/.test(challenge)) return json({error:'challenge'},400);
  const player = request.headers.get('oai-authenticated-user-id');
  if (!player || !request.headers.get('oai-authenticated-user-email')) {
    const login = new URL('/signin-with-chatgpt', url);
    login.searchParams.set('return_to', url.pathname + url.search);
    return Response.redirect(login.toString(),302);
  }
  const code = randomSecret();
  const now = Date.now();
  await db.batch([
    db.prepare('DELETE FROM pages_sessions WHERE expires_at <= ?').bind(now),
    db.prepare('INSERT INTO pages_sessions VALUES (?, ?, ?, ?)').bind(await digest(code),player,challenge,now+120000)
  ]);
  return redirectHome('#village-code=' + code);
}

async function pagesRequest(request, db, path) {
  if (request.method === 'OPTIONS') return new Response(null,{status:204});
  if (request.method !== 'POST') return json({error:'method'},405);
  const body = await request.text();
  if (body.length > 69000) return json({error:'size'},413);
  let data;
  try { data = JSON.parse(body); } catch { return json({error:'format'},400); }
  if (!data || typeof data !== 'object') return json({error:'format'},400);
  if (path === '/pages/exchange') {
    if (![data.code,data.verifier].every(value=>typeof value==='string' && /^[a-f0-9]{64}$/.test(value))) {
      return json({error:'code'},400);
    }
    const row = await db.prepare(
      'DELETE FROM pages_sessions WHERE credential_hash = ? AND challenge = ? AND expires_at > ? RETURNING player_id'
    ).bind(await digest(data.code),await digest(data.verifier),Date.now()).first();
    if (!row) return json({error:'expired'},401);
    const token = randomSecret();
    await db.prepare('INSERT INTO pages_sessions VALUES (?, ?, NULL, ?)')
      .bind(await digest(token),row.player_id,Date.now()+7*86400000).run();
    return json({token});
  }
  if (!/^[a-f0-9]{64}$/.test(data.token)) return json({signedIn:false},401);
  const key = await digest(data.token);
  if (path === '/pages/logout') {
    await db.prepare('DELETE FROM pages_sessions WHERE credential_hash = ? AND challenge IS NULL').bind(key).run();
    return json({signedIn:false});
  }
  const row = await db.prepare(
    'SELECT player_id FROM pages_sessions WHERE credential_hash = ? AND challenge IS NULL AND expires_at > ?'
  ).bind(key,Date.now()).first();
  if (!row) return json({signedIn:false},401);
  const player = row.player_id;
  const save = path === '/pages/save';
  const options = save ? {method:'PUT',body:JSON.stringify(data.save)} : {method:'GET'};
  const internal = new Request(new URL('/api/progress',request.url), {
    ...options, headers:{'Content-Type':'application/json','X-Village-Player':save ? data.player : player}
  });
  return account(internal,db,player,'旅人 · ' + (await digest(player)).slice(0,6));
}

async function pagesBridge(request, db, path) {
  if (request.headers.get('origin') !== pagesOrigin) return json({error:'origin'},403);
  let response;
  try { response = await pagesRequest(request,db,path); }
  catch { response = json({error:'storage'},503); }
  response.headers.set('Access-Control-Allow-Origin',pagesOrigin);
  response.headers.set('Access-Control-Allow-Methods','POST, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers','Content-Type');
  response.headers.set('Cache-Control','private, no-store');
  response.headers.set('Vary','Origin');
  return response;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/pages/connect') return beginLink(request, env.DB, url);
    if (url.pathname === '/pages/return') return redirectHome();
    if (['/pages/exchange','/pages/load','/pages/save','/pages/logout'].includes(url.pathname)) {
      return pagesBridge(request,env.DB,url.pathname);
    }
    if (url.pathname === '/api/progress') {
      try { return await account(request, env.DB, request.headers.get('oai-authenticated-user-id'), request.headers.get('oai-authenticated-user-email')); }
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
