import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Document } from '../shared/types';
import { IndexingService } from './indexing-service';
import { PersistenceService } from './persistence-service';
import { QaService } from './qa-service';

describe('QaService', () => {
  let dataDir: string;
  let persistence: PersistenceService;
  let indexingService: IndexingService;
  let service: QaService;

  beforeEach(() => {
    const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-service-'));
    dataDir = path.join(testDir, 'data');
    persistence = new PersistenceService(dataDir);
    indexingService = new IndexingService(persistence);
    service = new QaService(persistence, indexingService);
  });

  afterEach(() => {
    fs.rmSync(path.dirname(dataDir), { recursive: true, force: true });
  });

  it('answers from the highest-scoring matching chunks with citations', async () => {
    await indexDocument(
      'doc-1',
      'retrieval-plan',
      '# Retrieval\n\nKeyword retrieval ranks chunks by overlap and returns citations.'
    );

    const response = await service.ask('How does keyword retrieval rank citations?');

    expect(response.answer).toContain('Keyword retrieval ranks chunks');
    expect(response.citations).toEqual([
      expect.objectContaining({
        documentId: 'doc-1',
        documentTitle: 'retrieval-plan',
        chunkIndex: 0,
        excerpt: expect.stringContaining('Keyword retrieval ranks chunks'),
      }),
    ]);
    expect(response.confidence).toBeGreaterThan(0.7);
  });

  it('returns a no-match answer instead of inventing unsupported claims', async () => {
    await indexDocument('doc-1', 'meeting-notes', 'The team discussed local chunk storage.');

    const response = await service.ask('What is the pricing model?');

    expect(response.answer).toContain('No relevant passage was found');
    expect(response.citations).toEqual([]);
    expect(response.confidence).toBe(0);
  });

  async function indexDocument(id: string, title: string, content: string): Promise<void> {
    persistence.writeJson('documents-meta.json', [makeDocument(id, title)]);
    persistence.writeText(`content/${id}.txt`, content);
    await indexingService.startIndexing(id);
  }
});

function makeDocument(id: string, title: string): Document {
  return {
    id,
    title,
    filename: `${id}.md`,
    importedAt: '2026-05-07T00:00:00.000Z',
    size: 0,
    status: 'imported',
  };
}
