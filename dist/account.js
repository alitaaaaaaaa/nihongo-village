const onPages = location.origin === 'https://alitaaaaaaaa.github.io';
const pagesHome = 'https://alitaaaaaaaa.github.io/nihongo-village/';
const cloudOrigin = 'https://nihongo-mame-village-1130.fancy-pike-4942.chatgpt.site';
const sessionKey = 'nihongo-village-session';
const verifierKey = 'nihongo-village-verifier';

async function connectPages() {
  const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('');
  const verifier = hex(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  try { sessionStorage.setItem(verifierKey, verifier); }
  catch { notice('请允许此网页使用浏览器存储后再登录'); return; }
  location.assign(cloudOrigin + '/pages/connect?challenge=' + hex(new Uint8Array(challenge)));
}

function sendPages(action, data) {
  return fetch(cloudOrigin + '/pages/' + action, {
    method:'POST', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer',
    signal:AbortSignal.timeout(12000), keepalive:action === 'save',
    body:JSON.stringify(data)
  });
}

async function pagesProfile() {
  const code = new URLSearchParams(location.hash.slice(1)).get('village-code');
  if (code) {
    history.replaceState(null, '', location.pathname);
    const verifier = sessionStorage.getItem(verifierKey);
    sessionStorage.removeItem(verifierKey);
    if (!verifier) throw new Error('登录已超时');
    const exchange = await sendPages('exchange', {code,verifier});
    if (!exchange.ok) throw new Error('登录已超时');
    const {token} = await exchange.json();
    sessionStorage.setItem(sessionKey,token);
  }
  const token = sessionStorage.getItem(sessionKey);
  if (!token) return {signedIn:false};
  const response = await sendPages('load',{token});
  if (response.status === 401) {
    sessionStorage.removeItem(sessionKey);
    return {signedIn:false};
  }
  if (!response.ok) throw new Error('云端存档暂时不可用');
  return response.json();
}

function uploadProgress(progress) {
  const save = {revision:profile.revision,progress};
  if (onPages) {
    return sendPages('save',{token:sessionStorage.getItem(sessionKey),player:profile.player,save});
  }
  return fetch('/api/progress', {
    method:'PUT', cache:'no-store', keepalive:true, signal:AbortSignal.timeout(12000),
    headers:{'Content-Type':'application/json','X-Village-Player':profile.player},
    body:JSON.stringify(save)
  });
}

const guestKey = 'nihongo-village-v1';
const accountButton = document.querySelector('#account');
let profile = null;
let syncStatus = '读取中';
let pending = false;
let syncing = false;
let retryTimer;
let offlineOnly = location.protocol === 'file:';

function newProgress() {
  return {
    done: [], known: [], intro: false, sound: true, skills: {}, reviews: {},
    chapters: [], cursors: {}, practice: {}, rounds: 0, best: 0, kanaSlow: true,
    kanaLearned: [], expanded: true
  };
}

function readCache(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function loadGuest() {
  const saved = readCache(guestKey);
  const guest = { ...newProgress(), ...saved };
  if (saved && !saved.expanded) {
    for (let id = 0; id < areas.length; id++) {
      let offset = 0;
      while (offset < 3 && guest.known.includes(id * 3 + offset)) offset++;
      if (offset) guest.cursors[id + '-0'] = offset;
    }
    guest.expanded = true;
  }
  return guest;
}

function combineProgress(remote, local) {
  const merged = { ...newProgress(), ...remote, ...local };
  const union = (a = [], b = []) => [...new Set([...a, ...b])];
  for (const field of ['known','chapters','done','kanaLearned']) {
    merged[field] = union(remote[field], local[field]);
  }
  merged.intro = remote.intro || local.intro;
  merged.rounds = Math.max(remote.rounds, local.rounds);
  merged.best = Math.max(remote.best, local.best);
  for (const field of ['cursors','reviews','skills','practice']) {
    merged[field] = { ...remote[field] };
    for (const [key, value] of Object.entries(local[field])) {
      const previous = remote[field][key];
      if (field === 'skills') merged.skills[key] = union(previous, value);
      else if (field === 'practice') {
        if (!previous || value.when >= previous.when) merged.practice[key] = value;
      } else merged[field][key] = Math.max(previous || 0, value);
    }
  }
  for (const key of merged.chapters) delete merged.cursors[key];
  return merged;
}

function displayStatus(status) {
  syncStatus = status;
  accountButton.textContent = profile ? '我的账号' : '登录存档';
  if (profile && status !== '已同步') accountButton.textContent = status;
  const label = document.querySelector('#sync-status');
  if (label) label.textContent = status;
}

async function requestProfile() {
  if (onPages) return pagesProfile();
  const response = await fetch('/api/progress', {cache:'no-store',signal:AbortSignal.timeout(8000)});
  if (response.status === 404 || (response.ok && !response.headers.get('content-type')?.includes('application/json'))) {
    offlineOnly = true;
    return { signedIn:false };
  }
  if (!response.ok) throw new Error('读取失败');
  return response.json();
}

function pendingKey() {
  return 'nihongo-village-pending:' + profile.player;
}

function save() {
  if (!profile) {
    try { localStorage.setItem(guestKey, JSON.stringify(state)); }
    catch { notice('当前浏览器只能保留本次游戏进度'); }
    return;
  }
  pending = true;
  try { localStorage.setItem(pendingKey(), JSON.stringify(state)); }
  catch { notice('请等待云端同步完成后再离开'); }
  syncProgress();
}

async function syncProgress() {
  if (!profile || syncing || !pending) return;
  syncing = true;
  clearTimeout(retryTimer);
  displayStatus('同步中');
  try {
    let conflicts = 0;
    while (pending) {
      const snapshot = JSON.stringify(state);
      pending = false;
      const response = await uploadProgress(JSON.parse(snapshot));
      if (response.status === 401 || response.status === 403) {
        pending = true;
        displayStatus('重新登录');
        return;
      }
      if (response.status === 409 && ++conflicts <= 4) {
        const latest = await requestProfile();
        if (latest.player !== profile.player) {
          pending = true;
          displayStatus('重新登录');
          return;
        }
        profile.revision = latest.revision;
        state = combineProgress(latest.progress || newProgress(), state);
        pending = true;
        if (!modal.open) go(page);
        continue;
      }
      if (!response.ok) throw new Error('保存失败');
      const result = await response.json();
      profile.revision = result.revision;
      profile.updatedAt = result.updatedAt;
      try {
        if (localStorage.getItem(pendingKey()) === snapshot) localStorage.removeItem(pendingKey());
      } catch {}
    }
    displayStatus('已同步');
  } catch {
    pending = true;
    displayStatus('待同步');
    retryTimer = setTimeout(syncProgress, 15000);
  } finally {
    syncing = false;
  }
}

function accountPanel() {
  const totals = '<p class="account-stats">委托 ' + state.chapters.length + ' / 24　词卡 ' +
    state.known.length + ' / 192<br>已练假名 ' + state.kanaLearned.length + '　巡游 ' + state.rounds + ' 轮</p>';
  if (!profile) {
    const action = onPages ? '<button id="connect-pages" class="primary">使用 ChatGPT 登录</button>' : offlineOnly
      ? '<a class="primary" target="_top" href="'+pagesHome+'">打开云端游戏</a>'
      : '<a class="primary" target="_top" href="/signin-with-chatgpt?return_to=%2F">使用 ChatGPT 登录</a>';
    show('旅人账号', '<h2 class="dialoghead">游客存档</h2>' + totals +
      '<p class="bodycopy">当前进度保存在这个浏览器。'+(offlineOnly?'在云端游戏登录后，可以跨设备续玩。':'登录后可以把本站游客进度合并到个人账号，换设备也能继续。')+
      '</p><div class="actions">'+action+'<button class="secondary" data-return>继续试玩</button></div>');
    if (onPages) $('#connect-pages').onclick = connectPages;
    return;
  }
  const guest = loadGuest();
  const canImport = guest.known.length || guest.kanaLearned.length || guest.intro || guest.rounds;
  const importBlock = canImport ? `
    <div class="guest-import">
      <b>本机游客存档</b>
      <p class="minor">已收集 ${guest.known.length} 张词卡，完成 ${guest.chapters.length} 份委托。确认是自己的记录后再合并。已完成的进度会保留。</p>
      <button class="secondary" id="merge-guest">合并到当前账号</button>
    </div>` : '';
  show('我的账号', `<h2 class="dialoghead" id="player-name"></h2>
    <p class="minor">云端存档 · <span id="sync-status"></span></p>${totals}
    <p class="bodycopy">每次答对后自动保存。在其他设备用同一账号登录即可继续。</p>
    ${importBlock}
    <div class="actions"><button class="primary" id="sync-now">同步进度</button>
    <a class="secondary" id="logout" target="_top" href="/signout-with-chatgpt?return_to=%2F">退出账号</a></div>
    <p class="minor" id="account-note" role="status"></p>`);
  $('#player-name').textContent = profile.email;
  $('#sync-status').textContent = syncStatus;
  if (canImport) $('#merge-guest').onclick = () => {
    state = combineProgress(guest, state);
    save();
    $('.guest-import').textContent = '已合并到当前账号。';
  };
  $('#sync-now').onclick = () => {
    if (syncStatus === '重新登录') {
      if (onPages) return connectPages();
      location.href = '/signin-with-chatgpt?return_to=%2F';
      return;
    }
    if (syncing) return;
    if (pending) syncProgress();
    else location.reload();
  };
  if (onPages) $('#logout').href = cloudOrigin + '/signout-with-chatgpt?return_to=%2Fpages%2Freturn';
  $('#logout').onclick = async event => {
    if (syncing) {
      event.preventDefault();
      $('#account-note').textContent = '正在同步，完成后请再点退出。';
      return;
    }
    if (onPages) {
      event.preventDefault();
      const destination = event.currentTarget.href;
      const token = sessionStorage.getItem(sessionKey);
      sessionStorage.removeItem(sessionKey);
      try { await sendPages('logout',{token}); }
      finally { location.assign(destination); }
    }
  };
}

async function startGame() {
  accountButton.disabled = true;
  $('#sound').disabled = true;
  document.querySelector('header').inert = true;
  main.innerHTML = '<p class="frame card" role="status">麦麦正在翻找你的冒险手账…</p>';
  try {
    const session = offlineOnly ? null : await requestProfile();
    if (session?.signedIn) {
      profile = session;
      state = { ...newProgress(), ...session.progress };
      const unsent = readCache(pendingKey());
      if (unsent) {
        state = combineProgress(state, unsent);
        save();
      } else displayStatus('已同步');
    } else {
      state = loadGuest();
      displayStatus('本机存档');
    }
  } catch {
    state = loadGuest();
    displayStatus('本机存档');
    notice('云端连接暂时不可用，当前使用游客存档。');
  }
  accountButton.disabled = false;
  $('#sound').disabled = false;
  document.querySelector('header').inert = false;
  go('map');
}

accountButton.onclick = accountPanel;
window.addEventListener('online', syncProgress);
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload();
});
