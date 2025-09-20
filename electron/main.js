import { app, BrowserWindow, ipcMain, shell } from "electron";
import pkg from "electron-updater";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
const { autoUpdater } = pkg;
createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
process.env.APP_ROOT = path.join(__dirname, "..");
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;
const MAIN_DIST = path.join(process.env.APP_ROOT, "electron");
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    icon: path.join(process.env.APP_ROOT, "build", "icon.ico"),
    autoHideMenuBar: true,
    show: false,
    // Ne pas afficher immédiatement pour éviter le flash
    backgroundColor: "#ffffff",
    // Couleur de fond par défaut
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      // Sécurité
      allowRunningInsecureContent: false,
      // Sécurité
      experimentalFeatures: false,
      // Sécurité
      nodeIntegrationInWorker: false,
      // Sécurité
      nodeIntegrationInSubFrames: false,
      // Sécurité
      safeDialogs: true,
      // Sécurité
      sandbox: false,
      // Peut être activé pour plus de sécurité si besoin
      webSecurity: true,
      // Sécurité
      spellcheck: false,
      // Performance - désactiver si pas nécessaire
      backgroundThrottling: false
      // Performance - garder les animations fluides
    }
  });
  win.webContents.on("did-finish-load", () => {
    win == null ? void 0 : win.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
    win == null ? void 0 : win.show();
    if (win && !win.isDestroyed()) {
      win.focus();
    }
  });
  win.webContents.on("did-fail-load", (event, errorCode, errorDescription) => {
    console.error("Failed to load:", errorCode, errorDescription);
  });
  win.webContents.session.setSpellCheckerEnabled(false);
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
    if (process.env.NODE_ENV === "development") {
      win.webContents.openDevTools();
    }
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https:"))
      shell.openExternal(url);
    return { action: "deny" };
  });
  win.on("minimize", () => {
  });
  win.on("closed", () => {
    win = null;
  });
  win.webContents.on("dom-ready", () => {
    win == null ? void 0 : win.webContents.setZoomFactor(1);
    win == null ? void 0 : win.webContents.setVisualZoomLevelLimits(1, 1);
  });
}
function setupAutoUpdater() {
  console.log("Setting up auto-updater for production...");
  autoUpdater.logger = console;
  autoUpdater.autoDownload = true;
  autoUpdater.allowDowngrade = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.on("checking-for-update", () => {
    console.log("Checking for update...");
    win == null ? void 0 : win.webContents.send("updater-message", "🔍 Recherche de nouvelles versions en cours...");
  });
  autoUpdater.on("update-available", (info) => {
    console.log("Update available:", info);
    const version = info.version ? ` (v${info.version})` : "";
    win == null ? void 0 : win.webContents.send("updater-message", `📥 Nouvelle version disponible${version} - Téléchargement automatique démarré...`);
  });
  autoUpdater.on("update-not-available", (info) => {
    console.log("Update not available:", info);
    const currentVersion = info.version ? ` (v${info.version})` : "";
    win == null ? void 0 : win.webContents.send("updater-message", `✅ Vous avez déjà la dernière version${currentVersion}`);
  });
  autoUpdater.on("error", (err) => {
    console.log("Error in auto-updater:", err);
    let errorMessage = "❌ Erreur lors de la vérification des mises à jour";
    if (err.message.includes("net::ERR_INTERNET_DISCONNECTED")) {
      errorMessage = "🌐 Pas de connexion internet - Impossible de vérifier les mises à jour";
    } else if (err.message.includes("net::ERR_NAME_NOT_RESOLVED")) {
      errorMessage = "🌐 Problème de réseau - Serveur de mise à jour non accessible";
    } else if (err.message.includes("ENOTFOUND")) {
      errorMessage = "🔍 Serveur de mise à jour introuvable - Vérifiez votre connexion";
    } else if (err.message.includes("timeout")) {
      errorMessage = "⏱️ Délai d'attente dépassé - Tentative de reconnexion automatique";
    } else if (err.message.includes("404")) {
      errorMessage = "📂 Fichier de mise à jour non trouvé sur le serveur";
    } else {
      errorMessage = `❌ Erreur de mise à jour: ${err.message}`;
    }
    win == null ? void 0 : win.webContents.send("updater-error", errorMessage);
  });
  autoUpdater.on("download-progress", (progressObj) => {
    const speedKB = Math.round(progressObj.bytesPerSecond / 1024);
    const transferredMB = Math.round(progressObj.transferred / 1024 / 1024);
    const totalMB = Math.round(progressObj.total / 1024 / 1024);
    const percent = Math.round(progressObj.percent);
    const log_message = `📥 Téléchargement: ${percent}% (${transferredMB}/${totalMB} MB) - ${speedKB} KB/s`;
    console.log(log_message);
    win == null ? void 0 : win.webContents.send("updater-progress", {
      percent,
      transferred: transferredMB,
      total: totalMB,
      speed: speedKB,
      message: `📥 Téléchargement en cours: ${percent}%`
    });
  });
  autoUpdater.on("update-downloaded", (info) => {
    console.log("Update downloaded:", info);
    const version = info.version ? ` v${info.version}` : "";
    win == null ? void 0 : win.webContents.send("updater-message", `🎉 Mise à jour${version} téléchargée avec succès ! L'application va redémarrer dans 5 secondes pour finaliser l'installation...`);
    let countdown = 5;
    const countdownInterval = setInterval(() => {
      countdown--;
      if (countdown > 0) {
        win == null ? void 0 : win.webContents.send("updater-message", `🎉 Mise à jour${version} prête ! Redémarrage dans ${countdown} seconde${countdown > 1 ? "s" : ""}...`);
      } else {
        clearInterval(countdownInterval);
        autoUpdater.quitAndInstall();
      }
    }, 1e3);
  });
  const checkForUpdatesWithRetry = async (retryCount = 3) => {
    for (let i = 0; i < retryCount; i++) {
      try {
        console.log(`🔄 Tentative ${i + 1}/${retryCount} de vérification des mises à jour`);
        if (i > 0) {
          win == null ? void 0 : win.webContents.send("updater-message", `🔄 Nouvelle tentative de vérification (${i + 1}/${retryCount})...`);
        }
        await autoUpdater.checkForUpdates();
        break;
      } catch (err) {
        console.log(`❌ Échec tentative ${i + 1}:`, err.message);
        if (i === retryCount - 1) {
          let errorMessage = "❌ Impossible de vérifier les mises à jour après plusieurs tentatives";
          if (err.message.includes("net::ERR_INTERNET_DISCONNECTED")) {
            errorMessage = "🌐 Vérifiez votre connexion internet et réessayez plus tard";
          } else if (err.message.includes("timeout")) {
            errorMessage = "⏱️ Délai d'attente dépassé - Le serveur semble surchargé";
          } else {
            errorMessage = `❌ Erreur persistante: ${err.message}`;
          }
          win == null ? void 0 : win.webContents.send("updater-error", errorMessage);
        } else {
          const waitTime = (i + 1) * 2e3;
          win == null ? void 0 : win.webContents.send("updater-message", `⏳ Nouvelle tentative dans ${waitTime / 1e3} secondes...`);
          await new Promise((resolve) => setTimeout(resolve, waitTime));
        }
      }
    }
  };
  setTimeout(() => {
    console.log("🚀 Starting automatic update check...");
    checkForUpdatesWithRetry();
  }, 2e3);
  setInterval(() => {
    if (win && !win.isDestroyed()) {
      checkForUpdatesWithRetry(1);
    }
  }, 60 * 60 * 1e3);
}
app.whenReady().then(() => {
  createWindow();
  setupAutoUpdater();
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
ipcMain.handle("print-receipt", async (event, htmlContent) => {
  try {
    const printWindow = new BrowserWindow({
      width: 800,
      // Largeur standard
      height: 600,
      // Hauteur standard
      show: false,
      // Masquer la fenêtre pendant le chargement
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    });
    await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
    await new Promise((resolve) => {
      printWindow.webContents.once("did-finish-load", () => {
        setTimeout(resolve, 500);
      });
    });
    const printOptions = {
      silent: false,
      // Ouvrir le dialogue d'impression Windows
      printBackground: true,
      // Inclure les arrière-plans
      color: true,
      // Permettre l'impression couleur
      margins: {
        marginType: "default"
        // Marges par défaut
      },
      landscape: false,
      // Portrait par défaut
      copies: 1,
      // Une seule copie par défaut
      headerFooter: false,
      // Pas d'en-tête/pied de page automatique
      shouldPrintBackgrounds: true,
      shouldPrintSelectionOnly: false
    };
    console.log("Ouverture du dialogue d'impression Windows...");
    const result = await printWindow.webContents.print(printOptions);
    console.log("Impression:", result ? "Réussie" : "Annulée par l'utilisateur");
    setTimeout(() => {
      if (!printWindow.isDestroyed()) {
        printWindow.close();
      }
    }, 1e3);
    return {
      success: true,
      printed: result,
      message: result ? "Document imprimé avec succès" : "Impression annulée par l'utilisateur"
    };
  } catch (error) {
    console.error("Erreur lors de l'impression:", error);
    return {
      success: false,
      error: error.message,
      message: "Erreur d'impression - Vérifiez que votre imprimante est connectée"
    };
  }
});
ipcMain.handle("open-dev-tools", () => {
  if (win) {
    win.webContents.openDevTools();
  }
});
ipcMain.handle("window-minimize", () => {
  if (win) {
    win.minimize();
  }
});
ipcMain.handle("window-maximize", () => {
  if (win) {
    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }
  }
});
ipcMain.handle("window-close", () => {
  if (win) {
    win.close();
  }
});
ipcMain.handle("check-for-updates", async () => {
  try {
    if (process.env.NODE_ENV === "production" && !process.env.VITE_DEV_SERVER_URL) {
      console.log("Manual update check requested");
      const result = await autoUpdater.checkForUpdates();
      return { success: true, result };
    } else {
      return { success: false, error: "Auto-updater is disabled in development mode" };
    }
  } catch (error) {
    console.error("Error checking for updates:", error);
    return { success: false, error: error.message };
  }
});
ipcMain.handle("quit-and-install", () => {
  try {
    console.log("Quit and install requested");
    autoUpdater.quitAndInstall();
    return { success: true };
  } catch (error) {
    console.error("Error during quit and install:", error);
    return { success: false, error: error.message };
  }
});
ipcMain.handle("get-app-version", () => {
  return app.getVersion();
});
ipcMain.handle("restart-app", () => {
  app.relaunch();
  app.exit();
});
export {
  MAIN_DIST,
  RENDERER_DIST,
  VITE_DEV_SERVER_URL
};
//# sourceMappingURL=main.js.map
