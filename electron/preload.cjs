const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("windowControls", {
  minimize: () => ipcRenderer.send("window:minimize"),
  maximize: () => ipcRenderer.send("window:maximize"),
  close: () => ipcRenderer.send("window:close"),
  onStateChange: (cb) => {
    const listener = (_event, state) => cb(state);
    ipcRenderer.on("window:state", listener);
    return () => ipcRenderer.removeListener("window:state", listener);
  },
});

contextBridge.exposeInMainWorld("reportTools", {
  pickFolder: () => ipcRenderer.invoke("dialog:pick-folder"),
});

// Мультиакаунт OLX (App.jsx connectOlx) — відкриває логін у ОКРЕМОМУ, щойно створеному
// Electron-вікні з власною (не спільною з головним вікном) сесією, щоб кожне підключення
// показувало ЧИСТУ форму логіну OLX, а не мовчки повторно авторизовувало вже залогінений
// в застосунку акаунт. onOlxDone спрацьовує, коли те тимчасове вікно закрилось після
// завершення OAuth (main.cjs) — App.jsx оновлює список інтеграцій.
contextBridge.exposeInMainWorld("oauthTools", {
  connectOlx: (url) => ipcRenderer.send("oauth:connect-olx", url),
  onOlxDone: (cb) => {
    const listener = () => cb();
    ipcRenderer.on("oauth:olx-done", listener);
    return () => ipcRenderer.removeListener("oauth:olx-done", listener);
  },
});
