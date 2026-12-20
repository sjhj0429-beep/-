const express = require('express'), http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const app = express();
app.use(express.static(path.join(__dirname, 'public')));
const server = http.createServer(app), wss = new WebSocketServer({ server });
const FILE = path.join(__dirname, 'world.json');
let edits = {}; try { edits = JSON.parse(fs.readFileSync(FILE)); } catch (e) {}
const SEED = 20261220; let nid = 1, dirty = false;
const players = new Map();
const send = (w, m) => w.readyState === 1 && w.send(JSON.stringify(m));
const others = (m, ex) => players.forEach((p, w) => w !== ex && send(w, m));

wss.on('connection', ws => {
  const p = { id: nid++, name: 'Player', x: 0, y: 60, z: 0, yaw: 0 };
  players.set(ws, p);
  send(ws, { t: 'welcome', id: p.id, seed: SEED, edits: Object.entries(edits) });
  ws.on('message', d => {
    let m; try { m = JSON.parse(d); } catch (e) { return; }
    if (m.t === 'join') p.name = String(m.name || 'Player').slice(0, 12);
    else if (m.t === 'pos') { p.x = +m.x; p.y = +m.y; p.z = +m.z; p.yaw = +m.yaw; }
    else if (m.t === 'block') {
      edits[m.x + ',' + m.y + ',' + m.z] = m.b; dirty = true;
      others({ t: 'block', x: m.x, y: m.y, z: m.z, b: m.b }, ws);
    }
  });
  ws.on('close', () => players.delete(ws));
});

setInterval(() => {
  const all = [...players.values()];
  players.forEach((p, w) => send(w, { t: 'players', l: all.filter(q => q !== p) }));
}, 80);
setInterval(() => { if (dirty) { fs.writeFile(FILE, JSON.stringify(edits), () => {}); dirty = false; } }, 20000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Blockmeadow: http://localhost:' + PORT));
