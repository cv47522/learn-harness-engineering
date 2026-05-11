import assert from 'node:assert/strict';
import { describe, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QuestionPanel } from './QuestionPanel';
import { submitQuestion } from './QuestionPanel';

describe('QuestionPanel', () => {
  it('renders a text input and an Ask button', () => {
    const html = renderToStaticMarkup(
      <QuestionPanel
        onAsk={async () => {}}
        response={null}
        history={[]}
        isAsking={false}
        onSelectCitation={() => {}}
        message={null}
      />
    );

    assert.match(html, /<input/);
    assert.match(html, /Ask about the selected documents\.\.\./);
    assert.match(html, />Ask</);
  });

  it('submits trimmed questions through the provided ask callback', async () => {
    const onAsk = vi.fn(async () => {});

    const submitted = await submitQuestion({
      question: '  What changed?  ',
      isAsking: false,
      onAsk,
    });

    assert.equal(submitted, true);
    assert.deepEqual(onAsk.mock.calls, [['What changed?']]);
  });

  it('does not submit empty questions or concurrent requests', async () => {
    const onAsk = vi.fn(async () => {});

    assert.equal(await submitQuestion({ question: '   ', isAsking: false, onAsk }), false);
    assert.equal(
      await submitQuestion({ question: 'What changed?', isAsking: true, onAsk }),
      false
    );
    assert.equal(onAsk.mock.calls.length, 0);
  });

  it('rejects overlapping submissions before the parent rerenders', async () => {
    let resolveFirstAsk = () => {};
    const firstAsk = new Promise<void>(resolve => {
      resolveFirstAsk = resolve;
    });
    const onAsk = vi.fn(() => firstAsk);
    const inFlight = { current: false };

    const firstSubmit = submitQuestion({
      question: 'What changed?',
      isAsking: false,
      onAsk,
      inFlight,
    });

    assert.equal(inFlight.current, true);

    const secondSubmit = await submitQuestion({
      question: 'What changed again?',
      isAsking: false,
      onAsk,
      inFlight,
    });

    assert.equal(secondSubmit, false);
    assert.equal(onAsk.mock.calls.length, 1);

    resolveFirstAsk();

    assert.equal(await firstSubmit, true);
    assert.equal(inFlight.current, false);
  });
});
