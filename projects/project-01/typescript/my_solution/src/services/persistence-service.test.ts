import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PersistenceService } from './persistence-service';

describe('PersistenceService', () => {
  let rootDir: string;
  let dataDir: string;

  beforeEach(() => {
    rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'persistence-service-'));
    dataDir = path.join(rootDir, ['knowledge', 'base', 'data'].join('-'));
  });

  afterEach(() => {
    fs.rmSync(rootDir, { recursive: true, force: true });
  });

  it('creates the data, documents, and index directories', () => {
    const service = new PersistenceService(dataDir);

    expect(fs.existsSync(service.getDataDir())).toBe(true);
    expect(fs.existsSync(service.getDocumentsDir())).toBe(true);
    expect(fs.existsSync(service.getIndexDir())).toBe(true);
  });

  it('allows ensureDirectories to run again without throwing', () => {
    const service = new PersistenceService(dataDir);

    expect(() => service.ensureDirectories()).not.toThrow();
    expect(() => service.ensureDirectories()).not.toThrow();
  });
});
