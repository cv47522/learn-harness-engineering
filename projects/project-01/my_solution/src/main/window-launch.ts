import type { BrowserWindowConstructorOptions } from 'electron';
import * as path from 'path';

export function buildMainWindowOptions(
  preloadPath: string
): BrowserWindowConstructorOptions {
  return {
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: 'Knowledge Base',
  };
}

export async function collectStartupErrors(services: {
  scanFolder: (folderPath: string) => {
    imported: number;
    skipped: number;
    errors: string[];
  };
  startIndexing: () => Promise<unknown>;
}): Promise<string[]> {
  const startupErrors = [
    ...services.scanFolder(
      path.join(process.cwd(), 'data', 'sample-documents')
    ).errors,
  ];

  try {
    await services.startIndexing();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    startupErrors.push(`Indexing failed: ${message}`);
  }

  return startupErrors;
}
