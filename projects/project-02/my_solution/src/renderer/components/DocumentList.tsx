import type { Document } from '../../shared/types';

interface Props {
  documents: Document[];
  onSelect: (doc: Document) => void;
  selectedId: string | null;
}

export function DocumentList({ documents, onSelect, selectedId }: Props) {
  if (documents.length === 0) {
    return (
      <div
        style={{
          padding: '20px 16px',
          color: '#94a3b8',
          fontSize: '13px',
          lineHeight: 1.6,
          textAlign: 'center',
        }}
      >
        No documents imported yet.
        <div style={{ marginTop: '6px', fontSize: '12px', color: '#64748b' }}>
          Import a file or refresh the workspace to load documents.
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: 0, height: '100%', overflow: 'auto' }}>
      <div style={{ display: 'grid' }}>
        {documents.map(doc => {
          const isSelected = selectedId === doc.id;

          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => onSelect(doc)}
              style={{
                textAlign: 'left',
                padding: '12px 16px',
                background: isSelected ? '#172554' : 'transparent',
                color: '#e5e7eb',
                border: 'none',
                borderBottom: '1px solid #23304a',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 600, lineHeight: 1.4 }}>
                {doc.title}
              </div>
              <div style={{ marginTop: '4px', fontSize: '11px', color: '#94a3b8', lineHeight: 1.4 }}>
                {doc.status === 'indexed' ? 'Indexed' : doc.status}
                {' · '}
                {(doc.size / 1024).toFixed(1)} KB
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
