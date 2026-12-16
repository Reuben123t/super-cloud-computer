const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../electron/main.cjs'), 'utf8');
function harness(fetchImpl = () => { throw new Error('Unexpected network call'); }) {
  const handlers = new Map();
  const contents = {};
  const electron = {
    app: { whenReady: () => ({ then() {} }), on() {}, getPath: () => 'unused' },
    ipcMain: { handle: (name, fn) => handlers.set(name, fn) },
    safeStorage: {}, dialog: {}, shell: {}, Menu: {}
  };
  const context = vm.createContext({
    require: name => name === 'electron' ? electron : require(name),
    process, Buffer, URL, URLSearchParams, AbortSignal, fetch: fetchImpl, __dirname: path.join(__dirname, '../electron')
  });
  vm.runInContext(source, context);
  context.contents = contents;
  vm.runInContext('win = { webContents: contents };', context);
  const invoke = (name, data) => handlers.get('cloud:' + name)({ sender: contents, senderFrame: contents.mainFrame }, data);
  return { context, invoke, handlers };
}
test('fresh workspace has no connected services or files', async () => {
  const { invoke } = harness();
  const result = await invoke('state');
  assert.equal(Object.keys(result.connections).length, 0);
  assert.equal(result.files.length, 0);
});
test('rejects IPC from other windows', async () => {
  const { handlers } = harness();
  await assert.rejects(handlers.get('cloud:state')({ sender: {}, senderFrame: {} }), /Invalid sender/);
});
test('rejects malformed Telegram credentials before network access', async () => {
  const { invoke } = harness();
  await assert.rejects(invoke('connect', { id: 'telegram', values: { token: 'bad', chat: '123' } }), /valid bot token/);
});
test('rejects untrusted Supabase URLs and privileged keys', async () => {
  const { invoke } = harness();
  await assert.rejects(invoke('connect', { id: 'supabase', values: { token: 'anon', url: 'https://example.com' } }), /hosted/);
  await assert.rejects(invoke('connect', { id: 'supabase', values: { token: 'sb_secret_test', url: 'https://abc.supabase.co' } }), /secret key/);
});
test('prevents arbitrary external URLs and runtime paths', async () => {
  const { invoke } = harness();
  await assert.rejects(invoke('open', 'https://evil.example'), /not allowed/);
  await assert.rejects(invoke('openRuntime', '../anything'), /Invalid runtime name/);
});
test('only eligible GPU specs can be provisioned', async () => {
  const { context, invoke } = harness(async () => ({ ok: true, json: async () => ({ runtimeSpecs: [{ eligible: false, key: { variant: 'VARIANT_GPU', accelerator: 'T4', shape: 'SHAPE_STANDARD' } }] }) }));
  vm.runInContext("state.connections.colab = { values: { token: 'test' } }", context);
  await assert.rejects(invoke('createRuntime', { accelerator: 'T4', shape: 'SHAPE_STANDARD' }), /not eligible/);
});
