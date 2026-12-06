import { useEffect, useRef, useState } from 'react';
import type { NextPage } from 'next';
import Link from 'next/link';
import { Box, Button, TextField, Typography, Paper, Stack } from '@mui/material';
import { getJwtToken } from '../../libs/auth';

type Message = { role: 'user' | 'assistant'; text: string };
type Conversation = { _id: string; title: string };
const endpoint = (process.env.NEXT_PUBLIC_AURORA_GRAPHQL_URL || process.env.REACT_APP_API_GRAPHQL_URL || 'http://localhost:3007/graphql').replace(/\/graphql\/?$/, '') + '/ai';
async function api(path: string, token: string, method = 'GET', body?: object, signal?: AbortSignal) {
  if (!token) throw new Error('Please sign in to Aurora first.');
  const res = await fetch(endpoint + path, { method, signal, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (!res.ok) throw new Error('Aurora AI request failed (' + res.status + ').');
  return res.json();
}
const AuroraAi: NextPage = () => {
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
  }, []);
  useEffect(() => {
    request.current?.abort(); request.current = null;
    setItems([]); setId(null); setMessages([]); setBusy(false); setInput(''); setError(''); setMode(''); setTitle('');
    const c = new AbortController();
    if (token) api('/conversations', token, 'GET', undefined, c.signal).then(rows => { if (!c.signal.aborted && getJwtToken() === token) setItems(rows); }).catch(e => { if (!c.signal.aborted) setError(e.message); });
    return () => c.abort();
  }, [token]);
  async function run(action: (signal: AbortSignal) => Promise<void>) {
    if (request.current) return;
    const c = new AbortController(); request.current = c; setBusy(true); setError('');
    try { await action(c.signal); }
    catch (e) { if (!c.signal.aborted) setError(e instanceof Error ? e.message : 'Request failed'); }
    finally { if (request.current === c) { request.current = null; setBusy(false); } }
  }
  const valid = (signal: AbortSignal) => !signal.aborted && getJwtToken() === token;
  async function refresh(signal: AbortSignal) {
    const rows = await api('/conversations', token, 'GET', undefined, signal);
    if (valid(signal)) setItems(rows);
  }
  function reset() { setId(null); setMessages([]); setTitle(''); setInput(''); setError(''); setMode(''); }
  function open(row: Conversation) { void run(async signal => {
    const data = await api('/conversations/' + row._id, token, 'GET', undefined, signal);
    if (valid(signal)) { setId(row._id); setTitle(data.title); setMessages(data.messages); setMode(''); }
  }); }
  function send() { const message = input.trim(); if (!message) return; void run(async signal => {
    const data = await api('/chat', token, 'POST', { message, conversationId: id }, signal);
    if (!valid(signal)) return;
    setId(data.conversationId); setMode(data.mode); setInput('');
    if (!id) setTitle(message.slice(0, 100));
    setMessages(old => [...old, { role: 'user', text: message }, { role: 'assistant', text: data.message }]);
    await refresh(signal);
  }); }
  function rename() { if (!id || !title.trim()) return; void run(async signal => {
    await api('/conversations/' + id, token, 'PATCH', { title }, signal); await refresh(signal);
  }); }
  function remove() { if (!id || !window.confirm('Delete this conversation?')) return; void run(async signal => {
    await api('/conversations/' + id, token, 'DELETE', undefined, signal); if (valid(signal)) reset(); await refresh(signal);
  }); }
  return <Box sx={{ minHeight: '100vh', p: { xs: 2, md: 4 }, bgcolor: 'background.default' }}>
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ maxWidth: 1200, mx: 'auto' }}>
      <Paper variant="outlined" sx={{ p: 2, width: { xs: '100%', md: 260 }, flexShrink: 0 }}>
        <Stack spacing={1}><Link href="/">Aurora home</Link><Button variant="contained" disabled={busy} onClick={reset}>New chat</Button>
          <Typography variant="subtitle2">Chat history</Typography>
          <Box sx={{ maxHeight: 400, overflow: 'auto' }}>{items.map(row => <Button fullWidth key={row._id} disabled={busy} onClick={() => open(row)} variant={id === row._id ? 'outlined' : 'text'} sx={{ justifyContent: 'flex-start', overflowWrap: 'anywhere' }}>{row.title}</Button>)}</Box>
        </Stack>
      </Paper>
      <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h4" component="h1">Aurora AI</Typography>
        <Typography color="text.secondary">{mode === 'mock' ? 'Mock mode — not live AI' : mode === 'gemini' ? 'Powered by Gemini' : 'Your travel companion. Live booking data is not connected.'}</Typography>
        {!token && <Typography role="alert">Please sign in to Aurora first.</Typography>}
        {id && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}><TextField size="small" label="Conversation title" value={title} onChange={e => setTitle(e.target.value)} inputProps={{ maxLength: 100 }} disabled={busy}/><Button disabled={busy} onClick={rename}>Rename</Button><Button color="error" disabled={busy} onClick={remove}>Delete</Button></Stack>}
        <Paper variant="outlined" sx={{ minHeight: 320, p: 2 }}><Stack spacing={2} aria-live="polite">
          {!messages.length && <Typography>Where would you like to travel?</Typography>}
          {messages.map((m, i) => <Box key={i} sx={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', bgcolor: 'action.hover', borderRadius: 2, p: 2, maxWidth: '95%', overflowWrap: 'anywhere' }}>
            <Typography variant="caption">{m.role === 'user' ? 'You' : 'Aurora AI'}</Typography><Typography sx={{ whiteSpace: 'pre-wrap' }}>{m.text}</Typography>
            {m.role === 'assistant' && <Button size="small" onClick={() => navigator.clipboard.writeText(m.text).catch(() => setError('Copy failed'))}>Copy</Button>}
          </Box>)}{busy && <Typography>Loading…</Typography>}
        </Stack></Paper>
        {error && <Typography role="alert" color="error">{error}</Typography>}
        <Box component="form" onSubmit={e => { e.preventDefault(); send(); }}><Stack spacing={1}>
          <TextField label="Ask Aurora AI" multiline minRows={2} value={input} onChange={e => setInput(e.target.value)} inputProps={{ maxLength: 2000 }} disabled={busy || !token}/>
          <Stack direction="row" spacing={1}><Button type="submit" variant="contained" disabled={busy || !token || !input.trim()}>Send</Button>{busy && <Button onClick={() => request.current?.abort()}>Stop waiting</Button>}</Stack>
        </Stack></Box>
      </Stack>
    </Stack>
  </Box>;
};
export default AuroraAi;
