import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import type { AppStatus, Document, QAHistory } from '../shared/types';
import { loadWorkspaceSnapshot } from './App';

describe('loadWorkspaceSnapshot', () => {
  it('preserves selection by id when the document still exists', async () => {
    const selected: Document = makeDocument('doc-1', 'Updated Guide');
    const docs = [selected, makeDocument('doc-2', 'Second Doc')];
    const qaHistory: QAHistory[] = [{ question: 'What is here?', response: makeResponse() }];
    const api = makeKnowledgeBaseApi(docs, qaHistory);

    const snapshot = await loadWorkspaceSnapshot(api, 'doc-1');

    assert.deepEqual(snapshot.documents, docs);
    assert.deepEqual(snapshot.selectedDoc, selected);
    assert.deepEqual(snapshot.qaHistory, qaHistory);
    assert.deepEqual(snapshot.appStatus, apiStatus);
  });

  it('clears selection state when the selected document disappears', async () => {
    const api = makeKnowledgeBaseApi([makeDocument('doc-2', 'Second Doc')], []);

    const snapshot = await loadWorkspaceSnapshot(api, 'doc-1');

    assert.equal(snapshot.selectedDoc, null);
  });
});

const apiStatus: AppStatus = {
  documentsLoaded: 2,
  indexStatus: 'ready',
  lastActivity: '2026-05-07T00:00:00.000Z',
  errors: [],
};

function makeKnowledgeBaseApi(docs: Document[], qaHistory: QAHistory[]) {
  return {
    documents: {
      list: async () => docs,
    },
    app: {
      status: async () => apiStatus,
    },
    qa: {
      history: async () => qaHistory,
    },
  };
}

function makeDocument(id: string, title: string): Document {
  return {
    id,
    title,
    filename: `${title}.md`,
    importedAt: '2026-05-07T00:00:00.000Z',
    size: 1024,
    status: 'indexed',
  };
}

function makeResponse() {
  return {
    answer: 'Answer',
    citations: [],
    confidence: 0.9,
    timestamp: '2026-05-07T00:00:00.000Z',
  };
}
