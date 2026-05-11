import { useRef, useState, type FormEvent } from 'react';
import type { Citation, QAHistory, QAResponse } from '../../shared/types';

interface Props {
  onAsk: (question: string) => Promise<void> | void;
  response: QAResponse | null;
  history: QAHistory[];
  isAsking: boolean;
  onSelectCitation: (documentId: string) => void;
  message?: string | null;
}

interface SubmissionGuard {
  current: boolean;
}

export async function submitQuestion({
  question,
  isAsking,
  onAsk,
  inFlight,
}: {
  question: string;
  isAsking: boolean;
  onAsk: (question: string) => Promise<void> | void;
  inFlight?: SubmissionGuard;
}) {
  const trimmedQuestion = question.trim();

  if (!trimmedQuestion || isAsking || inFlight?.current) {
    return false;
  }

  if (inFlight) {
    inFlight.current = true;
  }

  try {
    await onAsk(trimmedQuestion);
    return true;
  } finally {
    if (inFlight) {
      inFlight.current = false;
    }
  }
}

export function QuestionPanel({
  onAsk,
  response,
  history,
  isAsking,
  onSelectCitation,
  message,
}: Props) {
  const [question, setQuestion] = useState('');
  const inFlight = useRef(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitted = await submitQuestion({
      question,
      isAsking,
      onAsk,
      inFlight,
    });

    if (submitted) {
      setQuestion('');
    }
  };

  const citations = response?.citations ?? [];
  const recentHistory = [...history].reverse();

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        gap: '14px',
      }}
    >
      <section
        style={{
          padding: '16px',
          border: '1px solid #23304a',
          borderRadius: '8px',
          background: '#0b1220',
        }}
      >
        <div style={{ marginBottom: '12px' }}>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#f8fafc' }}>Ask a question</div>
          <div style={{ marginTop: '4px', fontSize: '12px', color: '#94a3b8' }}>
            Grounded answers use the indexed documents and return citations.
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
          <input
            value={question}
            onChange={event => setQuestion(event.target.value)}
            placeholder="Ask about the selected documents..."
            disabled={isAsking}
            style={{
              flex: 1,
              minWidth: 0,
              padding: '10px 12px',
              background: '#11192c',
              color: '#e5e7eb',
              border: '1px solid #334155',
              borderRadius: '6px',
              fontSize: '13px',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            disabled={isAsking}
            style={{
              padding: '10px 14px',
              background: isAsking ? '#475569' : '#4f46e5',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: isAsking ? 'not-allowed' : 'pointer',
              fontSize: '13px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            {isAsking ? 'Asking...' : 'Ask'}
          </button>
        </form>

        {message ? (
          <div
            style={{
              marginTop: '12px',
              padding: '8px 10px',
              border: '1px solid #334155',
              borderRadius: '6px',
              background: '#0f172a',
              color: '#cbd5e1',
              fontSize: '12px',
              lineHeight: 1.5,
            }}
          >
            {message}
          </div>
        ) : null}
      </section>

      <section
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          overflow: 'auto',
        }}
      >
        <article
          style={{
            padding: '16px',
            border: '1px solid #23304a',
            borderRadius: '8px',
            background: '#11192c',
          }}
        >
          <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase' }}>Latest answer</div>
          <div style={{ marginTop: '10px', fontSize: '13px', lineHeight: 1.7, color: '#e5e7eb' }}>
            {response ? response.answer : 'No answer yet. Ask a question to see the latest response here.'}
          </div>

          {response && (
            <div style={{ marginTop: '10px', fontSize: '11px', color: '#94a3b8' }}>
              Confidence: {(response.confidence * 100).toFixed(0)}% ·{' '}
              {new Date(response.timestamp).toLocaleString()}
            </div>
          )}

          <div style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase' }}>Citations</div>
            <div style={{ marginTop: '8px', display: 'grid', gap: '8px' }}>
              {citations.length === 0 ? (
                <div style={{ color: '#94a3b8', fontSize: '12px' }}>No citations for the latest answer.</div>
              ) : (
                citations.map(citation => (
                  <CitationItem
                    key={`${citation.documentId}-${citation.chunkIndex}-${citation.excerpt}`}
                    citation={citation}
                    onSelectCitation={onSelectCitation}
                  />
                ))
              )}
            </div>
          </div>
        </article>

        <article
          style={{
            padding: '16px',
            border: '1px solid #23304a',
            borderRadius: '8px',
            background: '#0b1220',
            minHeight: 0,
          }}
        >
          <div style={{ fontSize: '12px', color: '#94a3b8', textTransform: 'uppercase' }}>Recent history</div>
          <div style={{ marginTop: '10px', display: 'grid', gap: '10px' }}>
            {recentHistory.length === 0 ? (
              <div style={{ color: '#94a3b8', fontSize: '12px' }}>No Q&A history yet.</div>
            ) : (
              recentHistory.map(entry => (
                <div
                  key={`${entry.question}-${entry.response.timestamp}`}
                  style={{
                    padding: '10px 12px',
                    background: '#11192c',
                    border: '1px solid #23304a',
                    borderRadius: '6px',
                  }}
                >
                  <div style={{ fontSize: '12px', color: '#f8fafc', lineHeight: 1.5 }}>{entry.question}</div>
                  <div style={{ marginTop: '6px', fontSize: '11px', color: '#94a3b8', lineHeight: 1.5 }}>
                    {entry.response.answer.slice(0, 120)}
                    {entry.response.answer.length > 120 ? '...' : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </section>
    </div>
  );
}

function CitationItem({
  citation,
  onSelectCitation,
}: {
  citation: Citation;
  onSelectCitation: (documentId: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelectCitation(citation.documentId)}
      style={{
        textAlign: 'left',
        padding: '10px 12px',
        background: '#11192c',
        color: '#e5e7eb',
        border: '1px solid #334155',
        borderRadius: '6px',
        cursor: 'pointer',
      }}
    >
      <div style={{ fontSize: '12px', fontWeight: 600 }}>
        {citation.documentTitle} · chunk {citation.chunkIndex}
      </div>
      <div style={{ marginTop: '4px', fontSize: '11px', lineHeight: 1.5, color: '#94a3b8' }}>
        {citation.excerpt}
      </div>
    </button>
  );
}
