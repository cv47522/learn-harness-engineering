import assert from 'node:assert/strict';
import * as path from 'path';
import { describe, it, vi } from 'vitest';
import {
  buildMainWindowOptions,
  collectStartupErrors,
} from './window-launch';

describe('main window launch helpers', () => {
  it('builds a 1200x800 BrowserWindow with secure preload settings', () => {
    const options = buildMainWindowOptions('/tmp/preload.js');

    assert.deepEqual(options, {
      width: 1200,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      webPreferences: {
        preload: '/tmp/preload.js',
        contextIsolation: true,
        nodeIntegration: false,
      },
      title: 'Knowledge Base',
    });
  });

  it('collects folder scan errors without throwing', async () => {
    const scanFolder = vi.fn().mockReturnValue({
      imported: 0,
      skipped: 0,
      errors: ['Folder not found: /missing'],
    });

    const startupErrors = await collectStartupErrors({
      sampleDocumentsPath: path.join(process.cwd(), 'data', 'sample-documents'),
      scanFolder,
      startIndexing: async () => {
        throw new Error('index exploded');
      },
    });

    assert.deepEqual(scanFolder.mock.calls, [[path.join(process.cwd(), 'data', 'sample-documents')]]);
    assert.deepEqual(startupErrors, [
      'Folder not found: /missing',
      'Indexing failed: index exploded',
    ]);
  });

  it('returns no startup errors when scan and indexing succeed', async () => {
    const startupErrors = await collectStartupErrors({
      sampleDocumentsPath: '/tmp/sample-documents',
      scanFolder: () => ({
        imported: 2,
        skipped: 0,
        errors: [],
      }),
      startIndexing: async () => undefined,
    });

    assert.deepEqual(startupErrors, []);
  });

  it('captures a thrown scanFolder error', async () => {
    const startupErrors = await collectStartupErrors({
      sampleDocumentsPath: '/tmp/sample-documents',
      scanFolder: () => {
        throw new Error('scan exploded');
      },
      startIndexing: async () => undefined,
    });

    assert.deepEqual(startupErrors, ['Scan failed: scan exploded']);
  });

  it('awaits indexing after the scan step', async () => {
    const calls: string[] = [];

    const startupErrors = await collectStartupErrors({
      sampleDocumentsPath: '/tmp/sample-documents',
      scanFolder: folderPath => {
        calls.push(`scan:${folderPath}`);
        return {
          imported: 0,
          skipped: 0,
          errors: [],
        };
      },
      startIndexing: async () => {
        calls.push('index:start');
        await Promise.resolve();
        calls.push('index:end');
      },
    });

    assert.deepEqual(startupErrors, []);
    assert.deepEqual(calls, [
      'scan:/tmp/sample-documents',
      'index:start',
      'index:end',
    ]);
  });
});
