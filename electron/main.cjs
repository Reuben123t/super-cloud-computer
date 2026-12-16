const { app, BrowserWindow, ipcMain, safeStorage, dialog, shell, Menu } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
let win;
let state = { connections: {}, files: [] };
const ids = ['telegram', 'github', 'colab', 'supabase', 'vercel', 'notion'];
const dataPath = () => path.join(app.getPath('userData'), 'vault.json');
async function load() {
  try {
    const raw = await fs.readFile(dataPath());
    if (!safeStorage.isEncryptionAvailable() || (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text')) throw new Error('OS credential storage is unavailable.');
    state = JSON.parse(safeStorage.decryptString(raw));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
}
async function save() {
  if (!safeStorage.isEncryptionAvailable() || (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text'))
    throw new Error('Unlock an OS keyring before saving credentials.');
  await fs.mkdir(app.getPath('userData'), { recursive: true });
  const temp = dataPath() + '.tmp';
  await fs.writeFile(temp, safeStorage.encryptString(JSON.stringify(state)), { mode: 0o600 });
  await fs.rename(temp, dataPath());
}
function publicState() {
  const chat = state.connections.telegram?.values.chat;
  return { connections: Object.fromEntries(Object.entries(state.connections).map(([id, c]) => [id, { label: c.label, connectedAt: c.connectedAt }])), files: chat ? state.files.filter(f => f.chat === chat) : [] };
}
async function request(url, options = {}) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(30000), redirect: 'error' });
  if (!res.ok) throw new Error('Provider request failed (HTTP ' + res.status + '). Check credentials and permissions.');
  return res.json();
}
const ghHeaders = token => ({ Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'SuperCloudComputer' });
function googleHeaders(values) {
  if (values.project && !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(values.project)) throw new Error('Enter a valid Google Cloud project ID.');
  return { Authorization: 'Bearer ' + values.token, ...(values.project ? { 'X-Goog-User-Project': values.project } : {}) };
}
function requireConnection(id) {
  if (!state.connections[id]) throw new Error('Connect ' + id + ' first.');
  return state.connections[id].values;
}
async function telegram(values, method, body) {
  const res = await request('https://api.telegram.org/bot' + values.token + '/' + method, body ? { method: 'POST', body } : {});
  if (!res.ok) throw new Error('Telegram rejected the request.');
  return res.result;
}
async function verify(id, v) {
  if (id === 'telegram') {
    if (!/^\d+:[A-Za-z0-9_-]+$/.test(v.token) || !/^-?\d+$|^@[A-Za-z0-9_]+$/.test(v.chat)) throw new Error('Enter a valid bot token and chat ID.');
    const bot = await telegram(v, 'getMe');
    const chat = await telegram(v, 'getChat?' + new URLSearchParams({ chat_id: v.chat }));
    return chat.title || bot.username;
  }
  if (!v.token) throw new Error('An access token is required.');
  if (id === 'github') return (await request('https://api.github.com/user', { headers: ghHeaders(v.token) })).login;
  if (id === 'colab') {
    await request('https://colaboratory.googleapis.com/v1beta/runtimespecs', { headers: googleHeaders(v) });
    return 'Google account';
  }
  if (id === 'supabase') {
    if (v.token.startsWith('sb_secret_')) throw new Error('Use a publishable key, never a secret key.');
    try {
      if (JSON.parse(Buffer.from(v.token.split('.')[1], 'base64url').toString()).role === 'service_role') throw new Error('Use an anon key, never a service role key.');
    } catch (e) { if (e.message.includes('service role')) throw e; }
    if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(v.url || '')) throw new Error('Use a hosted https://PROJECT.supabase.co URL.');
    await request(v.url.replace(/\/$/, '') + '/auth/v1/settings', { headers: { apikey: v.token } });
    return new URL(v.url).hostname;
  }
  if (id === 'vercel') return (await request('https://api.vercel.com/v2/user', { headers: { Authorization: 'Bearer ' + v.token } })).user?.username || 'Vercel account';
  if (id === 'notion') return (await request('https://api.notion.com/v1/users/me', { headers: { Authorization: 'Bearer ' + v.token, 'Notion-Version': '2022-06-28' } })).name || 'Notion integration';
}
function handler(name, fn) {
  ipcMain.handle('cloud:' + name, async (event, data) => {
    if (event.sender !== win?.webContents || event.senderFrame !== win.webContents.mainFrame) throw new Error('Invalid sender.');
    try { return await fn(data); } catch (e) {
      // Network errors can contain URLs with Telegram tokens.
      throw new Error(e.name === 'TypeError' || e.name === 'TimeoutError' ? 'Network request failed. Check your connection.' : e.message.replace(/bot\d+:[A-Za-z0-9_-]+/g, 'bot[redacted]'));
    }
  });
}
handler('state', () => publicState());
handler('connect', async ({ id, values }) => {
  if (!ids.includes(id) || !values || typeof values.token !== 'string') throw new Error('Invalid connection.');
  const label = await verify(id, values);
  const old = state.connections[id];
  state.connections[id] = { values, label, connectedAt: new Date().toISOString() };
  try { await save(); } catch (e) { if (old) state.connections[id] = old; else delete state.connections[id]; throw e; }
  return publicState();
});
handler('disconnect', async id => {
  if (!ids.includes(id)) throw new Error('Invalid connection.');
  const old = state.connections[id]; delete state.connections[id];
  try { await save(); } catch (e) { if (old) state.connections[id] = old; throw e; }
  return publicState();
});
handler('files', () => state.files);
handler('upload', async () => {
  const values = requireConnection('telegram');
  const choice = await dialog.showOpenDialog(win, { properties: ['openFile'] });
  if (choice.canceled) return publicState();
  const file = choice.filePaths[0], stat = await fs.stat(file);
  if (stat.size > 20 * 1024 * 1024) throw new Error('Files must be 20 MB or smaller for Telegram bot downloads.');
  const form = new FormData();
  form.set('chat_id', values.chat);
  form.set('document', new Blob([await fs.readFile(file)]), path.basename(file));
  const msg = await telegram(values, 'sendDocument', form);
  state.files.unshift({ id: crypto.randomUUID(), name: path.basename(file), size: stat.size, fileId: msg.document.file_id, chat: values.chat, addedAt: new Date().toISOString() });
  await save(); return publicState();
});
handler('download', async id => {
  const values = requireConnection('telegram'), file = state.files.find(f => f.id === id);
  if (!file || file.chat !== values.chat) throw new Error('File belongs to a different Telegram chat.');
  const choice = await dialog.showSaveDialog(win, { defaultPath: file.name });
  if (choice.canceled) return false;
  const info = await telegram(values, 'getFile?' + new URLSearchParams({ file_id: file.fileId }));
  const res = await fetch('https://api.telegram.org/file/bot' + values.token + '/' + info.file_path, { signal: AbortSignal.timeout(60000), redirect: 'error' });
  if (!res.ok) throw new Error('Download failed.');
  await fs.writeFile(choice.filePath, Buffer.from(await res.arrayBuffer())); return true;
});
handler('spaces', async () => {
  const { token } = requireConnection('github');
  return (await request('https://api.github.com/user/codespaces?per_page=100', { headers: ghHeaders(token) })).codespaces;
});
handler('spaceAction', async ({ name, action }) => {
  const { token } = requireConnection('github');
  if (!/^[a-zA-Z0-9-]+$/.test(name) || !['start', 'stop'].includes(action)) throw new Error('Invalid action.');
  const res = await fetch('https://api.github.com/user/codespaces/' + name + '/' + action, { method: 'POST', headers: ghHeaders(token), signal: AbortSignal.timeout(30000), redirect: 'error' });
  if (!res.ok) throw new Error('GitHub request failed (HTTP ' + res.status + ').');
  return true;
});
handler('runtimes', async () => {
  const values = requireConnection('colab');
  return (await request('https://colaboratory.googleapis.com/v1beta/runtimespecs', { headers: googleHeaders(values) })).runtimeSpecs || [];
});
function colabRequest(pathname, options = {}) {
  const values = requireConnection('colab');
  return request('https://colaboratory.googleapis.com/' + pathname, {
    ...options, headers: { ...googleHeaders(values), ...(options.body ? { 'Content-Type': 'application/json' } : {}) }
  });
}
function runtimeName(name) {
  if (typeof name !== 'string' || !/^runtimes\/[a-z0-9-]+$/.test(name)) throw new Error('Invalid runtime name.');
  return name;
}
handler('runtimeList', async () => {
  const result = await colabRequest('v1beta/runtimes');
  return (result.runtimes || []).map(({ name, runtimeSpec }) => ({ name, runtimeSpec }));
});
handler('createRuntime', async key => {
  const specs = await colabRequest('v1beta/runtimespecs');
  const match = (specs.runtimeSpecs || []).find(s => s.eligible && s.key?.variant === 'VARIANT_GPU' &&
    s.key.accelerator === key?.accelerator && s.key.shape === key?.shape);
  if (!match) throw new Error('This GPU option is not eligible.');
  const op = await colabRequest('v1beta/runtimes?requestId=' + crypto.randomUUID(), {
    method: 'POST', body: JSON.stringify({ runtimeSpec: match.key })
  });
  return { name: op.name, done: op.done, error: op.error };
});
handler('runtimeOperation', async name => {
  if (typeof name !== 'string' || !/^operations\/[a-zA-Z0-9_\/-]+$/.test(name) || name.includes('..')) throw new Error('Invalid operation.');
  const op = await colabRequest('v1/' + name);
  return { name: op.name, done: op.done, error: op.error };
});
handler('openRuntime', async name => {
  const runtime = await colabRequest('v1beta/' + runtimeName(name));
  const info = runtime.connectionInfo;
  if (!info?.url || !info?.token) throw new Error('Runtime connection is not ready.');
  const url = new URL(info.url);
  if (url.protocol !== 'https:') throw new Error('Invalid runtime URL.');
  const partition = 'runtime-' + crypto.randomUUID();
  const runtimeWindow = new BrowserWindow({ width: 1100, height: 800, webPreferences: { partition, sandbox: true, contextIsolation: true, nodeIntegration: false } });
  runtimeWindow.webContents.session.webRequest.onBeforeSendHeaders((details, callback) => {
    const headers = { ...details.requestHeaders };
    if (new URL(details.url).origin === url.origin) headers['X-Colab-Runtime-Proxy-Token'] = info.token;
    callback({ requestHeaders: headers });
  });
  runtimeWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  runtimeWindow.webContents.on('will-navigate', (event, target) => { if (new URL(target).origin !== url.origin) event.preventDefault(); });
  await runtimeWindow.loadURL(url.href);
  return true;
});
handler('deleteRuntime', async name => colabRequest('v1beta/' + runtimeName(name), { method: 'DELETE' }));
handler('open', async url => {
  const parsed = new URL(url);
  const allowed = ['github.com', 'github.dev', 'github.io', 'app.github.dev', 'colab.research.google.com', 'cloud.google.com', 'developers.google.com', 'supabase.com', 'vercel.com', 'notion.so', 'lovable.dev', 'my.telegram.org', 't.me'];
  if (parsed.protocol !== 'https:' || !allowed.some(h => parsed.hostname === h || parsed.hostname.endsWith('.' + h))) throw new Error('URL is not allowed.');
  await shell.openExternal(parsed.href);
});
function createWindow() {
  if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
  win = new BrowserWindow({ width: 1320, height: 880, minWidth: 900, minHeight: 650, icon: path.join(__dirname, '../build/icon.png'), backgroundColor: '#f5f7fb', webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  if (process.argv.includes('--dev')) win.loadURL('http://127.0.0.1:5173');
  else win.loadFile(path.join(__dirname, '../dist/index.html'));
}
app.whenReady().then(async () => {
  try { await load(); } catch { dialog.showErrorBox('Vault unavailable', 'The credential vault could not be opened. Check your OS keyring.'); app.quit(); return; }
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
