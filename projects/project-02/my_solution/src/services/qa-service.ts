import { QAResponse, QAHistory, Citation } from '../shared/types';
import { PersistenceService } from './persistence-service';
import { IndexingService } from './indexing-service';

const QA_HISTORY_FILE = 'qa-history.json';
const NO_MATCH_ANSWER = 'No relevant passage was found in the indexed documents.';
const STOP_WORDS = new Set([
  'about',
  'after',
  'also',
  'and',
  'are',
  'but',
  'for',
  'from',
  'has',
  'how',
  'into',
  'the',
  'this',
  'that',
  'what',
  'when',
  'where',
  'which',
  'with',
]);

export class QaService {
  private persistence: PersistenceService;
  private indexingService: IndexingService;

  constructor(persistence: PersistenceService, indexingService?: IndexingService) {
    this.persistence = persistence;
    this.indexingService = indexingService ?? new IndexingService(persistence);
  }

  /** Ask a question and get a grounded answer with citations. */
  async ask(question: string): Promise<QAResponse> {
    const chunks = this.indexingService.getAllChunks();
    const queryTokens = tokenize(question);
    const relevant = chunks
      .map(chunk => {
        const contentTokens = tokenize(chunk.content);
        const score = [...queryTokens].filter(token => contentTokens.has(token)).length;
        return { chunk, score };
      })
      .filter(result => result.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const docs =
      this.persistence.readJson<Array<{ id: string; title: string }>>('documents-meta.json') ?? [];
    const citations = relevant.map(({ chunk }) => {
      const doc = docs.find(d => d.id === chunk.documentId);
      return {
        documentId: chunk.documentId,
        documentTitle: doc?.title ?? 'Unknown Document',
        chunkIndex: chunk.index,
        excerpt: normalizeWhitespace(chunk.content).substring(0, 200),
      };
    });

    const response =
      relevant.length === 0
        ? this.buildNoMatchResponse()
        : this.buildGroundedResponse(
            relevant.map(({ chunk }) => normalizeWhitespace(chunk.content)),
            citations
          );

    this.saveToHistory(question, response);

    return response;
  }

  /** Get the Q&A history. */
  getHistory(): QAHistory[] {
    return this.persistence.readJson<QAHistory[]>(QA_HISTORY_FILE) ?? [];
  }

  private buildNoMatchResponse(): QAResponse {
    return {
      answer: NO_MATCH_ANSWER,
      citations: [],
      confidence: 0,
      timestamp: new Date().toISOString(),
    };
  }

  private buildGroundedResponse(answerParts: string[], citations: Citation[]): QAResponse {
    return {
      answer: answerParts.join('\n\n'),
      citations,
      confidence: Math.min(0.95, 0.6 + citations.length * 0.15),
      timestamp: new Date().toISOString(),
    };
  }

  private saveToHistory(question: string, response: QAResponse): void {
    const history = this.getHistory();
    history.push({ question, response });
    this.persistence.writeJson(QA_HISTORY_FILE, history);
  }
}

function tokenize(text: string): Set<string> {
  const matches = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return new Set(matches.filter(token => token.length > 2 && !STOP_WORDS.has(token)));
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
