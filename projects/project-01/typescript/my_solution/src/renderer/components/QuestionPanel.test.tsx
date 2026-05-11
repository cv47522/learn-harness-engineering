import { describe, expect, it, vi } from 'vitest';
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

    expect(html).toContain('<input');
    expect(html).toContain('Ask about the selected documents...');
    expect(html).toContain('>Ask<');
  });

  it('submits trimmed questions through the provided ask callback', async () => {
    const onAsk = vi.fn(async () => {});

    const submitted = await submitQuestion({
      question: '  What changed?  ',
      isAsking: false,
      onAsk,
    });

    expect(submitted).toBe(true);
    expect(onAsk).toHaveBeenCalledWith('What changed?');
  });

  it('does not submit empty questions or concurrent requests', async () => {
    const onAsk = vi.fn(async () => {});

    expect(
      await submitQuestion({ question: '   ', isAsking: false, onAsk })
    ).toBe(false);
    expect(
      await submitQuestion({ question: 'What changed?', isAsking: true, onAsk })
    ).toBe(false);
    expect(onAsk).not.toHaveBeenCalled();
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

    expect(inFlight.current).toBe(true);

    const secondSubmit = await submitQuestion({
      question: 'What changed again?',
      isAsking: false,
      onAsk,
      inFlight,
    });

    expect(secondSubmit).toBe(false);
    expect(onAsk).toHaveBeenCalledTimes(1);

    resolveFirstAsk();

    await expect(firstSubmit).resolves.toBe(true);
    expect(inFlight.current).toBe(false);
  });
});
