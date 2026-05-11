import { useCallback, useEffect, useRef, useState } from 'react';
import { DocumentDetail } from './components/DocumentDetail';
import { DocumentList } from './components/DocumentList';
import { ImportPanel } from './components/ImportPanel';
import { QuestionPanel } from './components/QuestionPanel';
import { StatusBar } from './components/StatusBar';
import type { AppStatus, Document, QAHistory, QAResponse } from '../shared/types';

interface KnowledgeBaseApi {
  documents: {
    list: () => Promise<Document[]>;
  };
  qa: {
    history: () => Promise<QAHistory[]>;
  };
  app: {
    status: () => Promise<AppStatus>;
  };
}

export async function loadWorkspaceSnapshot(api: KnowledgeBaseApi, selectedId: string | null) {
  const documents = await api.documents.list();

  const [appStatusResult, qaHistoryResult] = await Promise.allSettled([
    api.app.status(),
    api.qa.history(),
  ]);

  const appStatus: AppStatus =
    appStatusResult.status === 'fulfilled'
      ? appStatusResult.value
      : { documentsLoaded: 0, indexStatus: 'idle', lastActivity: '', errors: [] };
  const qaHistory = qaHistoryResult.status === 'fulfilled' ? qaHistoryResult.value : [];

  const selectedDoc = selectedId ? documents.find(doc => doc.id === selectedId) ?? null : null;

  return {
    documents,
    selectedDoc,
    qaHistory,
    appStatus,
  };
}

export function App() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [qaHistory, setQaHistory] = useState<QAHistory[]>([]);
  const [lastResponse, setLastResponse] = useState<QAResponse | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [appStatus, setAppStatus] = useState<AppStatus>({
    documentsLoaded: 0,
    indexStatus: 'idle',
    lastActivity: '',
    errors: [],
  });
  const refreshRequestId = useRef(0);

  const refreshWorkspace = useCallback(
    async (selectedId: string | null = selectedDoc?.id ?? null) => {
      try {
        const requestId = ++refreshRequestId.current;
        const snapshot = await loadWorkspaceSnapshot(window.knowledgeBase, selectedId);
        if (requestId !== refreshRequestId.current) {
          return;
        }
        setDocuments(snapshot.documents);
        setSelectedDoc(snapshot.selectedDoc);
        setQaHistory(snapshot.qaHistory);
        setAppStatus(snapshot.appStatus);
      } catch (err) {
        console.error('Failed to refresh workspace:', err);
      }
    },
    [selectedDoc?.id]
  );

  const selectDocumentById = useCallback(async (documentId: string) => {
    try {
      const resolvedDocument =
        documents.find(document => document.id === documentId) ??
        (await window.knowledgeBase.documents.get(documentId));

      if (!resolvedDocument) {
        return;
      }
      setSelectedDoc(resolvedDocument);
    } catch (err) {
      console.error('Failed to load selected document:', err);
    }
  }, [documents]);

  const handleSelectDocument = useCallback(
    (document: Document) => {
      void selectDocumentById(document.id);
    },
    [selectDocumentById]
  );

  const handleSelectCitation = useCallback((documentId: string) => {
    void selectDocumentById(documentId);
  }, [selectDocumentById]);

  const handleImportDocument = useCallback(async (filePath: string) => {
    try {
      setMessage(null);
      const imported = await window.knowledgeBase.documents.import(filePath);
      await refreshWorkspace(imported.id);
      setMessage(`Imported ${imported.filename}`);
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      setMessage(`Import failed: ${error}`);
      console.error('Import failed:', err);
    }
  }, [refreshWorkspace]);

  const handleAskQuestion = useCallback(async (question: string) => {
    setIsAsking(true);
    try {
      setMessage(null);
      const response = await window.knowledgeBase.qa.ask(question);
      setLastResponse(response);
      setQaHistory(await window.knowledgeBase.qa.history());
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      setMessage(`Question failed: ${error}`);
      console.error('Q&A failed:', err);
    } finally {
      setIsAsking(false);
    }
  }, []);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  const selectedDocId = selectedDoc?.id ?? null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background: '#0b1020',
        color: '#e5e7eb',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '290px minmax(0, 1fr) 380px',
          minHeight: 0,
          flex: 1,
        }}
      >
        <aside
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            borderRight: '1px solid #23304a',
            background: '#11192c',
          }}
        >
          <div
            style={{
              padding: '16px',
              borderBottom: '1px solid #23304a',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>Documents</div>
                <div style={{ fontSize: '12px', color: '#94a3b8' }}>{documents.length} loaded</div>
              </div>
              <button
                onClick={() => void refreshWorkspace(selectedDocId)}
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
                Refresh
              </button>
            </div>
          </div>

          <div style={{ minHeight: 0, flex: 1 }}>
            <DocumentList
              documents={documents}
              onSelect={handleSelectDocument}
              selectedId={selectedDocId}
            />
          </div>
        </aside>

        <main
          style={{
            minHeight: 0,
            padding: '16px',
            borderRight: '1px solid #23304a',
            background: '#0e1628',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <ImportPanel onImport={handleImportDocument} />
          {selectedDoc ? (
            <DocumentDetail
              document={selectedDoc}
              onIndexed={() => void refreshWorkspace(selectedDoc.id)}
              onDeleted={async deletedId => {
                const nextSelectedId = selectedDocId === deletedId ? null : selectedDocId;
                await refreshWorkspace(nextSelectedId);
                if (selectedDocId === deletedId) {
                  setMessage(`Deleted ${selectedDoc.title}`);
                }
              }}
            />
          ) : (
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #23304a',
                borderRadius: '8px',
                background: '#11192c',
                color: '#94a3b8',
                padding: '24px',
                textAlign: 'center',
              }}
            >
              Choose an imported document from the left pane to inspect its metadata, full content,
              indexing progress, and chunk data.
            </div>
          )}
        </main>

        <aside
          style={{
            minHeight: 0,
            padding: '16px',
            background: '#11192c',
          }}
        >
          <QuestionPanel
            onAsk={handleAskQuestion}
            response={lastResponse}
            history={qaHistory}
            isAsking={isAsking}
            onSelectCitation={handleSelectCitation}
            message={message}
          />
        </aside>
      </div>

      <StatusBar status={appStatus} />
    </div>
  );
}
