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

  it('returns stored imported document content', () => {
    const filePath = path.join(sourceDir, 'guide.text');
    fs.writeFileSync(filePath, 'stored document content', 'utf-8');

    const document = service.importDocument(filePath);

    expect(service.getDocumentContent(document.id)).toBe('stored document content');
  });
});
