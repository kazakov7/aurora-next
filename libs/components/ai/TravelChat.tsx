import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AutoAwesome, ChatBubbleOutline, Close, RestartAlt, Send, StopCircleOutlined } from '@mui/icons-material';
import { getJwtToken } from '../../auth';
import { getImageUrl, REACT_APP_API_URL } from '../../config';
import { useI18n } from '../../i18n';

type Card = {
  kind: 'hotel' | 'tour' | 'destination';
  id: string;
  name: string;
  city?: string;
  country?: string;
  nightlyPrice?: number;
  price?: number;
  currency?: string;
  image?: string;
  description?: string;
  address?: string;
  maxGuests?: number;
  start?: string;
  end?: string;
  remainingSeats?: number;
};
type Message = { role: 'user' | 'assistant'; text: string; cards?: Card[]; hotelCity?: string | null };
type Reply = { message: string; cards?: Card[]; hotelCity?: string | null };
const storageKey = 'aurora.travelChat';
const guestKey = 'aurora.travelChat.guest';

class ChatLimitError extends Error {
  constructor(readonly resetAt: number) { super('rate-limit'); }
}

function limitError(value: unknown) {
  const resetAt = typeof value === 'string' ? Date.parse(value) : NaN;
  return new ChatLimitError(Number.isFinite(resetAt) ? resetAt : Date.now() + 60000);
}
const detailPath = { hotel: '/property/detail', tour: '/tour/detail', destination: '/destination/detail' };

function readHistory(): Message[] {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(value) || value.length % 2) return [];
    const recent = value.slice(-40);
    return recent.every((message, index) =>
      message?.role === (index % 2 ? 'assistant' : 'user') && typeof message.text === 'string'
    ) ? recent : [];
  } catch {
    return [];
  }
}

async function streamMessage(body: object, signal: AbortSignal, onDelta: (text: string) => void): Promise<Reply> {
  const auth = getJwtToken();
  let guestToken: string | null = null;
  try { guestToken = localStorage.getItem(guestKey); } catch {}
  const response = await fetch(REACT_APP_API_URL.replace(/\/$/, '') + '/ai/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) },
    body: JSON.stringify({ ...body, guestToken }),
    signal,
  });
  if (response.status === 429) throw limitError((await response.json().catch(() => null))?.resetAt);
  if (!response.ok || !response.body) throw new Error('unavailable');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let reply: Reply | undefined;
  try {
    while (true) {
      const chunk = await reader.read();
      buffer += decoder.decode(chunk.value, { stream: !chunk.done });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? '';
      for (const frame of frames) {
        const data = frame.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
        if (!data) continue;
        const event = JSON.parse(data);
        if (event.type === 'delta' && typeof event.text === 'string') onDelta(event.text);
        if (event.type === 'session' && typeof event.guestToken === 'string') {
          try { localStorage.setItem(guestKey, event.guestToken); } catch {}
        }
        if (event.type === 'limit') throw limitError(event.resetAt);
        if (event.type === 'error') throw new Error('unavailable');
        if (event.type === 'done' && typeof event.message === 'string') reply = event;
      }
      if (chunk.done) break;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  if (!reply) throw new Error('unavailable');
  return reply;
}

export default function TravelChat() {
  const { t, locale, formatDate } = useI18n();
  const { pathname } = useRouter();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resetAt, setResetAt] = useState<number | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const widget = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const feed = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(readHistory());
    const sync = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      activeRequest.current?.abort();
      setMessages(readHistory());
    };
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      activeRequest.current?.abort();
    };
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    const element = widget.current;
    if (!element) return;
    const resize = () => {
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      element.style.setProperty('--chat-keyboard', inset + 'px');
      element.style.setProperty('--chat-visual-height', viewport.height + 'px');
      element.dataset.keyboard = String(inset >= 100);
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
      element.style.removeProperty('--chat-keyboard');
      element.style.removeProperty('--chat-visual-height');
      delete element.dataset.keyboard;
    };
  }, [open]);

  useEffect(() => { if (open) dismiss.current?.focus(); }, [open]);
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [open, messages, pending, busy]);

  useEffect(() => {
    if (resetAt === null) return;
    const timer = window.setTimeout(() => setResetAt(null), Math.max(0, resetAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [resetAt]);

  function close() {
    setOpen(false);
    launcher.current?.focus();
  }

  function updateHistory(next: Message[]) {
    const recent = next.slice(-40);
    setMessages(recent);
    try {
      if (recent.length) localStorage.setItem(storageKey, JSON.stringify(recent));
      else localStorage.removeItem(storageKey);
    } catch {
      setError(t('travelChat.storageError'));
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (!message || activeRequest.current || (resetAt !== null && resetAt > Date.now())) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setError('');
    setPending('');
    try {
      const history = messages.slice(-12).map(({ role, text }) => ({ role, text: text.slice(0, role === 'user' ? 2000 : 8000) }));
      const hotelCity = messages.slice().reverse().find(turn => turn.hotelCity !== undefined)?.hotelCity;
      const reply = await streamMessage({ message, history, hotelCity, locale }, controller.signal, delta =>
        setPending(current => current + delta)
      );
      if (controller.signal.aborted) return;
      updateHistory([...messages, { role: 'user', text: message }, {
        role: 'assistant', text: reply.message, cards: reply.cards, hotelCity: reply.hotelCity,
      }]);
      setInput('');
    } catch (failure) {
      if (!controller.signal.aborted) {
        if (failure instanceof ChatLimitError) setResetAt(failure.resetAt);
        else setError(t('travelChat.unavailable'));
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setBusy(false);
        setPending('');
      }
    }
  }

  if (pathname.startsWith('/_admin')) return null;

  return (
    <div className="aurora-travel-chat" ref={widget}>
      {open && <section aria-labelledby="aurora-chat-title" className="aurora-travel-chat__panel"
        onKeyDown={event => {
          if (event.key === 'Escape') { event.stopPropagation(); close(); }
        }}>
        <header className="aurora-travel-chat__header">
          <span className="aurora-travel-chat__mark"><AutoAwesome fontSize="small" /></span>
          <h2 id="aurora-chat-title">Aurora AI</h2>
          <button type="button" title={t('travelChat.reset')} aria-label={t('travelChat.reset')} disabled={busy || !messages.length}
            onClick={() => { setError(''); setInput(''); updateHistory([]); }}><RestartAlt fontSize="small" /></button>
          <button type="button" ref={dismiss} aria-label={t('travelChat.close')} onClick={close}><Close fontSize="small" /></button>
        </header>
        <div className="aurora-travel-chat__feed" ref={feed} role="log" aria-label={t('travelChat.conversation')}>
          {!messages.length && !busy && <p className="aurora-travel-chat__bubble">{t('travelChat.welcome')}</p>}
          {messages.map((item, index) => (
            <div key={index} className={'aurora-travel-chat__bubble' + (item.role === 'user' ? ' aurora-travel-chat__bubble--user' : '')}>
              {item.text}
              {Array.isArray(item.cards) && item.cards.filter(card =>
                card && Object.prototype.hasOwnProperty.call(detailPath, card.kind) && /^[a-f0-9]{24}$/i.test(card.id) && typeof card.name === 'string'
              ).map(card => {
                const price = card.nightlyPrice ?? card.price;
                const amount = typeof price === 'number' && Number.isFinite(price)
                  ? new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(price)
                  : '';
                const image = typeof card.image === 'string' && /^(https?:\/\/|\/(?!\/)|uploads\/)/i.test(card.image)
                  ? getImageUrl(card.image.startsWith('/uploads/') ? card.image.slice(1) : card.image)
                  : '';
                const dateRange = [card.start, card.end].map(date => date && formatDate(date)).filter(Boolean).join(' – ');
                const details = [
                  card.address,
                  card.kind === 'hotel' && typeof card.maxGuests === 'number' && t('travelChat.guests', { count: card.maxGuests }),
                  card.kind === 'tour' && dateRange,
                  card.kind === 'tour' && Number.isFinite(card.remainingSeats) && t('travelChat.seats', { count: card.remainingSeats }),
                ].filter(Boolean).join(' · ');
                return <Link key={card.kind + card.id} className="aurora-travel-chat__card" onClick={close}
                  href={{ pathname: detailPath[card.kind], query: { id: card.id } }}>
                  {image && <img src={image} alt="" loading="lazy" referrerPolicy="no-referrer"
                    onError={event => { event.currentTarget.hidden = true; }} />}
                  <div className="aurora-travel-chat__card-body">
                    <strong>{card.name}</strong>
                    {card.city || card.country ? <span>{card.city || card.country}</span> : null}
                    {amount && <b>{card.kind === 'hotel' ? t('travelChat.perNight', { price: amount }) : amount}</b>}
                    {details && <span>{details}</span>}
                    {card.description && <span className="aurora-travel-chat__card-description">{card.description}</span>}
                    <span className="aurora-travel-chat__card-link">{t('travelChat.viewDetails')} →</span>
                  </div>
                </Link>;
              })}
            </div>
          ))}
          {busy && <>
            <div className="aurora-travel-chat__bubble aurora-travel-chat__bubble--user">{input}</div>
            <div className="aurora-travel-chat__bubble">{pending || t('travelChat.waiting')}</div>
          </>}
        </div>
        {resetAt !== null && <p role="status" className="aurora-travel-chat__error">
          {t('travelChat.limitReset', { time: formatDate(new Date(resetAt), { dateStyle: 'short', timeStyle: 'short' }) })}
        </p>}
        {error && <p role="alert" className="aurora-travel-chat__error">{error}</p>}
        <form className="aurora-travel-chat__form" onSubmit={send}>
          <textarea aria-label={t('travelChat.placeholder')} placeholder={t('travelChat.placeholder')} rows={2}
            maxLength={2000} value={input} disabled={busy} onChange={event => setInput(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                event.preventDefault(); event.currentTarget.form?.requestSubmit();
              }
            }} />
          {busy
            ? <button type="button" aria-label={t('travelChat.stop')} onClick={() => activeRequest.current?.abort()}><StopCircleOutlined fontSize="small" /></button>
            : <button type="submit" aria-label={t('travelChat.send')} disabled={!input.trim() || resetAt !== null}><Send fontSize="small" /></button>}
        </form>
      </section>}
      <button type="button" ref={launcher} className="aurora-travel-chat__launcher" aria-expanded={open}
        aria-label={t(open ? 'travelChat.close' : 'travelChat.open')} onClick={() => open ? close() : setOpen(true)}>
        {open ? <Close /> : <ChatBubbleOutline />}
      </button>
    </div>
  );
}
