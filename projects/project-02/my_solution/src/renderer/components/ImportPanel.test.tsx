import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, vi } from 'vitest';
import { ImportPanel, getSelectedImportPath, handleImportSelection } from './ImportPanel';

describe('ImportPanel', () => {
  it('renders a file picker limited to markdown and text documents', () => {
    const html = renderToStaticMarkup(<ImportPanel onImport={async () => {}} />);

    assert.match(html, /type="file"/);
    assert.match(html, /accept="\.txt,\.md"/);
  });

  it('extracts the selected Electron file path', () => {
    const file = { path: '/tmp/guide.md' } as File & { path?: string };

    assert.equal(getSelectedImportPath(file), '/tmp/guide.md');
    assert.equal(getSelectedImportPath(undefined), null);
  });

  it('forwards the selected file path to the import callback', async () => {
    const onImport = vi.fn(async () => {});

    await handleImportSelection({ path: '/tmp/guide.md' } as File & { path?: string }, onImport);

    assert.deepEqual(onImport.mock.calls, [['/tmp/guide.md']]);
  });
});
