import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { DocumentDetail } from './components/DocumentDetail';
import { DocumentList } from './components/DocumentList';
import { QuestionPanel } from './components/QuestionPanel';
import { StatusBar } from './components/StatusBar';
import type { AppStatus, Document, QAHistory, QAResponse } from '../shared/types';

interface KnowledgeBaseApi {
  documents: {
    list: () => Promise<Document[]>;
    content: (id: string) => Promise<string | null>;
  };
  qa: {
    history: () => Promise<QAHistory[]>;
  };
  app: {
    status: () => Promise<AppStatus>;
  };
}

export async function loadWorkspaceSnapshot(api: KnowledgeBaseApi, selectedId: string | null) {
  const [documents, appStatus, qaHistory] = await Promise.all([
    api.documents.list(),
    api.app.status(),
    api.qa.history(),
  ]);

  const selectedDoc = selectedId ? documents.find(doc => doc.id === selectedId) ?? null : null;
  const selectedContent = selectedDoc ? await api.documents.content(selectedDoc.id) : null;

  return {
    documents,
    selectedDoc,
    selectedContent,
    qaHistory,
    appStatus,
  };
}

export function App() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [selectedContent, setSelectedContent] = useState<string | null>(null);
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
  const importInputRef = useRef<HTMLInputElement>(null);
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
        setSelectedContent(snapshot.selectedContent);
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

      const content = await window.knowledgeBase.documents.content(resolvedDocument.id);
      setSelectedDoc(resolvedDocument);
      setSelectedContent(content);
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

  const handleImportClick = useCallback(() => {
    importInputRef.current?.click();
  }, []);

  const handleImportChange = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] as (File & { path?: string }) | undefined;
    event.target.value = '';

    if (!file?.path) {
      return;
    }

    try {
      setMessage(null);
      const imported = await window.knowledgeBase.documents.import(file.path);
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
            <input
              ref={importInputRef}
              type="file"
              accept=".md,.markdown,.txt,.text"
              onChange={handleImportChange}
              style={{ display: 'none' }}
            />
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

            <button
              onClick={handleImportClick}
              style={{
                padding: '7px 12px',
                background: '#4f46e5',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                textAlign: 'left',
              }}
            >
              Import document
            </button>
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
          }}
        >
          {selectedDoc ? (
            <DocumentDetail
              document={selectedDoc}
              content={selectedContent}
              onIndexed={() => void refreshWorkspace(selectedDoc.id)}
            />
          ) : (
            <div
              style={{
                height: '100%',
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
              Select a document from the left pane to read its content.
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
