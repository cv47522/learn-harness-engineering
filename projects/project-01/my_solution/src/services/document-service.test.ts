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

  it('refreshes changed files during a later scan', () => {
    const guidePath = path.join(sourceDir, 'guide.md');
    fs.writeFileSync(guidePath, 'guide v1\n', 'utf-8');

    const firstScan = service.scanFolder(sourceDir);
    expect(firstScan).toEqual({ imported: 1, skipped: 0, errors: [] });
    expect(service.getDocumentContent(service.listDocuments()[0].id)).toBe('guide v1\n');

    fs.writeFileSync(guidePath, 'guide v2\n', 'utf-8');

    const secondScan = service.scanFolder(sourceDir);
    expect(secondScan).toEqual({ imported: 1, skipped: 0, errors: [] });
    expect(service.getDocumentContent(service.listDocuments()[0].id)).toBe('guide v2\n');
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

  it('removes indexed artifacts when deleting a document', () => {
    const filePath = path.join(sourceDir, 'guide.md');
    fs.writeFileSync(filePath, '# Guide\n', 'utf-8');

    const document = service.importDocument(filePath);
    fs.mkdirSync(path.join(dataDir, 'chunks'), { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'chunks', `${document.id}.json`), '[]', 'utf-8');
    fs.writeFileSync(path.join(dataDir, 'index-meta.json'), JSON.stringify({ [document.id]: [`${document.id}:0`] }), 'utf-8');

    expect(service.deleteDocument(document.id)).toBe(true);
    expect(service.getDocument(document.id)).toBeNull();
    expect(fs.existsSync(path.join(dataDir, 'content', `${document.id}.txt`))).toBe(false);
    expect(fs.existsSync(path.join(dataDir, 'chunks', `${document.id}.json`))).toBe(false);
    expect(service.listDocuments()).toEqual([]);
    expect(JSON.parse(fs.readFileSync(path.join(dataDir, 'index-meta.json'), 'utf-8'))).toEqual({});
  });

  it('keeps stored copies separate when imports share a filename', () => {
    const otherSourceDir = path.join(path.dirname(dataDir), 'source-two');
    fs.mkdirSync(otherSourceDir);

    const firstPath = path.join(sourceDir, 'shared.md');
    const secondPath = path.join(otherSourceDir, 'shared.md');
    fs.writeFileSync(firstPath, 'first copy', 'utf-8');
    fs.writeFileSync(secondPath, 'second copy', 'utf-8');

    const firstDocument = service.importDocument(firstPath);
    const secondDocument = service.importDocument(secondPath);

    expect(firstDocument.storedFilename).not.toBe(secondDocument.storedFilename);
    expect(fs.existsSync(path.join(dataDir, 'documents', firstDocument.storedFilename!))).toBe(true);
    expect(fs.existsSync(path.join(dataDir, 'documents', secondDocument.storedFilename!))).toBe(true);

    expect(service.deleteDocument(firstDocument.id)).toBe(true);
    expect(fs.existsSync(path.join(dataDir, 'documents', secondDocument.storedFilename!))).toBe(true);
  });
});
