import { app, BrowserWindow, ipcMain } from "electron";
import * as path from "path";
import { registerIpcHandlers } from "./ipc-handlers";
import { buildMainWindowOptions, collectStartupErrors } from "./window-launch";
import { DocumentService } from "../services/document-service";
import { QaService } from "../services/qa-service";
import { IndexingService } from "../services/indexing-service";
import { PersistenceService } from "../services/persistence-service";

let mainWindow: BrowserWindow | null = null;

const isWsl =
	process.platform === "linux" &&
	Boolean(process.env.WSL_DISTRO_NAME || process.env.WSL_INTEROP);

if (isWsl) {
	app.disableHardwareAcceleration();
	app.commandLine.appendSwitch("disable-gpu");
	app.commandLine.appendSwitch("disable-software-rasterizer");
}

function createWindow() {
	const preloadPath = path.join(__dirname, "..", "preload", "preload.js");
	mainWindow = new BrowserWindow(buildMainWindowOptions(preloadPath));

	// In development, load from Vite dev server or built renderer
	const isDev = !app.isPackaged;
	if (isDev) {
		mainWindow.loadFile(path.join(__dirname, "..", "renderer", "index.html"));
	} else {
		mainWindow.loadFile(path.join(__dirname, "..", "renderer", "index.html"));
	}

	mainWindow.on("closed", () => {
		mainWindow = null;
	});
}

async function initializeServices() {
	const dataDir = path.join(app.getPath("userData"), "knowledge-base-data");
	const sampleDocumentsPath = path.join(
		process.cwd(),
		"data",
		"sample-documents",
	);
	const persistence = new PersistenceService(dataDir);
	const documentService = new DocumentService(persistence);
	const indexingService = new IndexingService(persistence);
	const qaService = new QaService(persistence, indexingService);
	const startupErrors = await collectStartupErrors({
		sampleDocumentsPath,
		scanFolder: (folderPath) => documentService.scanFolder(folderPath),
		startIndexing: () => indexingService.startIndexing(),
	});

	registerIpcHandlers(ipcMain, {
		documentService,
		indexingService,
		qaService,
		startupErrors,
	});
}

app.whenReady().then(async () => {
	await initializeServices();
	createWindow();

	app.on("activate", () => {
		if (BrowserWindow.getAllWindows().length === 0) {
			createWindow();
		}
	});
});

app.on("window-all-closed", () => {
	if (process.platform !== "darwin") {
		app.quit();
	}
});
