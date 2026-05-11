import assert from 'node:assert/strict';
import { describe, it, vi } from 'vitest';
import { deleteDocumentById, loadDocumentContent } from './DocumentDetail';

describe('DocumentDetail helpers', () => {
  it('loads full document content through the provided IPC loader', async () => {
    const content = await loadDocumentContent('doc-1', async (id: string) => `loaded:${id}`);

    assert.equal(content, 'loaded:doc-1');
  });

  it('deletes the document and notifies the parent when removal succeeds', async () => {
    const remove = vi.fn(async () => true);
    const onDeleted = vi.fn(async (_id: string) => {});

    const deleted = await deleteDocumentById('doc-1', remove, onDeleted);

    assert.equal(deleted, true);
    assert.deepEqual(remove.mock.calls, [['doc-1']]);
    assert.deepEqual(onDeleted.mock.calls, [['doc-1']]);
  });
});
