import { getJwtToken } from '../../auth';
import { REACT_APP_API_URL } from '../../config';
import type { TravelChatCatalog, TravelChatContext, TravelChatErrorCode, TravelChatInput, TravelChatMessage, TravelChatPhase, TravelChatReply, TravelChatSearch, TravelChatTurn } from '../../types/ai';

export const travelChatStorageKey = 'aurora.travelChat';
export const chatHistoryStorageKey = (memberId: string = ''): string =>
  `${travelChatStorageKey}.${/^[a-f0-9]{24}$/i.test(memberId) ? 'member.' + memberId.toLowerCase() : 'guest'}`;
const guestKey = 'aurora.travelChat.guest';
const requestTimeoutMs = 75000;

const errorMessages: Record<TravelChatErrorCode, string> = {
  AI_BUSY: 'travelChat.serviceBusy',
  AI_TIMEOUT: 'travelChat.timeout',
  AI_CONFIGURATION: 'travelChat.notConfigured',
  AI_AUTHENTICATION: 'travelChat.authenticationError',
  AI_CATALOG_UNAVAILABLE: 'travelChat.catalogUnavailable',
  AI_INTERRUPTED: 'travelChat.interrupted',
  AI_UNAVAILABLE: 'travelChat.unavailable',
};

export class ChatLimitError extends Error {
  constructor(readonly resetAt: number) { super('rate-limit'); }
}

export class ChatRequestError extends Error {
  constructor(readonly code: TravelChatErrorCode) { super(code); }
}

export const chatErrorMessage = (failure: unknown): string =>
  errorMessages[failure instanceof ChatRequestError ? failure.code : 'AI_UNAVAILABLE'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

function responseError(code: unknown): ChatRequestError {
  return new ChatRequestError(typeof code === 'string' && Object.prototype.hasOwnProperty.call(errorMessages, code)
    ? code as TravelChatErrorCode : 'AI_UNAVAILABLE');
}

function limitError(value: unknown, retryAfter?: string | null): ChatLimitError {
  const resetAt = typeof value === 'string' ? Date.parse(value) : NaN;
  const seconds = retryAfter?.trim() ? Number(retryAfter) : NaN;
  const headerReset = Number.isFinite(seconds) ? Date.now() + seconds * 1000 : Date.parse(retryAfter ?? '');
  return new ChatLimitError(Number.isFinite(resetAt) ? resetAt : Number.isFinite(headerReset) ? headerReset : Date.now() + 60000);
}

/** Persist only public catalog references and filter fields, never arbitrary storage data. */
export function readChatContext(value: unknown): TravelChatContext | undefined {
  if (!isRecord(value)) return;
  const context: TravelChatContext = { searches: [], references: [] };
  const isKind = (kind: unknown): kind is TravelChatSearch['kind'] => kind === 'hotel' || kind === 'tour' || kind === 'destination';
  if (Array.isArray(value.references)) for (const item of value.references.slice(0, 20)) {
    if (isRecord(item) && isKind(item.kind) && typeof item.id === 'string' && /^[a-f0-9]{24}$/i.test(item.id)) context.references.push({ kind: item.kind, id: item.id });
  }
  if (Array.isArray(value.searches)) for (const item of value.searches.slice(-6)) {
    if (!isRecord(item) || !isKind(item.kind)) continue;
    const search: Record<string, unknown> = { kind: item.kind };
    for (const key of ['destinationId', 'listingId', 'city', 'country', 'query', 'sort', 'sortByPrice', 'checkIn', 'checkOut', 'startDate', 'endDate']) {
      if (typeof item[key] === 'string' && item[key].length <= 100) search[key] = item[key];
    }
    for (const key of ['page', 'limit', 'guests', 'minPrice', 'maxPrice', 'bedrooms']) {
      if (typeof item[key] === 'number' && Number.isFinite(item[key]) && item[key] >= 0) search[key] = item[key];
    }
    if (typeof item.allCities === 'boolean') search.allCities = item.allCities;
    if (Array.isArray(item.amenities)) search.amenities = item.amenities.filter((entry): entry is string => typeof entry === 'string' && entry.length <= 50).slice(0, 20);
    context.searches.push(search as unknown as TravelChatSearch);
  }
  return context;
}

export function readChatHistory(storageKey: string = travelChatStorageKey): TravelChatMessage[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(value) || value.length % 2) return [];
    const recent: unknown[] = value.slice(-40);
    return recent.every((message): message is TravelChatMessage =>
      isRecord(message) && (message.role === 'user' || message.role === 'assistant') &&
      typeof message.text === 'string' && !!message.text.trim()
    ) && recent.every((message, index) => message.role === (index % 2 ? 'assistant' : 'user')) ? recent : [];
  } catch { return []; }
}

/** Incomplete replies stay visible but do not become completed model context. */
export function completedChatHistory(messages: TravelChatMessage[]): TravelChatTurn[] {
  const history: TravelChatTurn[] = [];
  for (let index = 0; index + 1 < messages.length; index += 2) {
    const user = messages[index], assistant = messages[index + 1];
    if (user.role !== 'user' || assistant.role !== 'assistant' || assistant.interrupted || !user.text.trim() || !assistant.text.trim()) continue;
    history.push({ role: 'user', text: user.text.slice(0, 2000) }, { role: 'assistant', text: assistant.text.slice(0, 8000) });
  }
  let recent = history.slice(-40);
  while (recent.length > 2 && new TextEncoder().encode(JSON.stringify(recent)).byteLength > 48000) recent = recent.slice(2);
  return recent;
}

export async function streamMessage(
  body: TravelChatInput,
  signal: AbortSignal,
  onDelta: (text: string) => void,
  onPhase?: (phase: TravelChatPhase) => void,
  onCatalog?: (catalog: TravelChatCatalog) => void,
): Promise<TravelChatReply> {
  signal.throwIfAborted();
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  signal.addEventListener('abort', abort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, requestTimeoutMs);

  try {
    const auth = getJwtToken();
    let guestToken: string | null = null;
    try { guestToken = localStorage.getItem(guestKey); } catch {}
    const response = await fetch(REACT_APP_API_URL.replace(/\/$/, '') + '/ai/chat/stream', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) },
      body: JSON.stringify({ ...body, context: readChatContext(body.context), timeZone: body.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone, guestToken }), signal: controller.signal,
    });
    if (!response.ok) {
      const error: unknown = await response.json().catch(() => null);
      if (response.status === 429) throw limitError(isRecord(error) ? error.resetAt : undefined, response.headers.get('Retry-After'));
      if (response.status === 401 || response.status === 403) throw new ChatRequestError('AI_AUTHENTICATION');
      throw responseError(isRecord(error) ? error.code : undefined);
    }
    if (!response.body) throw new ChatRequestError('AI_UNAVAILABLE');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let reply: TravelChatReply | undefined;
    const consume = (frame: string) => {
      const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
      if (!data || data === '[DONE]') return;
      const event: unknown = JSON.parse(data);
      if (!isRecord(event)) return;
      if (event.type === 'delta' && typeof event.text === 'string') onDelta(event.text);
      if (event.type === 'session' && typeof event.guestToken === 'string') {
        try { localStorage.setItem(guestKey, event.guestToken); } catch {}
      }
      if (event.type === 'status' && (event.phase === 'checking' || event.phase === 'searching' || event.phase === 'answering')) onPhase?.(event.phase);
      if (event.type === 'catalog' && Array.isArray(event.cards)) onCatalog?.({
        cards: event.cards.filter(card => isRecord(card) && (card.kind === 'hotel' || card.kind === 'tour' || card.kind === 'destination') && typeof card.id === 'string' && /^[a-f0-9]{24}$/i.test(card.id) && typeof card.name === 'string') as TravelChatReply['cards'],
        context: readChatContext(event.context),
        hotelCity: typeof event.hotelCity === 'string' || event.hotelCity === null ? event.hotelCity : undefined,
      });
      if (event.type === 'limit') throw limitError(event.resetAt);
      if (event.type === 'error') throw responseError(event.code);
      if (event.type === 'done' && typeof event.message === 'string' && event.message.trim()) {
        reply = { message: event.message, cards: Array.isArray(event.cards) ? event.cards as TravelChatReply['cards'] : undefined,
          hotelCity: typeof event.hotelCity === 'string' || event.hotelCity === null ? event.hotelCity : undefined,
          context: readChatContext(event.context) };
      }
    };
    try {
      while (!reply) {
        const chunk = await reader.read();
        buffer += chunk.done ? decoder.decode() : decoder.decode(chunk.value, { stream: true });
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? '';
        for (const frame of frames) { consume(frame); if (reply) break; }
        if (chunk.done) { if (!reply && buffer.trim()) consume(buffer); break; }
      }
    } finally { await reader.cancel().catch(() => undefined); }
    if (!reply) throw new ChatRequestError('AI_INTERRUPTED');
    return reply;
  } catch (failure) {
    if (signal.aborted) throw failure;
    if (timedOut) throw new ChatRequestError('AI_TIMEOUT');
    if (failure instanceof ChatLimitError || failure instanceof ChatRequestError) throw failure;
    throw new ChatRequestError('AI_INTERRUPTED');
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
