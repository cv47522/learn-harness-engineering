import { describe, expect, it } from 'vitest';
import {
  buildMainWindowOptions,
  collectStartupErrors,
} from './window-launch';

describe('main window launch helpers', () => {
  it('builds a 1200x800 BrowserWindow with secure preload settings', () => {
    const options = buildMainWindowOptions('/tmp/preload.js');

    expect(options).toMatchObject({
      width: 1200,
      height: 800,
      webPreferences: {
        preload: '/tmp/preload.js',
        contextIsolation: true,
        nodeIntegration: false,
      },
      title: 'Knowledge Base',
    });
  });

  it('collects folder scan errors without throwing', async () => {
    const startupErrors = await collectStartupErrors({
      scanFolder: () => ({
        imported: 0,
        skipped: 0,
        errors: ['Folder not found: /missing'],
      }),
      startIndexing: async () => {
        throw new Error('index exploded');
      },
    });

    expect(startupErrors).toEqual([
      'Folder not found: /missing',
      'Indexing failed: index exploded',
    ]);
  });
});
