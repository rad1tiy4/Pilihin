const { app, BrowserWindow, shell, Menu } = require("electron");
const fs = require("fs");
const path = require("path");

const APP_URL = "https://pilihin.raditiaradtia853.workers.dev";
const ALLOWED_HOSTS = new Set([
  "pilihin.raditiaradtia853.workers.dev",
  "lppiungjezhdlenrlket.supabase.co",
]);

function stateFilePath() {
  return path.join(app.getPath("userData"), "window-state.json");
}

function loadWindowState() {
  try {
    const raw = fs.readFileSync(stateFilePath(), "utf8");
    const parsed = JSON.parse(raw);
    if (
      typeof parsed.width === "number" &&
      typeof parsed.height === "number" &&
      parsed.width >= 380 &&
      parsed.height >= 560
    ) {
      return parsed;
    }
  } catch {}
  return { width: 1220, height: 820, maximized: false };
}

function saveWindowState(win) {
  try {
    const maximized = win.isMaximized();
    const bounds = maximized ? win.getNormalBounds() : win.getBounds();
    fs.writeFileSync(
      stateFilePath(),
      JSON.stringify({
        width: bounds.width,
        height: bounds.height,
        x: bounds.x,
        y: bounds.y,
        maximized,
      }),
      "utf8",
    );
  } catch {}
}

function isAllowedInApp(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "file:") return true;
    if (parsed.protocol !== "https:") return false;
    return ALLOWED_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

let mainWindow = null;

function createWindow() {
  const state = loadWindowState();

  mainWindow = new BrowserWindow({
    title: "TimeCraft — Jadwal harian",
    width: state.width,
    height: state.height,
    x: typeof state.x === "number" ? state.x : undefined,
    y: typeof state.y === "number" ? state.y : undefined,
    minWidth: 380,
    minHeight: 580,
    backgroundColor: "#14333d",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "assets", "icon.ico"),
    webPreferences: {
      partition: "persist:timecraft",
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  if (state.maximized) {
    mainWindow.maximize();
  }

  Menu.setApplicationMenu(null);

  // Strip Electron token from UA for clean web compatibility
  const cleanUa = mainWindow.webContents.userAgent.replace(/\sElectron\/\S+/g, "");
  mainWindow.webContents.setUserAgent(cleanUa);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedInApp(url)) {
      return { action: "allow" };
    }
    void shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!isAllowedInApp(url)) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  mainWindow.webContents.on("did-fail-load", (_event, errorCode, _desc, _url, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return; // -3 = ERR_ABORTED
    void mainWindow.loadFile(path.join(__dirname, "offline.html"));
  });

  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F5" || ((input.control || input.meta) && input.key.toLowerCase() === "r")) {
      event.preventDefault();
      if (input.shift) {
        mainWindow.webContents.reloadIgnoringCache();
      } else {
        const current = mainWindow.webContents.getURL();
        if (current.startsWith("file:")) {
          void mainWindow.loadURL(APP_URL);
        } else {
          mainWindow.webContents.reload();
        }
      }
    }
  });

  mainWindow.on("close", () => {
    if (mainWindow) saveWindowState(mainWindow);
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  void mainWindow.loadURL(APP_URL);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
