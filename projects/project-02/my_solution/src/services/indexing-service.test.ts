import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, it } from 'vitest';
import { Document } from '../shared/types';
import { IndexingService } from './indexing-service';
import { PersistenceService } from './persistence-service';

describe('IndexingService', () => {
  let dataDir: string;
  let persistence: PersistenceService;
  let service: IndexingService;

  beforeEach(() => {
    const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'indexing-service-'));
    dataDir = path.join(testDir, 'data');
    persistence = new PersistenceService(dataDir);
    service = new IndexingService(persistence);
  });

  afterEach(() => {
    fs.rmSync(path.dirname(dataDir), { recursive: true, force: true });
  });

  it('chunks paragraphs with stable metadata', async () => {
    const document = makeDocument('doc-1');
    persistence.writeJson('documents-meta.json', [document]);
    persistence.writeText(
      'content/doc-1.txt',
      'First paragraph.\n\nSecond paragraph with retrieval terms.'
    );

    await service.startIndexing('doc-1');

    const chunks = service.getChunksForDocument('doc-1');
    assert.equal(chunks.length, 1);
    assert.equal(chunks[0].id, 'doc-1:0');
    assert.equal(chunks[0].documentId, 'doc-1');
    assert.equal(chunks[0].index, 0);
    assert.equal(chunks[0].metadata.wordCount, '7');
  });

  it('marks imported documents as indexed after a full index run', async () => {
    const document = makeDocument('doc-1');
    persistence.writeJson('documents-meta.json', [document]);
    persistence.writeText('content/doc-1.txt', 'Searchable local content.');

    const status = await service.startIndexing();

    assert.equal(status.status, 'ready');
    assert.equal(status.currentIndexed, 1);
    assert.equal(status.totalDocuments, 1);
    const documents = persistence.readJson<Document[]>('documents-meta.json');
    assert.ok(documents);
    assert.equal(documents.length, 1);
    assert.equal(documents[0].id, 'doc-1');
    assert.equal(documents[0].status, 'indexed');
    assert.equal(documents[0].chunks, 1);
  });

  it('updates index metadata after single-document indexing', async () => {
    const document = makeDocument('doc-1');
    persistence.writeJson('documents-meta.json', [document]);
    persistence.writeText('content/doc-1.txt', 'Single document lookup terms.');

    await service.startIndexing('doc-1');

    assert.deepEqual(persistence.readJson<Record<string, string[]>>('index-meta.json'), {
      'doc-1': ['doc-1:0'],
    });
    const chunks = service.getAllChunks();
    assert.equal(chunks.length, 1);
    assert.equal(chunks[0].id, 'doc-1:0');
    assert.equal(chunks[0].documentId, 'doc-1');
  });

  it('rejects single-document indexing for unknown ids', async () => {
    const status = await service.startIndexing('missing-doc');

    assert.equal(status.status, 'error');
    assert.equal(persistence.readJson<Record<string, string[]>>('index-meta.json'), null);
  });
});

function makeDocument(id: string): Document {
  return {
    id,
    title: 'Document',
    filename: `${id}.txt`,
    importedAt: '2026-05-07T00:00:00.000Z',
    size: 0,
    status: 'imported',
  };
}
