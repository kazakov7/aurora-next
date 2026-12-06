import { useEffect, useRef, useState } from 'react';
import type { NextPage } from 'next';
import Link from 'next/link';
import Head from 'next/head';
import { useI18n } from '../../libs/i18n';
import useAuthSession from '../../libs/hooks/useAuthSession';
import { useReactiveVar } from '@apollo/client';
import { userVar } from '../../apollo/store';
import { Box, Button, TextField, Typography, Paper, Stack } from '@mui/material';
import { getJwtToken } from '../../libs/auth';

type Listing = { kind: 'hotel' | 'tour' | 'destination'; id: string; name: string; city?: string; country?: string; price?: number; nightlyPrice?: number; currency?: string };
type Message = { role: 'user' | 'assistant'; text: string; cards?: Listing[]; mode?: string };
const fence = String.fromCharCode(96).repeat(3);
function MessageText({ text }: { text: string }) {
  // Render a safe Markdown subset as React text, never raw HTML.
  const inline = (line: string) => line.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part);
  return <Box sx={{ overflowWrap: 'anywhere' }}>{text.split(fence).map((chunk, i) => i % 2 ? <Box key={i} component="pre" sx={{ whiteSpace: 'pre-wrap', bgcolor: 'background.paper', p: 1, borderRadius: 1 }}>{chunk}</Box> : <Box key={i}>{chunk.split('\n').map((line, j) => {
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    return <Typography component="div" key={j} sx={{ whiteSpace: 'pre-wrap', minHeight: line ? undefined : '0.6em', fontWeight: heading ? 700 : undefined, mt: heading ? 1 : 0 }}>{inline(heading ? heading[1] : line.replace(/^[-*]\s+/, '• '))}</Typography>;
  })}</Box>)}</Box>;
}
function ListingCards({ cards }: { cards: Listing[] }) {
  return <Stack spacing={1} sx={{ mt: 1 }}>{cards.filter(card => ['hotel', 'tour', 'destination'].includes(card.kind) && /^[a-f0-9]{24}$/i.test(card.id)).map(card => <Paper key={card.kind + card.id} variant="outlined" sx={{ p: 1.5 }}>
    <Typography fontWeight={700}>{card.name}</Typography>
    <Typography variant="caption">{card.city || card.country || card.kind}</Typography>
    {typeof card.nightlyPrice === 'number' && <Typography>{card.currency} {card.nightlyPrice} / night</Typography>}
    {typeof card.price === 'number' && <Typography>{card.currency} {card.price}</Typography>}
    <Link href={{ pathname: '/' + (card.kind === 'hotel' ? 'property' : card.kind) + '/detail', query: { id: card.id } }}>View on Aurora</Link>
  </Paper>)}</Stack>;
}
type Conversation = { _id: string; title: string };
const endpoint = (process.env.NEXT_PUBLIC_AURORA_GRAPHQL_URL || process.env.REACT_APP_API_GRAPHQL_URL || 'http://localhost:3007/graphql').replace(/\/graphql\/?$/, '') + '/ai';
async function api(path: string, token: string, method = 'GET', body?: object, signal?: AbortSignal) {
  if (!token) throw new Error('Please sign in to Aurora first.');
  const res = await fetch(endpoint + path, { method, signal, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (!res.ok) throw new Error('Aurora AI request failed (' + res.status + ').');
  return res.json();
}
const labels = {
  en: { home: 'Aurora home', newChat: 'New chat', history: 'Chat history', prompt: 'Where would you like to travel?', ask: 'Ask Aurora AI', send: 'Send', stop: 'Stop', rename: 'Rename', remove: 'Delete', copy: 'Copy', title: 'Conversation title', signIn: 'Please sign in to Aurora first.', loading: 'Loading…', mock: 'Mock mode — not live AI', live: 'Powered by Gemini · availability must be confirmed at checkout', idle: 'Your travel companion', memory: 'Optional travel preferences', memoryHint: 'Saved preferences and recent chat messages are sent to Gemini in live mode. Do not include sensitive information.', save: 'Save preferences', clear: 'Clear memory', confirm: 'Delete this conversation?', you: 'You' },
  uz: { home: 'Aurora bosh sahifa', newChat: 'Yangi suhbat', history: 'Suhbatlar tarixi', prompt: 'Qayerga sayohat qilmoqchisiz?', ask: 'Aurora AI’dan so‘rang', send: 'Yuborish', stop: 'To‘xtatish', rename: 'Nomlash', remove: 'O‘chirish', copy: 'Nusxalash', title: 'Suhbat nomi', signIn: 'Avval Aurora hisobingizga kiring.', loading: 'Yuklanmoqda…', mock: 'Test rejimi — haqiqiy AI emas', live: 'Gemini asosida · bandlikni checkoutda tekshiring', idle: 'Sayohat yordamchingiz', memory: 'Ixtiyoriy sayohat istaklari', memoryHint: 'Saqlangan istaklar va oxirgi xabarlar jonli rejimda Gemini’ga yuboriladi. Maxfiy ma’lumot kiritmang.', save: 'Saqlash', clear: 'Xotirani tozalash', confirm: 'Suhbatni o‘chirasizmi?', you: 'Siz' },
  ko: { home: 'Aurora 홈', newChat: '새 채팅', history: '채팅 기록', prompt: '어디로 여행하고 싶으세요?', ask: 'Aurora AI에게 질문하기', send: '보내기', stop: '중지', rename: '이름 변경', remove: '삭제', copy: '복사', title: '채팅 제목', signIn: '먼저 Aurora에 로그인하세요.', loading: '로딩 중…', mock: '테스트 모드 — 실제 AI가 아닙니다', live: 'Gemini 기반 · 결제 전에 예약 가능 여부 확인', idle: '여행 도우미', memory: '선택 사항: 여행 선호도', memoryHint: '실제 모드에서는 저장된 선호도와 최근 채팅이 Gemini로 전송됩니다. 민감한 정보는 입력하지 마세요.', save: '저장', clear: '메모리 삭제', confirm: '이 채팅을 삭제하시겠습니까?', you: '나' },
};
async function streamChat(token: string, body: object, signal: AbortSignal, onDelta: (text: string) => void) {
  const res = await fetch(endpoint + '/chat/stream', { method: 'POST', signal, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok || !res.body) throw new Error('Aurora AI request failed (' + res.status + ').');
  const reader = res.body.getReader(), decoder = new TextDecoder();
  let buffer = '', result: { conversationId: string; message: string; mode: string; cards?: Listing[] } | undefined;
  const consume = (frame: string) => {
    const payload = frame.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
    if (!payload) return;
    const event = JSON.parse(payload);
    if (event.type === 'delta' && typeof event.text === 'string') onDelta(event.text);
    if (event.type === 'error') throw new Error(event.message);
    if (event.type === 'done') result = event;
  };
  try {
    while (true) {
      const chunk = await reader.read();
      buffer += chunk.done ? decoder.decode() : decoder.decode(chunk.value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/); buffer = frames.pop() ?? '';
      for (const frame of frames) consume(frame);
      if (chunk.done) { if (buffer.trim()) consume(buffer); break; }
    }
  } finally { await reader.cancel().catch(() => undefined); }
  if (!result) throw new Error('Response interrupted. Reload history before retrying.');
  return result;
}
const AuroraAi: NextPage = () => {
  const { locale } = useI18n();
  const authChecked = useAuthSession();
  const t = labels[locale === 'ko' ? 'ko' : locale === 'uz' ? 'uz' : 'en'];
  const member = useReactiveVar(userVar);
  const [pending, setPending] = useState('');
  const [preferences, setPreferences] = useState('');
  const [token, setToken] = useState('');
  const [items, setItems] = useState<Conversation[]>([]);
  const [id, setId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('');
  const [title, setTitle] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const sync = () => setToken(getJwtToken());
    sync(); window.addEventListener('storage', sync); window.addEventListener('focus', sync);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('focus', sync); request.current?.abort(); };
  }, [member._id, authChecked]);
  useEffect(() => {
    request.current?.abort(); request.current = null;
    setItems([]); setId(null); setMessages([]); setBusy(false); setInput(''); setError(''); setMode(''); setTitle(''); setPending(''); setPreferences('');
    const c = new AbortController();
    if (token) api('/conversations', token, 'GET', undefined, c.signal).then(rows => { if (!c.signal.aborted && getJwtToken() === token) setItems(rows); }).catch(e => { if (!c.signal.aborted) setError(e.message); });
    if (token) api('/status', token, 'GET', undefined, c.signal).then(data => { if (!c.signal.aborted && getJwtToken() === token) setMode(data.mode); }).catch(() => undefined);
    if (token) api('/memory', token, 'GET', undefined, c.signal).then(data => { if (!c.signal.aborted && getJwtToken() === token) setPreferences(data.preferences); }).catch(() => undefined);
    return () => c.abort();
  }, [token]);
  async function run(action: (signal: AbortSignal) => Promise<void>) {
    if (request.current) return;
    const c = new AbortController(); request.current = c; setBusy(true); setError('');
    try { await action(c.signal); }
    catch (e) { if (!c.signal.aborted) setError(e instanceof Error ? e.message : 'Request failed'); }
    finally { if (request.current === c) { request.current = null; setBusy(false); setPending(''); } }
  }
  const valid = (signal: AbortSignal) => !signal.aborted && getJwtToken() === token;
  async function refresh(signal: AbortSignal) {
    const rows = await api('/conversations', token, 'GET', undefined, signal);
    if (valid(signal)) setItems(rows);
  }
  function reset() { setId(null); setMessages([]); setTitle(''); setInput(''); setError(''); }
  function open(row: Conversation) { void run(async signal => {
    const data = await api('/conversations/' + row._id, token, 'GET', undefined, signal);
    if (valid(signal)) { setId(row._id); setTitle(data.title); setMessages(data.messages); setInput(''); }
  }); }
  function send() { const message = input.trim(); if (!message) return; void run(async signal => {
    setPending('');
    const data = await streamChat(token, { message, conversationId: id }, signal, text => { if (valid(signal)) setPending(old => old + text); });
    if (!valid(signal)) return;
    setId(data.conversationId); setMode(data.mode); setInput(''); setPending('');
    if (!id) setTitle(message.slice(0, 100));
    setMessages(old => [...old, { role: 'user', text: message }, { role: 'assistant', text: data.message, cards: data.cards, mode: data.mode }]);
    await refresh(signal);
  }); }
  function regenerate() { if (!id || messages.length < 2) return; void run(async signal => {
    setPending('');
    const data = await streamChat(token, { conversationId: id, regenerate: true }, signal, text => { if (valid(signal)) setPending(old => old + text); });
    if (!valid(signal)) return;
    setMessages(old => [...old.slice(0, -1), { role: 'assistant', text: data.message, cards: data.cards, mode: data.mode }]);
    setMode(data.mode); setPending(''); await refresh(signal);
  }); }
  function rename() { if (!id || !title.trim()) return; void run(async signal => {
    await api('/conversations/' + id, token, 'PATCH', { title }, signal); await refresh(signal);
  }); }
  function remove() { if (!id || !window.confirm(t.confirm)) return; void run(async signal => {
    await api('/conversations/' + id, token, 'DELETE', undefined, signal); if (valid(signal)) reset(); await refresh(signal);
  }); }
  function saveMemory(value: string) { void run(async signal => {
    const data = await api('/memory', token, 'PATCH', { preferences: value }, signal);
    if (valid(signal)) setPreferences(data.preferences);
  }); }
  return <Box sx={{ minHeight: '100vh', p: { xs: 2, md: 4 }, bgcolor: 'background.default' }}>
    <Head><title>Aurora AI</title></Head>
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Paper variant="outlined" sx={{ p: 2, width: { xs: '100%', md: 260 }, flexShrink: 0 }}>
        <Stack spacing={1}><Link href="/">{t.home}</Link><Button variant="contained" disabled={busy} onClick={reset}>{t.newChat}</Button>
          <Typography variant="subtitle2">{t.history}</Typography>
          <Box sx={{ maxHeight: 400, overflow: 'auto' }}>{items.map(row => <Button fullWidth key={row._id} disabled={busy} onClick={() => open(row)} variant={id === row._id ? 'outlined' : 'text'} sx={{ justifyContent: 'flex-start', overflowWrap: 'anywhere' }}>{row.title}</Button>)}</Box>
          <TextField label={t.memory} multiline minRows={2} value={preferences} onChange={e => setPreferences(e.target.value)} inputProps={{ maxLength: 1000 }} disabled={busy || !token}/>
          <Typography variant="caption">{t.memoryHint}</Typography>
          <Button disabled={busy || !token} onClick={() => saveMemory(preferences)}>{t.save}</Button>
          <Button disabled={busy || !token} onClick={() => saveMemory('')}>{t.clear}</Button>
        </Stack>
      </Paper>
      <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h4" component="h1">Aurora AI</Typography>
        <Typography color="text.secondary">{mode === 'mock' ? t.mock : mode === 'gemini' ? t.live : t.idle}</Typography>
        {!token && <Typography role="alert">{t.signIn}</Typography>}
        {id && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}><TextField size="small" label={t.title} value={title} onChange={e => setTitle(e.target.value)} inputProps={{ maxLength: 100 }} disabled={busy}/><Button disabled={busy} onClick={rename}>{t.rename}</Button><Button color="error" disabled={busy} onClick={remove}>{t.remove}</Button></Stack>}
        <Paper variant="outlined" sx={{ minHeight: 320, p: 2 }}><Stack spacing={2} aria-live="polite">
          {!messages.length && <Typography>{t.prompt}</Typography>}
          {messages.map((m, i) => <Box key={i} sx={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', bgcolor: 'action.hover', borderRadius: 2, p: 2, maxWidth: '95%', overflowWrap: 'anywhere' }}>
            <Typography variant="caption">{m.role === 'user' ? t.you : 'Aurora AI'}</Typography><MessageText text={m.text}/>{m.mode === 'mock' && <Typography variant="caption">{t.mock}</Typography>}{!!m.cards?.length && <ListingCards cards={m.cards}/>}
            {m.role === 'assistant' && <Button size="small" onClick={() => navigator.clipboard.writeText(m.text).catch(() => setError('Copy failed'))}>{t.copy}</Button>}{m.role === 'assistant' && i === messages.length - 1 && <Button size="small" disabled={busy} onClick={regenerate}>{locale === 'ko' ? '다시 생성' : locale === 'uz' ? 'Qayta javob berish' : 'Regenerate'}</Button>}
          </Box>)}{pending && <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2, overflowWrap: 'anywhere' }}><Typography variant="caption">Aurora AI</Typography><MessageText text={pending}/></Box>}{busy && !pending && <Typography>{t.loading}</Typography>}
        </Stack></Paper>
        {error && <Typography role="alert" color="error">{error}</Typography>}
        <Box component="form" onSubmit={e => { e.preventDefault(); send(); }}><Stack spacing={1}>
          <TextField label={t.ask} multiline minRows={2} value={input} onChange={e => setInput(e.target.value)} inputProps={{ maxLength: 2000 }} disabled={busy || !token}/>
          <Stack direction="row" spacing={1}><Button type="submit" variant="contained" disabled={busy || !token || !input.trim()}>{t.send}</Button>{busy && <Button onClick={() => request.current?.abort()}>{t.stop}</Button>}</Stack>
        </Stack></Box>
      </Stack>
    </Stack>
  </Box>;
};
export default AuroraAi;
