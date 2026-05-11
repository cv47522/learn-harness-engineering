import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { DocumentService } from './document-service';
import { PersistenceService } from './persistence-service';

function createTestContext() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'document-service-test-'));
  const persistence = new PersistenceService(tempDir);
  const service = new DocumentService(persistence);

  return { tempDir, persistence, service };
}

function cleanupTempDir(tempDir: string) {
  fs.rmSync(tempDir, { recursive: true, force: true });
}

const tempDirs: string[] = [];

afterEach(() => {
  for (const tempDir of tempDirs.splice(0)) {
    cleanupTempDir(tempDir);
  }
});

describe('DocumentService', () => {
  it('imports a text document, copies it, and stores extracted content', () => {
    const context = createTestContext();
    tempDirs.push(context.tempDir);

    const sourcePath = path.join(context.tempDir, 'source-note.txt');
    fs.writeFileSync(sourcePath, 'hello knowledge base', 'utf-8');

    const document = context.service.importDocument(sourcePath);

    expect(document.filename).toBe('source-note.txt');
    expect(context.service.listDocuments()).toHaveLength(1);
    expect(context.persistence.readText(`content/${document.id}.txt`)).toBe(
      'hello knowledge base'
    );
    expect(
      fs.readFileSync(
        path.join(context.persistence.getDocumentsDir(), 'source-note.txt'),
        'utf-8'
      )
    ).toBe('hello knowledge base');
  });

  it('returns stored content and removes copied source and content on delete', () => {
    const context = createTestContext();
    tempDirs.push(context.tempDir);

    const sourcePath = path.join(context.tempDir, 'delete-me.md');
    fs.writeFileSync(sourcePath, '# heading\n\nbody', 'utf-8');

    const document = context.service.importDocument(sourcePath);

    expect(context.service.getDocumentContent(document.id)).toBe('# heading\n\nbody');

    expect(context.service.deleteDocument(document.id)).toBe(true);

    expect(context.service.getDocument(document.id)).toBeNull();
    expect(context.service.getDocumentContent(document.id)).toBeNull();
    expect(
      fs.existsSync(path.join(context.persistence.getDocumentsDir(), 'delete-me.md'))
    ).toBe(false);
  });
});
