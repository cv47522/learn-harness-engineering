import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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

    expect(service.getChunksForDocument('doc-1')).toEqual([
      expect.objectContaining({
        id: 'doc-1:0',
        documentId: 'doc-1',
        index: 0,
        metadata: expect.objectContaining({
          wordCount: '7',
        }),
      }),
    ]);
  });

  it('marks imported documents as indexed after a full index run', async () => {
    const document = makeDocument('doc-1');
    persistence.writeJson('documents-meta.json', [document]);
    persistence.writeText('content/doc-1.txt', 'Searchable local content.');

    const status = await service.startIndexing();

    expect(status).toEqual(
      expect.objectContaining({
        status: 'ready',
        currentIndexed: 1,
        totalDocuments: 1,
      })
    );
    expect(persistence.readJson<Document[]>('documents-meta.json')).toEqual([
      expect.objectContaining({
        id: 'doc-1',
        status: 'indexed',
        chunks: 1,
      }),
    ]);
  });

  it('updates index metadata after single-document indexing', async () => {
    const document = makeDocument('doc-1');
    persistence.writeJson('documents-meta.json', [document]);
    persistence.writeText('content/doc-1.txt', 'Single document lookup terms.');

    await service.startIndexing('doc-1');

    expect(persistence.readJson<Record<string, string[]>>('index-meta.json')).toEqual({
      'doc-1': ['doc-1:0'],
    });
    expect(service.getAllChunks()).toEqual([
      expect.objectContaining({
        id: 'doc-1:0',
        documentId: 'doc-1',
      }),
    ]);
  });

  it('rejects single-document indexing for unknown ids', async () => {
    const status = await service.startIndexing('missing-doc');

    expect(status.status).toBe('error');
    expect(persistence.readJson<Record<string, string[]>>('index-meta.json')).toBeNull();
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
