const base = process.env.CW_API || 'http://127.0.0.1:8080/api';
const wsBase = process.env.CW_WS || 'ws://127.0.0.1:8080/ws/chat';

const login = await fetch(`${base}/auth/dev-login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ role: 'LEADER' }),
}).then((r) => r.json());

if (!login.data?.token) {
  console.error('login failed', login);
  process.exit(1);
}

const ws = new WebSocket(`${wsBase}?token=${encodeURIComponent(login.data.token)}&teamId=1`);
const timer = setTimeout(() => {
  console.error('websocket timeout');
  ws.close();
  process.exit(2);
}, 8000);

ws.addEventListener('open', () => {
  ws.send(JSON.stringify({ type: 'TEXT', content: 'WebSocket 联调测试消息' }));
});

ws.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  console.log(JSON.stringify({ type: data.type, sender: data.senderName, content: data.content }));
  if (data.type === 'TEXT') {
    clearTimeout(timer);
    ws.close();
    process.exit(0);
  }
});

ws.addEventListener('error', (err) => {
  console.error('websocket error', err.message || err);
});
