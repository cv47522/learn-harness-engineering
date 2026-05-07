import { Chunk, Document, IndexStatus } from '../shared/types';
import { PersistenceService } from './persistence-service';

const INDEX_META = 'index-meta.json';
const INDEX_STATE = 'index-state.json';
const DOCUMENTS_META = 'documents-meta.json';
const CHUNKS_DIR = 'chunks';

interface IndexState {
  lastIndexedAt: string | null;
}

export class IndexingService {
  private persistence: PersistenceService;

  constructor(persistence: PersistenceService) {
    this.persistence = persistence;
  }

  /** Start indexing documents. If documentId is provided, index only that document. */
  async startIndexing(documentId?: string): Promise<IndexStatus> {
    const status = this.getStatus();

    if (documentId) {
      const docs = this.persistence.readJson<Document[]>(DOCUMENTS_META) ?? [];
      const targetDoc = docs.find(doc => doc.id === documentId);
      if (!targetDoc) {
        return { ...status, status: 'error' };
      }

      // Index a single document
      const content = this.persistence.readText(`content/${documentId}.txt`);
      if (!content) {
        return { ...status, status: 'error' };
      }
      const chunks = this.chunkDocument(documentId, content);
      this.persistence.writeJson(`${CHUNKS_DIR}/${documentId}.json`, chunks);
      const chunksMeta = this.persistence.readJson<Record<string, string[]>>(INDEX_META) ?? {};
      chunksMeta[documentId] = chunks.map(c => c.id);
      this.persistence.writeJson(INDEX_META, chunksMeta);
      this.updateDocumentMetadata(documentId, chunks.length);
      this.updateIndexState(true);
      return this.getStatus();
    }

    // Index all documents that haven't been indexed yet
    const docsMeta = this.persistence.readJson<Document[]>(DOCUMENTS_META) ?? [];
    const chunksMeta = this.persistence.readJson<Record<string, string[]>>(INDEX_META) ?? {};
    let indexedAny = false;

    for (const doc of docsMeta) {
      if (chunksMeta[doc.id]) continue;

      const content = this.persistence.readText(`content/${doc.id}.txt`);
      if (!content) continue;

      const chunks = this.chunkDocument(doc.id, content);
      this.persistence.writeJson(`${CHUNKS_DIR}/${doc.id}.json`, chunks);
      chunksMeta[doc.id] = chunks.map(c => c.id);
      doc.status = 'indexed';
      doc.chunks = chunks.length;
      indexedAny = true;
    }

    this.persistence.writeJson(DOCUMENTS_META, docsMeta);
    this.persistence.writeJson(INDEX_META, chunksMeta);
    this.updateIndexState(indexedAny);
    return this.getStatus();
  }

  /** Get current indexing status. */
  getStatus(): IndexStatus {
    const docs = this.persistence.readJson<Document[]>(DOCUMENTS_META) ?? [];
    const chunksMeta = this.persistence.readJson<Record<string, string[]>>(INDEX_META) ?? {};

    const currentIndexed = Object.keys(chunksMeta).length;
    const totalDocuments = docs.length;
    const isReady = currentIndexed === totalDocuments && totalDocuments > 0;
    const indexState = this.persistence.readJson<IndexState>(INDEX_STATE);

    return {
      status: isReady ? 'ready' : currentIndexed > 0 ? 'indexing' : 'idle',
      currentIndexed,
      totalDocuments,
      lastIndexed: indexState?.lastIndexedAt ?? null,
    };
  }

  /** Get all chunks for a document. */
  getChunksForDocument(documentId: string): Chunk[] {
    return this.persistence.readJson<Chunk[]>(`${CHUNKS_DIR}/${documentId}.json`) ?? [];
  }

  /** Get all chunks across all documents. */
  getAllChunks(): Chunk[] {
    const chunksMeta = this.persistence.readJson<Record<string, string[]>>(INDEX_META) ?? {};
    const allChunks: Chunk[] = [];

    for (const docId of Object.keys(chunksMeta)) {
      const chunks = this.getChunksForDocument(docId);
      allChunks.push(...chunks);
    }

    return allChunks;
  }

  /** Split a document into chunks of ~500 characters at paragraph boundaries. */
  private chunkDocument(documentId: string, content: string): Chunk[] {
    const CHUNK_SIZE = 500;
    const chunks: Chunk[] = [];

    // Split on double newlines (paragraphs)
    const paragraphs = content.split(/\n\s*\n/).filter(p => p.trim().length > 0);

    let buffer = '';
    let chunkIndex = 0;

    for (const para of paragraphs) {
      if (buffer.length + para.length > CHUNK_SIZE && buffer.length > 0) {
        chunks.push(this.createChunk(documentId, chunkIndex++, buffer.trim()));
        buffer = para;
      } else {
        buffer += (buffer ? '\n\n' : '') + para;
      }
    }

    if (buffer.trim()) {
      chunks.push(this.createChunk(documentId, chunkIndex, buffer.trim()));
    }

    return chunks;
  }

  private createChunk(documentId: string, index: number, content: string): Chunk {
    return {
      id: `${documentId}:${index}`,
      documentId,
      content,
      index,
      metadata: {
        charCount: String(content.length),
        wordCount: String(content.trim().split(/\s+/).length),
      },
    };
  }

  private updateDocumentMetadata(documentId: string, chunksCount: number): void {
    const docs = this.persistence.readJson<Document[]>(DOCUMENTS_META) ?? [];
    const doc = docs.find(d => d.id === documentId);
    if (!doc) return;

    doc.status = 'indexed';
    doc.chunks = chunksCount;
    this.persistence.writeJson(DOCUMENTS_META, docs);
  }

  private updateIndexState(hasIndexedContent: boolean): void {
    if (!hasIndexedContent) return;

    this.persistence.writeJson<IndexState>(INDEX_STATE, {
      lastIndexedAt: new Date().toISOString(),
    });
  }
}
