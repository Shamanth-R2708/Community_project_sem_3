import { WebSocketServer } from 'ws';

// Tells open windows that something changed. It never carries the content
// itself: the window then asks for it in the usual way, with the usual checks.
//
//   catalog   books, quizzes or media changed
//   me        your own account changed (approved, removed, new password)
//   people    requests, students or results changed (teachers only)
//   reset     everything was cleared
export function makeLive({ auth }) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const open = new Map(); // socket -> { id, role, status }

  wss.on('connection', (ws) => {
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', () => {});
    ws.on('close', () => open.delete(ws));
    // The first message must say who this is.
    const late = setTimeout(() => ws.close(4001), 10_000);
    ws.once('message', async (raw) => {
      clearTimeout(late);
      let token;
      try { token = JSON.parse(raw).token; } catch { /* handled below */ }
      const user = await auth.userFrom(token, 'session').catch(() => null);
      if (!user) return ws.close(4001);
      open.set(ws, { id: user.id, role: user.role, status: user.status });
      ws.send('{"type":"hello"}');
    });
  });
  // A laptop that was shut leaves a dead line behind. Find and drop those.
  const beat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false; ws.ping();
    }
  }, 30_000);
  beat.unref();

  const send = (want, type) => { for (const [ws, who] of open) if (want(who)) ws.send(JSON.stringify({ type })); };
  return {
    upgrade: (req, socket, head) => wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws)),
    catalog: () => send((w) => w.status === 'active', 'catalog'),
    people: () => send((w) => w.role === 'teacher', 'people'),
    me(id, status) { for (const w of open.values()) if (w.id === id && status) w.status = status; send((w) => w.id === id, 'me'); },
    reset: () => send(() => true, 'reset'),
    close() { clearInterval(beat); for (const ws of wss.clients) ws.terminate(); wss.close(); },
  };
}
