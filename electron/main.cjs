const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const http = require("http");

// Бекенд лежить у сусідній папці (Desktop/stanok-backend/backend), не всередині цього
// проєкту — той самий репозиторій, яким користується і сама CRM у продакшн.
const BACKEND_DIR = path.join(__dirname, "..", "..", "stanok-backend", "backend");
const FRONTEND_DIR = path.join(__dirname, "..");
const FRONTEND_URL = "http://localhost:5173";
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

let backendProcess;
let frontendProcess;
let mainWindow;

function spawnDevServer(cwd, label) {
  const child = spawn(npmCmd, ["run", "dev"], { cwd, shell: true });
  child.stdout.on("data", (d) => process.stdout.write(`[${label}] ${d}`));
  child.stderr.on("data", (d) => process.stderr.write(`[${label}] ${d}`));
  child.on("exit", (code) => console.log(`[${label}] exited with code ${code}`));
  return child;
}

// Vite й nodemon стартують не миттєво — чекаємо, поки фронтенд реально відповість на
// запит, перш ніж відкривати вікно, інакше користувач бачить порожній екран/помилку.
function waitForServer(url, timeoutMs = 60000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const req = http.get(url, (res) => {
        res.resume();
        resolve();
      });
      req.on("error", () => {
        if (Date.now() - start > timeoutMs) return reject(new Error("Сервер не відповів вчасно"));
        setTimeout(tryOnce, 500);
      });
    };
    tryOnce();
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    // Мобільний @media (max-width: 768px) у App.jsx ховає сайдбар за гамбургером, якого в
    // Electron-гілці рендеру немає взагалі (там свої titlebar-кнопки) — без нижньої межі
    // вікно, звужене нижче 768px, лишало б сайдбар недосяжним. 900 — з запасом.
    minWidth: 900,
    minHeight: 500,
    title: "Wardrobe CRM",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    autoHideMenuBar: true, // прибирає рядок меню (File/Edit/View...) — це має виглядати як застосунок, не як браузер
    // Прибирає стандартний білий Windows title bar повністю, без нативних кнопок overlay
    // (той малює їх лише справа, керувати позицією не можна) — свої кнопки
    // згорнути/розгорнути/закрити малюємо в .app-titlebar (React) зліва, через
    // preload+IPC нижче. Перетягування вікна лишається через -webkit-app-region: drag.
    titleBarStyle: "hidden",
    webPreferences: { contextIsolation: true, preload: path.join(__dirname, "preload.cjs") },
  });

  const sendState = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send("window:state", {
      isMaximized: mainWindow.isMaximized(),
      isFullScreen: mainWindow.isFullScreen(),
    });
  };

  // Подвійний клік на титулбар (нативний Windows-жест "розгорнути") теж веде у справжній
  // OS fullscreen (ховає таскбар), а не звичайний maximize (той лишає таскбар видимим).
  mainWindow.on("maximize", () => {
    if (!mainWindow.isFullScreen()) mainWindow.setFullScreen(true);
    sendState();
  });
  mainWindow.on("unmaximize", sendState);
  mainWindow.on("enter-full-screen", sendState);
  mainWindow.on("leave-full-screen", sendState);
  // Esc — єдиний і єдиний спосіб вийти з fullscreen поза кнопкою.
  mainWindow.webContents.on("before-input-event", (_event, input) => {
    if (input.type === "keyDown" && input.key === "Escape" && mainWindow.isFullScreen()) {
      mainWindow.setFullScreen(false);
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
    }
  });

  mainWindow.on("closed", () => console.log("[electron] window closed"));
  mainWindow.webContents.on("did-fail-load", (_e, code, desc) => console.error("[electron] did-fail-load:", code, desc));
  mainWindow.webContents.on("render-process-gone", (_e, details) => console.error("[electron] render-process-gone:", details));

  try {
    await waitForServer(FRONTEND_URL);
  } catch (err) {
    console.error("Фронтенд не піднявся:", err.message);
  }

  mainWindow.loadURL(FRONTEND_URL);
}

ipcMain.on("window:minimize", () => mainWindow?.minimize());
// Кнопка "розгорнути" — прямий перемикач fullscreen/звичайне вікно, без проміжних станів
// (раніше йшло через maximize()/unmaximize(), що давало плутанину з isMaximized()).
ipcMain.on("window:maximize", () => {
  if (!mainWindow) return;
  const goingFullScreen = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(goingFullScreen);
  if (!goingFullScreen && mainWindow.isMaximized()) mainWindow.unmaximize();
});
ipcMain.on("window:close", () => mainWindow?.close());

// "Підключити OLX" / "Підключити ще один акаунт" (App.jsx connectOlx) — раніше просто
// навігували mainWindow на olx.ua, а це той самий ПОСТІЙНИЙ (персистентний) Electron-сеанс
// на всю сесію застосунку: якщо власник уже логінився на OLX хоч раз, кожне наступне
// підключення мовчки повторно авторизовувало ТОЙ САМИЙ акаунт (браузер сам не питає, бо
// сесія-кука вже жива) — саме так власник із 30 акаунтами не міг підключити другий, не
// вийшовши вручну з першого. OLX не підтримує prompt=login/force_login у своєму OAuth
// (перевірено в developer.olx.ua — параметра немає), тож єдиний надійний спосіб — відкрити
// логін у ГЕНЕТИЧНО новому вікні з окремою partition (не "persist:...", тому ефемерна,
// живе лише поки відкрите це вікно, і унікальна щоразу через Date.now() — навіть два
// підключення поспіль не діляться кукою). Це і є "повністю нове нульове вікно логіну".
ipcMain.on("oauth:connect-olx", (_event, url) => {
  const authWindow = new BrowserWindow({
    width: 480,
    height: 720,
    parent: mainWindow,
    title: "Підключення OLX",
    autoHideMenuBar: true,
    webPreferences: { partition: `olx-connect-${Date.now()}`, contextIsolation: true },
  });
  authWindow.loadURL(url);

  // /api/integrations/olx/callback — сюди OLX повертає власника ПІСЛЯ логіну й згоди; на
  // момент, коли це вікно сюди дійшло, бекенд уже зберіг акаунт у базі (routes/integrations.js
  // /olx/callback обробляє й пише в БД ДО того, як віддати цю сторінку-підтвердження) — тому
  // просто чекаємо секунду, щоб власник побачив "OLX підключено"/помилку, закриваємо це
  // тимчасове вікно й кажемо головному вікну оновити список інтеграцій.
  authWindow.webContents.on("did-navigate", (_e, navigatedUrl) => {
    if (!navigatedUrl.includes("/api/integrations/olx/callback")) return;
    setTimeout(() => {
      if (!authWindow.isDestroyed()) authWindow.close();
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send("oauth:olx-done");
    }, 1200);
  });
});

// Діалог вибору папки для локального автозвіту (Налаштування → Автозвіт) — сам backend
// потім пише .xlsx туди за розкладом, тут лише обираємо шлях.
ipcMain.handle("dialog:pick-folder", async () => {
  const result = await dialog.showOpenDialog(mainWindow, { properties: ["openDirectory"] });
  if (result.canceled || !result.filePaths[0]) return null;
  return result.filePaths[0];
});

process.on("uncaughtException", (err) => console.error("[electron] uncaughtException:", err));
process.on("unhandledRejection", (err) => console.error("[electron] unhandledRejection:", err));
app.on("render-process-gone", (_e, _wc, details) => console.error("[electron] app render-process-gone:", details));
app.on("child-process-gone", (_e, details) => console.error("[electron] child-process-gone:", details));

app.whenReady().then(async () => {
  console.log("[electron] app ready, spawning dev servers");
  backendProcess = spawnDevServer(BACKEND_DIR, "backend");
  frontendProcess = spawnDevServer(FRONTEND_DIR, "frontend");
  await createWindow();
  console.log("[electron] window created");

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

function killChildren() {
  // На Windows звичайний .kill() не вбиває дочірні процеси npm.cmd/node — вбиваємо все
  // дерево процесів через taskkill, інакше nodemon/vite лишаються висіти у фоні.
  const killTree = (child) => {
    if (!child?.pid) return;
    if (process.platform === "win32") {
      spawn("taskkill", ["/pid", child.pid, "/f", "/t"]);
    } else {
      child.kill();
    }
  };
  killTree(backendProcess);
  killTree(frontendProcess);
}

app.on("window-all-closed", () => {
  killChildren();
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", killChildren);
