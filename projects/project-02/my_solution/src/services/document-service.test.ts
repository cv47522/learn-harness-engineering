import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, it } from 'vitest';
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
    assert.equal(DocumentService.isSupportedDocument('notes.md'), true);
    assert.equal(DocumentService.isSupportedDocument('notes.markdown'), true);
    assert.equal(DocumentService.isSupportedDocument('notes.txt'), true);
    assert.equal(DocumentService.isSupportedDocument('notes.text'), true);

    assert.equal(DocumentService.isSupportedDocument('notes.pdf'), false);
    assert.equal(DocumentService.isSupportedDocument('notes.docx'), false);
  });

  it('scans a folder once, skips unsupported files, and avoids duplicate imports', () => {
    fs.writeFileSync(path.join(sourceDir, 'guide.md'), '# Guide\n', 'utf-8');
    fs.writeFileSync(path.join(sourceDir, 'notes.txt'), 'plain notes\n', 'utf-8');
    fs.writeFileSync(path.join(sourceDir, 'report.pdf'), 'not supported\n', 'utf-8');

    const firstScan = service.scanFolder(sourceDir);

    assert.deepEqual(firstScan, { imported: 2, skipped: 1, errors: [] });
    const scannedDocuments = service.listDocuments();
    assert.equal(scannedDocuments.length, 2);
    assert.equal(scannedDocuments[0].filename, 'guide.md');
    assert.equal(scannedDocuments[0].sourcePath, path.join(sourceDir, 'guide.md'));
    assert.equal(scannedDocuments[1].filename, 'notes.txt');
    assert.equal(scannedDocuments[1].sourcePath, path.join(sourceDir, 'notes.txt'));

    const secondScan = service.scanFolder(sourceDir);

    assert.deepEqual(secondScan, { imported: 0, skipped: 1, errors: [] });
    assert.equal(service.listDocuments().length, 2);
  });

  it('refreshes changed files during a later scan', () => {
    const guidePath = path.join(sourceDir, 'guide.md');
    fs.writeFileSync(guidePath, 'guide v1\n', 'utf-8');

    const firstScan = service.scanFolder(sourceDir);
    assert.deepEqual(firstScan, { imported: 1, skipped: 0, errors: [] });
    assert.equal(service.getDocumentContent(service.listDocuments()[0].id), 'guide v1\n');

    fs.writeFileSync(guidePath, 'guide v2\n', 'utf-8');

    const secondScan = service.scanFolder(sourceDir);
    assert.deepEqual(secondScan, { imported: 1, skipped: 0, errors: [] });
    assert.equal(service.getDocumentContent(service.listDocuments()[0].id), 'guide v2\n');
  });

  it('returns scan errors for missing or non-directory paths', () => {
    const missingPath = path.join(sourceDir, 'missing');
    const filePath = path.join(sourceDir, 'guide.md');
    fs.writeFileSync(filePath, '# Guide\n', 'utf-8');

    assert.deepEqual(service.scanFolder(missingPath), {
      imported: 0,
      skipped: 0,
      errors: [`Folder not found: ${missingPath}`],
    });
    assert.deepEqual(service.scanFolder(filePath), {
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

      assert.equal(scanResult.imported, 0);
      assert.equal(scanResult.skipped, 0);
      assert.match(scanResult.errors[0], /^Unable to scan folder: /);
    } finally {
      fs.chmodSync(unreadableDir, 0o700);
    }
  });

  it('normalizes source paths when importing and scanning for duplicates', () => {
    fs.writeFileSync(path.join(sourceDir, 'guide.md'), '# Guide\n', 'utf-8');
    const relativeFilePath = path.relative(process.cwd(), path.join(sourceDir, 'guide.md'));

    const document = service.importDocument(relativeFilePath);
    const scanResult = service.scanFolder(sourceDir);

    assert.equal(document.sourcePath, path.resolve(relativeFilePath));
    assert.deepEqual(scanResult, { imported: 0, skipped: 0, errors: [] });
    assert.equal(service.listDocuments().length, 1);
  });

  it('returns stored imported document content', () => {
    const filePath = path.join(sourceDir, 'guide.text');
    fs.writeFileSync(filePath, 'stored document content', 'utf-8');

    const document = service.importDocument(filePath);

    assert.equal(service.getDocumentContent(document.id), 'stored document content');
  });

  it('removes indexed artifacts when deleting a document', () => {
    const filePath = path.join(sourceDir, 'guide.md');
    fs.writeFileSync(filePath, '# Guide\n', 'utf-8');

    const document = service.importDocument(filePath);
    fs.mkdirSync(path.join(dataDir, 'chunks'), { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'chunks', `${document.id}.json`), '[]', 'utf-8');
    fs.writeFileSync(path.join(dataDir, 'index-meta.json'), JSON.stringify({ [document.id]: [`${document.id}:0`] }), 'utf-8');

    assert.equal(service.deleteDocument(document.id), true);
    assert.equal(service.getDocument(document.id), null);
    assert.equal(fs.existsSync(path.join(dataDir, 'content', `${document.id}.txt`)), false);
    assert.equal(fs.existsSync(path.join(dataDir, 'chunks', `${document.id}.json`)), false);
    assert.deepEqual(service.listDocuments(), []);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dataDir, 'index-meta.json'), 'utf-8')), {});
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

    assert.notEqual(firstDocument.storedFilename, secondDocument.storedFilename);
    assert.equal(fs.existsSync(path.join(dataDir, 'documents', firstDocument.storedFilename!)), true);
    assert.equal(fs.existsSync(path.join(dataDir, 'documents', secondDocument.storedFilename!)), true);

    assert.equal(service.deleteDocument(firstDocument.id), true);
    assert.equal(fs.existsSync(path.join(dataDir, 'documents', secondDocument.storedFilename!)), true);
  });
});
