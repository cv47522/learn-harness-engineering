import * as fs from 'fs';
import * as crypto from 'crypto';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { Document, FolderScanResult } from '../shared/types';
import { PersistenceService } from './persistence-service';

const DOCUMENTS_META = 'documents-meta.json';
const SUPPORTED_EXTENSIONS = new Set(['.md', '.markdown', '.txt', '.text']);

export class DocumentService {
  private persistence: PersistenceService;

  constructor(persistence: PersistenceService) {
    this.persistence = persistence;
  }

  /** Check whether a path points to a supported text document type. */
  static isSupportedDocument(filePath: string): boolean {
    return SUPPORTED_EXTENSIONS.has(path.extname(filePath).toLowerCase());
  }

  /** List all imported documents. */
  listDocuments(): Document[] {
    const docs = this.persistence.readJson<Document[]>(DOCUMENTS_META);
    return docs ?? [];
  }

  /** Import a file from the given path. */
  importDocument(filePath: string): Document {
    const sourcePath = path.resolve(filePath);

    if (!fs.existsSync(sourcePath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    if (!DocumentService.isSupportedDocument(sourcePath)) {
      throw new Error(`Unsupported document type: ${filePath}`);
    }

    const filename = path.basename(sourcePath);
    const content = fs.readFileSync(sourcePath, 'utf-8');
    const stats = fs.statSync(sourcePath);
    const sourceHash = this.computeSourceHash(content);

    const id = uuidv4();
    const doc: Document = {
      id,
      title: filename.replace(/\.[^.]+$/, ''),
      filename,
      storedFilename: `${id}${path.extname(filename)}`,
      sourcePath,
      sourceModifiedAt: stats.mtime.toISOString(),
      sourceHash,
      importedAt: new Date().toISOString(),
      size: stats.size,
      status: 'imported',
    };

    // Copy file to data directory
    this.persistence.copyFileToDocuments(sourcePath, doc.storedFilename!);

    // Store content for indexing
    this.persistence.writeText(`content/${doc.id}.txt`, content);

    // Update metadata
    const docs = this.listDocuments();
    docs.push(doc);
    this.persistence.writeJson(DOCUMENTS_META, docs);

    return doc;
  }

  /** Import new supported files from a folder without duplicating sources. */
  scanFolder(folderPath: string): FolderScanResult {
    const result: FolderScanResult = { imported: 0, skipped: 0, errors: [] };
    if (!fs.existsSync(folderPath)) {
      result.errors.push(`Folder not found: ${folderPath}`);
      return result;
    }

    let folderStats: fs.Stats;
    try {
      folderStats = fs.statSync(folderPath);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.errors.push(`Unable to scan folder: ${message}`);
      return result;
    }

    if (!folderStats.isDirectory()) {
      result.errors.push(`Not a folder: ${folderPath}`);
      return result;
    }

    const documentsByPath = new Map(
      this.listDocuments()
        .filter(doc => doc.sourcePath)
        .map(doc => [path.resolve(doc.sourcePath as string), doc] as const)
    );

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(folderPath, { withFileTypes: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.errors.push(`Unable to scan folder: ${message}`);
      return result;
    }

    for (const entry of entries) {
      if (!entry.isFile()) continue;

      const filePath = path.resolve(folderPath, entry.name);
      if (!DocumentService.isSupportedDocument(filePath)) {
        result.skipped += 1;
        continue;
      }

      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const stats = fs.statSync(filePath);
        const sourceHash = this.computeSourceHash(content);
        const existing = documentsByPath.get(filePath);
        if (existing) {
          if (existing.sourceHash === sourceHash) {
            continue;
          }

          this.refreshImportedDocument(existing.id, filePath, content, stats, sourceHash);
          documentsByPath.set(filePath, this.getDocument(existing.id)!);
        } else {
          this.importDocument(filePath);
        }

        result.imported += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        result.errors.push(message);
      }
    }

    return result;
  }

  /** Get a single document by ID. */
  getDocument(id: string): Document | null {
    const docs = this.listDocuments();
    return docs.find(d => d.id === id) ?? null;
  }

  /** Get the text content of a document. */
  getDocumentContent(id: string): string | null {
    return this.persistence.readText(`content/${id}.txt`);
  }

  /** Update a document's metadata. */
  updateDocument(id: string, updates: Partial<Document>): Document | null {
    const docs = this.listDocuments();
    const index = docs.findIndex(d => d.id === id);
    if (index === -1) return null;

    docs[index] = { ...docs[index], ...updates };
    this.persistence.writeJson(DOCUMENTS_META, docs);
    return docs[index];
  }

  /** Delete a document by ID. */
  deleteDocument(id: string): boolean {
    const docs = this.listDocuments();
    const doc = docs.find(d => d.id === id);
    if (!doc) return false;

    this.persistence.deleteFromDocuments(doc.storedFilename ?? doc.filename);
    this.deleteRelativeFile(`content/${id}.txt`);
    this.deleteRelativeFile(`chunks/${id}.json`);
    this.removeIndexMetadata(id);

    const updated = docs.filter(d => d.id !== id);
    this.persistence.writeJson(DOCUMENTS_META, updated);
    return true;
  }

  private refreshImportedDocument(
    documentId: string,
    sourcePath: string,
    content: string,
    stats: fs.Stats,
    sourceHash: string
  ): void {
    const filename = path.basename(sourcePath);
    const docs = this.listDocuments();
    const index = docs.findIndex(doc => doc.id === documentId);
    if (index === -1) return;

    this.persistence.copyFileToDocuments(
      sourcePath,
      docs[index].storedFilename ?? `${documentId}${path.extname(filename)}`
    );
    this.persistence.writeText(`content/${documentId}.txt`, content);
    this.deleteRelativeFile(`chunks/${documentId}.json`);
    this.removeIndexMetadata(documentId);

    docs[index] = {
      ...docs[index],
      title: filename.replace(/\.[^.]+$/, ''),
      filename,
      storedFilename: docs[index].storedFilename ?? `${documentId}${path.extname(filename)}`,
      sourcePath: path.resolve(sourcePath),
      sourceModifiedAt: stats.mtime.toISOString(),
      sourceHash,
      importedAt: new Date().toISOString(),
      size: stats.size,
      status: 'imported',
      chunks: undefined,
    };
    this.persistence.writeJson(DOCUMENTS_META, docs);
  }

  private deleteRelativeFile(relativePath: string): void {
    const fullPath = path.join(this.persistence.getDataDir(), relativePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  private removeIndexMetadata(documentId: string): void {
    const indexMeta = this.persistence.readJson<Record<string, string[]>>('index-meta.json');
    if (!indexMeta || !indexMeta[documentId]) return;

    delete indexMeta[documentId];
    this.persistence.writeJson('index-meta.json', indexMeta);
  }

  private computeSourceHash(content: string): string {
    return crypto.createHash('sha256').update(content).digest('hex');
  }
}
