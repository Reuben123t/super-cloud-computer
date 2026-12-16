const { contextBridge, ipcRenderer } = require('electron');
const invoke = (name, data) => ipcRenderer.invoke('cloud:' + name, data);
contextBridge.exposeInMainWorld('cloud', {
  state: () => invoke('state'),
  connect: (data) => invoke('connect', data),
  disconnect: (id) => invoke('disconnect', id),
  files: () => invoke('files'),
  upload: () => invoke('upload'),
  download: (id) => invoke('download', id),
  spaces: () => invoke('spaces'),
  spaceAction: (data) => invoke('spaceAction', data),
  runtimes: () => invoke('runtimes'),
  runtimeList: () => invoke('runtimeList'),
  createRuntime: (key) => invoke('createRuntime', key),
  runtimeOperation: (name) => invoke('runtimeOperation', name),
  openRuntime: (name) => invoke('openRuntime', name),
  deleteRuntime: (name) => invoke('deleteRuntime', name),
  open: (url) => invoke('open', url)
});
