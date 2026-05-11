import { useEffect, useState } from 'react';
import type { Chunk, Document } from '../../shared/types';

interface Props {
  document: Document;
  onIndexed?: () => Promise<void> | void;
  onDeleted?: (documentId: string) => Promise<void> | void;
}

export async function loadDocumentContent(
  documentId: string,
  loader: (documentId: string) => Promise<string | null>
): Promise<string | null> {
  return loader(documentId);
}

export async function deleteDocumentById(
  documentId: string,
  remove: (documentId: string) => Promise<boolean>,
  onDeleted?: (documentId: string) => Promise<void> | void
): Promise<boolean> {
  const deleted = await remove(documentId);
  if (deleted) {
    await onDeleted?.(documentId);
  }
  return deleted;
}

export function DocumentDetail({ document, onIndexed, onDeleted }: Props) {
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [content, setContent] = useState<string | null>(null);
  const [showChunks, setShowChunks] = useState(false);
  const [indexFeedback, setIndexFeedback] = useState<string | null>(null);
  const [deleteFeedback, setDeleteFeedback] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setChunks([]);
    setContent(null);
    setShowChunks(false);
    setIndexFeedback(null);
    setDeleteFeedback(null);

    void loadDocumentContent(document.id, window.knowledgeBase.documents.content)
      .then(documentContent => {
        if (active) {
          setContent(documentContent);
        }
      })
      .catch((err: unknown) => {
        console.error('Failed to load document content:', err);
      });

    void window.knowledgeBase.indexing
      .chunks(document.id)
      .then(documentChunks => {
        if (active) {
          setChunks(documentChunks);
        }
      })
      .catch((err: unknown) => {
        console.error('Failed to load document chunks:', err);
      });

    return () => {
      active = false;
    };
  }, [document.id, document.status, document.chunks]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
        height: '100%',
        minHeight: 0,
      }}
    >
      <section
        style={{
          padding: '16px',
          border: '1px solid #23304a',
          borderRadius: '8px',
          background: '#11192c',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'start', justifyContent: 'space-between', gap: '16px' }}>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ margin: 0, fontSize: '20px', lineHeight: 1.3, color: '#f8fafc' }}>
              {document.title}
            </h2>
            <div style={{ marginTop: '8px', fontSize: '12px', color: '#94a3b8', lineHeight: 1.6 }}>
              <div>Filename: {document.filename}</div>
              <div>Imported: {new Date(document.importedAt).toLocaleString()}</div>
              <div>Size: {(document.size / 1024).toFixed(1)} KB</div>
              <div>Status: {document.status}</div>
              {document.chunks !== undefined && <div>Chunks: {document.chunks}</div>}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              onClick={async () => {
                setIsDeleting(true);
                setDeleteFeedback(null);
                try {
                  const deleted = await deleteDocumentById(
                    document.id,
                    window.knowledgeBase.documents.delete,
                    onDeleted
                  );
                  setDeleteFeedback(deleted ? 'Document deleted' : 'Document could not be deleted');
                } catch (err) {
                  const error = err instanceof Error ? err.message : String(err);
                  setDeleteFeedback(`Delete failed: ${error}`);
                  console.error('Failed to delete document:', err);
                } finally {
                  setIsDeleting(false);
                }
              }}
              disabled={isDeleting}
              style={{
                padding: '7px 12px',
                background: '#7f1d1d',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: isDeleting ? 'not-allowed' : 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                opacity: isDeleting ? 0.7 : 1,
              }}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
            <button
              onClick={() => setShowChunks(value => !value)}
              style={{
                padding: '7px 12px',
                background: '#1e293b',
                color: '#e2e8f0',
                border: '1px solid #334155',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
              }}
            >
              {showChunks ? 'Hide' : 'Show'} chunks ({chunks.length})
            </button>
            {document.status !== 'indexed' && (
              <button
                onClick={async () => {
                  const status = await window.knowledgeBase.indexing.start(document.id);
                  setIndexFeedback(
                    status.status === 'error' ? 'Indexing failed' : 'Indexing started'
                  );
                  await onIndexed?.();
                }}
                style={{
                  padding: '7px 12px',
                  background: '#4f46e5',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                Index document
              </button>
            )}
          </div>
        </div>

        {(indexFeedback || deleteFeedback) && (
          <div style={{ marginTop: '12px', fontSize: '12px', color: '#cbd5e1' }}>
            {indexFeedback ?? deleteFeedback}
          </div>
        )}
      </section>

      <section
        style={{
          flex: 1,
          minHeight: 0,
          border: '1px solid #23304a',
          borderRadius: '8px',
          background: '#0b1220',
          overflow: 'auto',
          padding: '16px',
        }}
      >
        <div style={{ color: '#94a3b8', fontSize: '11px', textTransform: 'uppercase', letterSpacing: 0 }}>
          Document content
        </div>
        <div
          style={{
            marginTop: '12px',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontSize: '13px',
            lineHeight: 1.7,
            color: content ? '#e5e7eb' : '#94a3b8',
          }}
        >
          {content ?? 'No content is available for this document.'}
        </div>

        {showChunks && (
          <div style={{ marginTop: '20px' }}>
            <div style={{ marginBottom: '10px', color: '#94a3b8', fontSize: '11px', textTransform: 'uppercase' }}>
              Indexed chunks
            </div>
            <div style={{ display: 'grid', gap: '10px' }}>
              {chunks.length === 0 ? (
                <div style={{ color: '#94a3b8', fontSize: '12px' }}>No chunks available yet.</div>
              ) : (
                chunks.map(chunk => (
                  <article
                    key={chunk.id}
                    style={{
                      padding: '12px',
                      background: '#11192c',
                      border: '1px solid #23304a',
                      borderRadius: '6px',
                    }}
                  >
                    <div style={{ marginBottom: '8px', fontSize: '11px', color: '#94a3b8' }}>
                      Chunk {chunk.index} {chunk.metadata.charCount ? `• ${chunk.metadata.charCount} chars` : ''}
                    </div>
                    <div style={{ fontSize: '13px', lineHeight: 1.6, color: '#e5e7eb', whiteSpace: 'pre-wrap' }}>
                      {chunk.content}
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
