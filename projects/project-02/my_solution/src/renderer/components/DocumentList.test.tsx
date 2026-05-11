import assert from 'node:assert/strict';
import { describe, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DocumentList } from './DocumentList';

describe('DocumentList', () => {
  it('renders the empty-state message when no documents exist', () => {
    const html = renderToStaticMarkup(
      <DocumentList documents={[]} onSelect={() => {}} selectedId={null} />
    );

    assert.match(html, /No documents imported yet\./);
    assert.match(html, /Import a file or refresh the workspace to load documents\./);
  });

  it('renders one button per document when data is present', () => {
    const html = renderToStaticMarkup(
      <DocumentList
        documents={[
          {
            id: 'doc-1',
            title: 'Guide',
            filename: 'guide.md',
            importedAt: '2026-05-08T00:00:00.000Z',
            size: 1024,
            status: 'indexed',
          },
          {
            id: 'doc-2',
            title: 'Notes',
            filename: 'notes.txt',
            importedAt: '2026-05-08T00:00:00.000Z',
            size: 2048,
            status: 'imported',
          },
        ]}
        onSelect={() => {}}
        selectedId="doc-1"
      />
    );

    assert.equal(html.match(/<button/g)?.length, 2);
    assert.match(html, /Guide/);
    assert.match(html, /Notes/);
  });
});
