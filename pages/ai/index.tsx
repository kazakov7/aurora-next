import { useEffect, useRef, useState } from 'react';
import type { NextPage } from 'next';
import Link from 'next/link';
import { Box, Button, TextField, Typography, Paper, Stack } from '@mui/material';
import { getJwtToken } from '../../libs/auth';

type Message = { role: 'user' | 'assistant'; text: string };
const endpoint = (process.env.NEXT_PUBLIC_AURORA_GRAPHQL_URL || process.env.REACT_APP_API_GRAPHQL_URL || 'http://localhost:3007/graphql').replace(/\/graphql\/?$/, '') + '/ai/chat';

const AuroraAi: NextPage = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function send() {
    if (request.current || !input.trim()) return;
    const token = getJwtToken();
    if (!token) { setError('Please sign in to Aurora first.'); return; }
    const message = input.trim();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setError(''); setInput('');
    setMessages(old => [...old, { role: 'user', text: message }]);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) throw new Error('Aurora AI request failed (' + response.status + ').');
      const result = await response.json();
      if (request.current !== controller || getJwtToken() !== token) return;
      if (typeof result.message !== 'string' || result.mode !== 'mock') throw new Error('Unexpected response');
      setMessages(old => [...old, { role: 'assistant', text: result.message }]);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Request failed');
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }
  function reset() {
    request.current?.abort(); request.current = null;
    setBusy(false); setMessages([]); setInput(''); setError('');
  }
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', p: { xs: 2, md: 4 } }}>
      <Stack spacing={2} sx={{ maxWidth: 840, mx: 'auto' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Link href="/">Aurora home</Link><Button onClick={reset}>New chat</Button>
        </Stack>
        <Typography variant="h4" component="h1">Aurora AI</Typography>
        <Typography color="text.secondary">Mock mode — Gemini is not connected. Messages are not live AI recommendations.</Typography>
        <Paper variant="outlined" sx={{ minHeight: 320, p: 2 }}>
          <Stack spacing={2} aria-live="polite">
            {!messages.length && <Typography>Where would you like to travel?</Typography>}
            {messages.map((m, i) => <Box key={i} sx={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', bgcolor: 'action.hover', borderRadius: 2, p: 2, maxWidth: '90%', overflowWrap: 'anywhere' }}>
              <Typography variant="caption">{m.role === 'user' ? 'You' : 'Aurora AI'}</Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{m.text}</Typography>
            </Box>)}
            {busy && <Typography>Preparing mock response…</Typography>}
          </Stack>
        </Paper>
        {error && <Typography role="alert" color="error">{error}</Typography>}
        <Box component="form" onSubmit={e => { e.preventDefault(); void send(); }}>
          <Stack spacing={1}>
            <TextField label="Ask Aurora AI" multiline minRows={2} value={input} onChange={e => setInput(e.target.value)} inputProps={{ maxLength: 2000 }} />
            <Stack direction="row" spacing={1}>
              <Button type="submit" variant="contained" disabled={busy || !input.trim()}>Send</Button>
              {busy && <Button onClick={() => request.current?.abort()}>Stop</Button>}
            </Stack>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};
export default AuroraAi;
