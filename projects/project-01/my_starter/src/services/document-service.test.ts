import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DocumentService } from './document-service';
import { PersistenceService } from './persistence-service';

describe('DocumentService', () => {
  let dataDir: string;
  let sourceDir: string;
  let service: DocumentService;

  beforeEach(() => {
    const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'document-service-'));
    dataDir = path.join(testDir, 'data');
    sourceDir = path.join(testDir, 'source');
    fs.mkdirSync(sourceDir);
    service = new DocumentService(new PersistenceService(dataDir));
  });

  afterEach(() => {
    fs.rmSync(path.dirname(dataDir), { recursive: true, force: true });
  });

  it('accepts supported text document extensions and rejects unsupported ones', () => {
    expect(DocumentService.isSupportedDocument('notes.md')).toBe(true);
    expect(DocumentService.isSupportedDocument('notes.markdown')).toBe(true);
    expect(DocumentService.isSupportedDocument('notes.txt')).toBe(true);
    expect(DocumentService.isSupportedDocument('notes.text')).toBe(true);

    expect(DocumentService.isSupportedDocument('notes.pdf')).toBe(false);
    expect(DocumentService.isSupportedDocument('notes.docx')).toBe(false);
  });

  it('scans a folder once, skips unsupported files, and avoids duplicate imports', () => {
    fs.writeFileSync(path.join(sourceDir, 'guide.md'), '# Guide\n', 'utf-8');
    fs.writeFileSync(path.join(sourceDir, 'notes.txt'), 'plain notes\n', 'utf-8');
    fs.writeFileSync(path.join(sourceDir, 'report.pdf'), 'not supported\n', 'utf-8');

    const firstScan = service.scanFolder(sourceDir);

    expect(firstScan).toEqual({ imported: 2, skipped: 1, errors: [] });
    expect(service.listDocuments()).toEqual([
      expect.objectContaining({
        filename: 'guide.md',
        sourcePath: path.join(sourceDir, 'guide.md'),
      }),
      expect.objectContaining({
        filename: 'notes.txt',
        sourcePath: path.join(sourceDir, 'notes.txt'),
      }),
    ]);

    const secondScan = service.scanFolder(sourceDir);

    expect(secondScan).toEqual({ imported: 0, skipped: 1, errors: [] });
    expect(service.listDocuments()).toHaveLength(2);
  });

  it('returns scan errors for missing or non-directory paths', () => {
    const missingPath = path.join(sourceDir, 'missing');
    const filePath = path.join(sourceDir, 'guide.md');
    fs.writeFileSync(filePath, '# Guide\n', 'utf-8');

    expect(service.scanFolder(missingPath)).toEqual({
      imported: 0,
      skipped: 0,
      errors: [`Folder not found: ${missingPath}`],
    });
    expect(service.scanFolder(filePath)).toEqual({
      imported: 0,
      skipped: 0,
      errors: [`Not a folder: ${filePath}`],
    });
  });

  it('returns scan errors when folder entries cannot be read', () => {
    const unreadableDir = path.join(sourceDir, 'unreadable');
    fs.mkdirSync(unreadableDir);
    fs.chmodSync(unreadableDir, 0o000);

    try {
      const scanResult = service.scanFolder(unreadableDir);

      expect(scanResult.imported).toBe(0);
      expect(scanResult.skipped).toBe(0);
      expect(scanResult.errors[0]).toMatch(/^Unable to scan folder: /);
    } finally {
      fs.chmodSync(unreadableDir, 0o700);
    }
  });

  it('normalizes source paths when importing and scanning for duplicates', () => {
    fs.writeFileSync(path.join(sourceDir, 'guide.md'), '# Guide\n', 'utf-8');
    const relativeFilePath = path.relative(process.cwd(), path.join(sourceDir, 'guide.md'));

    const document = service.importDocument(relativeFilePath);
    const scanResult = service.scanFolder(sourceDir);

    expect(document.sourcePath).toBe(path.resolve(relativeFilePath));
    expect(scanResult).toEqual({ imported: 0, skipped: 0, errors: [] });
    expect(service.listDocuments()).toHaveLength(1);
  });

  it('returns stored imported document content', () => {
    const filePath = path.join(sourceDir, 'guide.text');
    fs.writeFileSync(filePath, 'stored document content', 'utf-8');

    const document = service.importDocument(filePath);

    expect(service.getDocumentContent(document.id)).toBe('stored document content');
  });
});
