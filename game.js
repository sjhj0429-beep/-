'use strict';
/* Blockmeadow - original voxel sandbox. Procedural textures, custom shaders, WebSocket multiplayer. */
const CS = 16, H = 64; let seed = 1;
const $ = id => document.getElementById(id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ---------- noise / terrain ----------
const hash = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177) ^ Math.imul(seed, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const sm = t => t * t * (3 - 2 * t), lr = (a, b, t) => a + (b - a) * t;
function vn(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z), c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return lr(lr(lr(c(0, 0, 0), c(1, 0, 0), u), lr(c(0, 1, 0), c(1, 1, 0), u), v), lr(lr(c(0, 0, 1), c(1, 0, 1), u), lr(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const hgt = (x, z) => { let a = 0, f = .012, m = 1, s = 0; for (let i = 0; i < 4; i++) { a += vn(x * f, i * 7, z * f) * m; s += m; m /= 2; f *= 2; } return Math.floor(18 + a / s * 30); };

// ---------- blocks ----------
const B = {}, BL = [null], S = (t, b, s) => [s, s, t, b, s, s];
const def = (n, t, hard, tool, tier, drop) => { B[n] = BL.length; BL.push({ n, t, hard, tool, tier, drop: drop === undefined ? n : drop }); };
def('grass', S(0, 2, 1), .6, 'shovel', -1, 'dirt'); def('dirt', S(2, 2, 2), .5, 'shovel', -1);
def('stone', S(3, 3, 3), 1.5, 'pickaxe', 0, 'cobble'); def('cobble', S(4, 4, 4), 2, 'pickaxe', 0);
def('log', S(6, 6, 5), 2, 'axe', -1); def('leaves', S(7, 7, 7), .2, 'axe', -1, 'stick'); def('planks', S(8, 8, 8), 2, 'axe', -1);
def('coal_ore', S(9, 9, 9), 3, 'pickaxe', 0, 'coal'); def('iron_ore', S(10, 10, 10), 3, 'pickaxe', 1, 'raw_iron');
def('gold_ore', S(11, 11, 11), 3, 'pickaxe', 2, 'raw_gold'); def('diamond_ore', S(12, 12, 12), 3, 'pickaxe', 2, 'diamond');
def('crafting_table', S(13, 8, 14), 2.5, 'axe', -1); def('furnace', [16, 16, 16, 16, 15, 16], 3.5, 'pickaxe', 0);
def('bedrock', S(17, 17, 17), Infinity, 'pickaxe', 99);

// ---------- procedural atlas ----------
const atlas = document.createElement('canvas'); atlas.width = atlas.height = 256; const ax = atlas.getContext('2d');
let rs = 7; const R = () => (rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0) / 4294967296;
const jit = (c, r, s = 30) => c.map(v => clamp(v + (r - .5) * s, 0, 255));
function T(i, f) { const id = ax.createImageData(16, 16); for (let y = 0; y < 16; y++)for (let x = 0; x < 16; x++) { const c = f(x, y, R()); id.data.set([c[0], c[1], c[2], c[3] === undefined ? 255 : c[3]], (y * 16 + x) * 4); } ax.putImageData(id, (i % 16) * 16, (i >> 4) * 16); }
const q = (x, y) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
const stoneC = [125, 125, 125], dirtC = [121, 85, 58], grassC = [86, 158, 58];
T(0, (x, y, r) => jit(grassC, r)); T(1, (x, y, r) => y < 3 + (q(x, 1) > .5 ? 1 : 0) ? jit(grassC, r) : jit(dirtC, r));
T(2, (x, y, r) => jit(dirtC, r)); T(3, (x, y, r) => jit(stoneC, r, 36));
T(4, (x, y, r) => ((x + (y >> 2 & 1) * 4) % 8 < 1 || y % 4 < 1) ? jit([70, 70, 70], r, 10) : jit([135, 135, 135], r, 30));
T(5, (x, y, r) => x % 4 == 0 ? jit([70, 52, 30], r, 10) : jit([102, 80, 48], r, 16));
T(6, (x, y, r) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6 ? jit([80, 60, 35], r, 10) : jit(d % 3 < 1.5 ? [165, 134, 84] : [140, 110, 65], r, 12); });
T(7, (x, y, r) => r < .18 ? [0, 0, 0, 0] : jit([44, 128, 46], r, 50));
T(8, (x, y, r) => y % 4 == 3 ? jit([110, 80, 45], r, 8) : jit([172, 132, 82], r, 16));
[[9, [30, 30, 30]], [10, [214, 170, 140]], [11, [245, 205, 50]], [12, [90, 235, 235]]].forEach(([i, c]) => T(i, (x, y, r) => q(x, y) < .2 ? jit(c, r, 20) : jit(stoneC, r, 36)));
T(13, (x, y, r) => (x % 5 == 0 || y % 5 == 0) ? jit([70, 48, 26], r, 8) : jit([172, 132, 82], r, 16));
T(14, (x, y, r) => (y > 3 && y < 7 && x > 2 && x < 13 && x % 3 != 0) ? jit([60, 60, 66], r, 10) : jit([150, 112, 66], r, 16));
T(15, (x, y, r) => (x > 3 && x < 12 && y > 4 && y < 13) ? (y > 9 ? jit([230, 120, 30], r, 60) : jit([25, 25, 25], r, 6)) : jit([135, 135, 135], r, 30));
T(16, (x, y, r) => jit([135, 135, 135], r, 30)); T(17, (x, y, r) => jit([40, 40, 40], r, 30));
const atlasTex = new THREE.CanvasTexture(atlas); atlasTex.magFilter = atlasTex.minFilter = THREE.NearestFilter;
const tileCol = i => { const d = ax.getImageData((i % 16) * 16 + 8, (i >> 4) * 16 + 8, 1, 1).data; return (d[0] << 16) | (d[1] << 8) | d[2]; };

// ---------- items ----------
const TIERS = ['wood', 'stone', 'iron', 'gold', 'diamond'], KINDS = ['pickaxe', 'axe', 'sword', 'shovel'];
const TS = { wood: [0, 2, 59, 1, [150, 110, 60]], stone: [1, 4, 131, 2, [140, 140, 140]], iron: [2, 6, 250, 3, [220, 220, 225]], gold: [0, 10, 32, 1, [250, 215, 60]], diamond: [3, 8, 1561, 4, [90, 235, 235]] };
const KN = { pickaxe: '곡괭이', axe: '도끼', sword: '칼', shovel: '삽' }, TN = { wood: '나무', stone: '돌', iron: '철', gold: '금', diamond: '다이아' };
const N = { grass: '잔디', dirt: '흙', stone: '돌', cobble: '조약돌', log: '통나무', leaves: '나뭇잎', planks: '나무판자', coal_ore: '석탄 광석', iron_ore: '철 광석', gold_ore: '금 광석', diamond_ore: '다이아 광석', crafting_table: '제작대', furnace: '화로', bedrock: '기반암', stick: '막대기', coal: '석탄', raw_iron: '철 원석', raw_gold: '금 원석', iron_ingot: '철 주괴', gold_ingot: '금 주괴', diamond: '다이아몬드', wool: '양털', meat: '고기', feather: '깃털', leather: '가죽' };
const IT = {};
KINDS.forEach(k => TIERS.forEach(t => IT[t + '_' + k] = { n: TN[t] + ' ' + KN[k], kind: k, tier: t, hv: TS[t][0], sp: TS[t][1], dur: TS[t][2], dmg: (k == 'sword' ? 4 : k == 'axe' ? 3 : 2) + TS[t][3] }));
Object.keys(B).forEach(n => IT[n] = { n: N[n], b: B[n] });
['stick', 'coal', 'raw_iron', 'raw_gold', 'iron_ingot', 'gold_ingot', 'diamond', 'wool', 'meat', 'feather', 'leather'].forEach(n => IT[n] = { n: N[n] });
const MAT = { wood: 'planks', stone: 'cobble', iron: 'iron_ingot', gold: 'gold_ingot', diamond: 'diamond' }, CNT = { pickaxe: 3, axe: 3, sword: 2, shovel: 1 }, STK = { pickaxe: 2, axe: 2, sword: 1, shovel: 2 };
const RECIPES = [['planks', 4, { log: 1 }, 'hand'], ['stick', 4, { planks: 2 }, 'hand'], ['crafting_table', 1, { planks: 4 }, 'hand'], ['furnace', 1, { cobble: 8 }, 'table'],
['iron_ingot', 1, { raw_iron: 1, coal: 1 }, 'furnace'], ['gold_ingot', 1, { raw_gold: 1, coal: 1 }, 'furnace'], ['stone', 1, { cobble: 1, coal: 1 }, 'furnace']];
TIERS.forEach(t => KINDS.forEach(k => RECIPES.push([t + '_' + k, 1, { [MAT[t]]: CNT[k], stick: STK[k] }, 'table'])));

const iconCache = {};
function icon(id) {
  if (iconCache[id]) return iconCache[id];
  const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'), it = IT[id];
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, rc = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (it.b) { const t = BL[it.b].t[0]; g.drawImage(atlas, (t % 16) * 16, (t >> 4) * 16, 16, 16, 0, 0, 16, 16); }
  else if (it.kind) {
    const col = 'rgb(' + TS[it.tier][4] + ')', w = '#7a5a30';
    for (let i = 2; i <= 12; i++)px(i, 15 - i, w);
    if (it.kind == 'pickaxe') { rc(5, 2, 9, 2, col); rc(12, 2, 2, 7, col); }
    else if (it.kind == 'axe') { rc(8, 1, 6, 5, col); rc(13, 1, 1, 1, 'rgba(0,0,0,0)'); px(8, 1, 'rgba(0,0,0,0)'); }
    else if (it.kind == 'shovel') { rc(10, 1, 4, 4, col); rc(11, 0, 2, 1, col); }
    else { for (let i = 5; i <= 13; i++) { px(i, 15 - i, col); px(i, 14 - i, col); } for (let k = -2; k <= 2; k++)px(4 + k, 11 + k, '#999'); }
  } else {
    const m = { coal: '#262626', raw_iron: '#d6aa8c', raw_gold: '#f5cd32', iron_ingot: '#dcdce0', gold_ingot: '#fad73c', diamond: '#5aebeb', wool: '#f0f0f0', meat: '#e08a8a', feather: '#e6e6ea', leather: '#8a5a32' }[id];
    if (id == 'stick') for (let i = 3; i <= 12; i++)px(i, 15 - i, '#7a5a30');
    else { rc(4, 5, 8, 7, m); rc(3, 6, 10, 5, m); rc(5, 4, 6, 1, m); g.fillStyle = '#fff4'; g.fillRect(5, 6, 2, 2); }
  }
  return iconCache[id] = c;
}
const iconURL = id => icon(id).toDataURL();

// ---------- world ----------
const chunks = new Map(), CK = (x, z) => x + ',' + z, E = new Map(), edByC = new Map();
const dirtyAt = (x, z) => { const c = chunks.get(CK(x >> 4, z >> 4)); if (c) c.dirty = true; };
const get = (x, y, z) => { if (y < 0 || y >= H) return 0; const c = chunks.get(CK(x >> 4, z >> 4)); return c ? c.d[(y * CS + (z & 15)) * CS + (x & 15)] : 0; };
function fixTop(c, lx, lz) { let y = H - 1; while (y > 0 && !c.d[(y * CS + lz) * CS + lx]) y--; c.t[lz * CS + lx] = y; }
function setB(x, y, z, b, net) {
  const c = chunks.get(CK(x >> 4, z >> 4)); if (!c || y < 0 || y >= H) return;
  c.d[(y * CS + (z & 15)) * CS + (x & 15)] = b; fixTop(c, x & 15, z & 15); c.dirty = true;
  if ((x & 15) == 0) dirtyAt(x - 1, z); if ((x & 15) == 15) dirtyAt(x + 1, z); if ((z & 15) == 0) dirtyAt(x, z - 1); if ((z & 15) == 15) dirtyAt(x, z + 1);
  if (net) { addEdit(x, y, z, b); send({ t: 'block', x, y, z, b }); }
}
function addEdit(x, y, z, b) { E.set(x + ',' + y + ',' + z, b); const k = CK(x >> 4, z >> 4); if (!edByC.has(k)) edByC.set(k, []); edByC.get(k).push([x, y, z, b]); }
function gen(cx, cz) {
  const d = new Uint8Array(CS * H * CS), t = new Uint8Array(256), c = { cx, cz, d, t, m: null, dirty: true };
  for (let z = 0; z < CS; z++)for (let x = 0; x < CS; x++) {
    const wx = cx * CS + x, wz = cz * CS + z, h = hgt(wx, wz);
    for (let y = 0; y <= h; y++) {
      let b;
      if (y == 0) b = B.bedrock; else if (y == h) b = B.grass; else if (y > h - 4) b = B.dirt;
      else {
        b = B.stone; const r = hash(wx >> 1, y >> 1, (wz >> 1) + 777);
        if (r < .055 && hash(wx, y, wz + 1) < .6) { if (y < 14 && r < .006) b = B.diamond_ore; else if (y < 24 && r < .012) b = B.gold_ore; else if (y < 42 && r < .03) b = B.iron_ore; else b = B.coal_ore; }
      }
      if (y > 1) { const th = y < h - 1 ? .07 : .045; if (Math.abs(vn(wx * .07, y * .09, wz * .07) - .5) < th && Math.abs(vn(wx * .07 + 99, y * .09 + 7, wz * .07 + 31) - .5) < th) b = 0; }
      d[(y * CS + z) * CS + x] = b;
    }
  }
  for (let wz = cz * CS - 2; wz < cz * CS + CS + 2; wz++)for (let wx = cx * CS - 2; wx < cx * CS + CS + 2; wx++) {
    if (hash(wx, 999, wz) > .012) continue;
    const th = hgt(wx, wz), tr = 4 + (hash(wx, 1, wz) > .5 ? 1 : 0), put = (x, y, z, b, onlyAir) => { const lx = x - cx * CS, lz = z - cz * CS; if (lx < 0 || lx > 15 || lz < 0 || lz > 15 || y >= H) return; const i = (y * CS + lz) * CS + lx; if (!onlyAir || !d[i]) d[i] = b; };
    for (let dy = th + tr - 2; dy <= th + tr + 1; dy++) { const rad = dy > th + tr - 1 ? 1 : 2; for (let dx = -rad; dx <= rad; dx++)for (let dz = -rad; dz <= rad; dz++) { if (rad == 2 && Math.abs(dx) == 2 && Math.abs(dz) == 2) continue; put(wx + dx, dy, wz + dz, B.leaves, true); } }
    for (let y = th + 1; y <= th + tr; y++)put(wx, y, wz, B.log);
  }
  (edByC.get(CK(cx, cz)) || []).forEach(([x, y, z, b]) => { d[(y * CS + (z & 15)) * CS + (x & 15)] = b; });
  for (let z = 0; z < CS; z++)for (let x = 0; x < CS; x++)fixTop(c, x, z);
  chunks.set(CK(cx, cz), c);
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const n = chunks.get(CK(cx + a, cz + b)); if (n) n.dirty = true; });
}

// ---------- mesher ----------
const FACES = [[[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], .8], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], .8],
[[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], 1], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], .5],
[[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], .7], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], .7]];
let scene, camera, renderer, blockMat, sky, skyMat;
function build(c) {
  const nb = []; for (let dz = -1; dz <= 1; dz++)for (let dx = -1; dx <= 1; dx++)nb.push(dx || dz ? chunks.get(CK(c.cx + dx, c.cz + dz)) : c);
  const at = (x, y, z) => { if (y < 0 || y >= H) return 0; const ch = nb[((z < 0 ? -1 : z > 15 ? 1 : 0) + 1) * 3 + (x < 0 ? -1 : x > 15 ? 1 : 0) + 1]; return ch ? ch.d[(y * 16 + (z & 15)) * 16 + (x & 15)] : 1; };
  const tp = (x, z) => { const ch = nb[((z < 0 ? -1 : z > 15 ? 1 : 0) + 1) * 3 + (x < 0 ? -1 : x > 15 ? 1 : 0) + 1]; return ch ? ch.t[(z & 15) * 16 + (x & 15)] : -1; };
  const P = [], U = [], A = [], I = []; let n = 0; const e = .002, s = 1 / 16;
  for (let y = 0; y < H; y++)for (let z = 0; z < 16; z++)for (let x = 0; x < 16; x++) {
    const b = c.d[(y * 16 + z) * 16 + x]; if (!b) continue; const bd = BL[b], lf = b === B.leaves ? 1 : 0;
    for (let f = 0; f < 6; f++) {
      const F = FACES[f], Nn = F[0], nbk = at(x + Nn[0], y + Nn[1], z + Nn[2]); if (nbk && !(nbk === B.leaves && !lf)) continue;
      const tl = bd.t[f], u0 = (tl & 15) * s, v0 = 1 - ((tl >> 4) + 1) * s, sky = y + Nn[1] > tp(x + Nn[0], z + Nn[2]) ? 1 : 0;
      for (let k = 0; k < 4; k++) { const v = F[1][k]; P.push(x + v[0], y + v[1], z + v[2]); U.push(u0 + e + (k == 1 || k == 2 ? s - 2 * e : 0), v0 + e + (k >= 2 ? s - 2 * e : 0)); A.push(F[2], sky, lf); }
      I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4;
    }
  }
  if (c.m) { scene.remove(c.m); c.m.geometry.dispose(); c.m = null; }
  if (!n) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('aD', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
  c.m = new THREE.Mesh(g, blockMat); c.m.position.set(c.cx * 16, 0, c.cz * 16); scene.add(c.m);
}

// ---------- shaders ----------
const BVS = `attribute vec3 aD;varying vec2 vUv;varying vec3 vD;varying float vDist;uniform float uTime;
void main(){vec3 p=position;if(aD.z>.5){p.x+=sin(uTime*1.7+p.z*.9+p.y)*.04;p.z+=cos(uTime*1.4+p.x*.9)*.04;}
vec4 mv=modelViewMatrix*vec4(p,1.);vDist=length(mv.xyz);vUv=uv;vD=aD;gl_Position=projectionMatrix*mv;}`;
const BFS = `uniform sampler2D map;uniform float uDay;uniform vec3 uFog;uniform vec2 uFr;varying vec2 vUv;varying vec3 vD;varying float vDist;
void main(){vec4 t=texture2D(map,vUv);if(t.a<.5)discard;
float amb=mix(.3,mix(.2,1.,uDay),vD.y);vec3 c=t.rgb*vD.x*amb;
c*=mix(vec3(1.),vec3(1.1,1.02,.88),uDay*vD.y*.7);
c=mix(c,uFog,smoothstep(uFr.x,uFr.y,vDist));gl_FragColor=vec4(c,1.);}`;
const SVS = `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SFS = `varying vec3 vP;uniform vec3 uSun;uniform float uT;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(vP);float y=d.y,sh=uSun.y;
vec3 hor=mix(vec3(.02,.03,.08),mix(vec3(1.,.55,.3),vec3(.7,.85,1.),smoothstep(0.,.35,sh)),smoothstep(-.15,.1,sh));
vec3 top=mix(vec3(.01,.01,.04),vec3(.22,.48,.95),smoothstep(-.1,.3,sh));
vec3 c=mix(hor,top,pow(max(y,0.),.5));
float sd=max(dot(d,uSun),0.);c+=vec3(1.,.8,.5)*(pow(sd,700.)*3.+pow(sd,9.)*.3*step(-.12,sh));
float m=max(dot(d,-uSun),0.);c+=vec3(.8,.85,1.)*pow(m,1200.)*2.;
float st=step(.996,h(floor(d.xz/(abs(d.y)+.4)*170.)))*smoothstep(0.,.2,y)*(1.-smoothstep(-.1,.2,sh));c+=vec3(st);
if(y>0.){vec2 cp=d.xz/(y+.22)*2.2+uT*.015;float cl=smoothstep(.52,.82,nz(cp)*.6+nz(cp*2.3)*.3+nz(cp*5.)*.1);
c=mix(c,mix(vec3(.12),vec3(1.),smoothstep(-.1,.3,sh)),cl*.85*smoothstep(0.,.12,y));}
gl_FragColor=vec4(c,1.);}`;

// ---------- audio ----------
let AC, mg, mu, sf;
function vols() { if (!AC) return; mg.gain.value = +$('vol').value; mu.gain.value = +$('mus').value; sf.gain.value = +$('sfx').value; }
function audio() {
  if (AC) { AC.resume(); return; } AC = new (window.AudioContext || window.webkitAudioContext)(); mg = AC.createGain(); mg.connect(AC.destination); mu = AC.createGain(); mu.connect(mg); sf = AC.createGain(); sf.connect(mg); vols();
  const sc = [0, 2, 4, 7, 9, 12, 14];
  const note = () => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = 'sine'; o.frequency.value = 196 * 2 ** (sc[Math.random() * 7 | 0] / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .9); g.gain.linearRampToValueAtTime(0, t + 4.5); o.connect(g); g.connect(mu); o.start(t); o.stop(t + 4.6); };
  note(); setInterval(note, 2300);
}
function noise(dur, freq, vol) {
  if (!AC) return; const b = AC.createBuffer(1, AC.sampleRate * dur, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.frequency.value = freq; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(sf); s.start();
}

// ---------- inventory ----------
const inv = Array(36).fill(null); let sel = 0, cur = null, panelOpen = false, station = { table: false, furnace: false };
const held = () => inv[sel];
function add(id, n = 1) {
  const t = IT[id];
  if (!t.kind) for (const s of inv) if (s && s.id === id && s.n < 64) { const a = Math.min(n, 64 - s.n); s.n += a; n -= a; if (!n) break; }
  while (n > 0) { const i = inv.indexOf(null); if (i < 0) break; const a = t.kind ? 1 : Math.min(n, 64); inv[i] = { id, n: a, d: t.kind ? t.dur : 0 }; n -= a; }
  ui();
}
const count = id => inv.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
function take(id, n) { for (let i = 0; i < 36 && n > 0; i++) { const s = inv[i]; if (s && s.id === id) { const a = Math.min(n, s.n); s.n -= a; n -= a; if (!s.n) inv[i] = null; } } }
function slotEl(s, i, big) {
  const d = document.createElement('div'); d.className = 's' + (!big && i === sel ? ' on' : '');
  if (s) { d.innerHTML = `<img src="${iconURL(s.id)}" title="${IT[s.id].n}">` + (s.n > 1 ? `<b>${s.n}</b>` : '') + (IT[s.id].kind && s.d < IT[s.id].dur ? `<i style="width:${44 * s.d / IT[s.id].dur}px"></i>` : ''); }
  return d;
}
function ui() {
  const bar = $('bar'); bar.innerHTML = ''; for (let i = 0; i < 9; i++) { const e = slotEl(inv[i], i); e.onclick = () => { sel = i; ui(); }; bar.appendChild(e); }
  const h = held(); $('tip').textContent = h ? IT[h.id].n : ''; setHand();
  if (panelOpen) renderPanel();
}
function near(name) { const px = Math.floor(P.x), py = Math.floor(P.y), pz = Math.floor(P.z); for (let x = -4; x <= 4; x++)for (let y = -3; y <= 3; y++)for (let z = -4; z <= 4; z++)if (get(px + x, py + y, pz + z) === B[name]) return true; return false; }
function renderPanel() {
  const g = $('inv'); g.innerHTML = ''; inv.forEach((s, i) => { const e = slotEl(s, i, true); e.onclick = () => { if (!cur) { cur = s; inv[i] = null; } else if (s && s.id === cur.id && !IT[s.id].kind && s.n + cur.n <= 64) { s.n += cur.n; cur = null; } else { inv[i] = cur; cur = s; } ui(); }; g.appendChild(e); });
  $('curT').textContent = cur ? '들고 있음: ' + IT[cur.id].n + ' x' + cur.n : '슬롯을 눌러 아이템을 옮기세요';
  $('st').textContent = (station.table ? '· 제작대 ' : '') + (station.furnace ? '· 화로' : '');
  const r = $('rec'); r.innerHTML = '';
  RECIPES.forEach(([out, n, ing, st]) => {
    const avail = st == 'hand' || (st == 'table' && station.table) || (st == 'furnace' && station.furnace), have = Object.entries(ing).every(([k, v]) => count(k) >= v), ok = avail && have;
    const d = document.createElement('div'); d.className = 'r' + (ok ? ' ok' : '');
    d.innerHTML = `<img src="${iconURL(out)}"><div><b>${IT[out].n}${n > 1 ? ' x' + n : ''}</b><br>${Object.entries(ing).map(([k, v]) => IT[k].n + ' ' + v).join(', ')}${avail ? '' : ' <small>(' + (st == 'table' ? '제작대' : '화로') + ' 필요)</small>'}</div>`;
    if (ok) d.onclick = () => { Object.entries(ing).forEach(([k, v]) => take(k, v)); add(out, n); noise(.08, 1500, .5); };
    r.appendChild(d);
  });
}
function openPanel(forceT, forceF) {
  station = { table: forceT || near('crafting_table'), furnace: forceF || near('furnace') }; panelOpen = true; $('panel').style.display = 'flex'; document.exitPointerLock(); ui();
}
function closePanel() { if (cur) { add(cur.id, cur.n); cur = null; } panelOpen = false; $('panel').style.display = 'none'; lock(); }

// ---------- player / net ----------
const P = { x: 0, y: 60, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ground: false };
const keys = {}; let ws, myId = 0, ready = false, tod = .3, last = 0, mouseL = false, mineT = 0, mineKey = '', swing = 0, atkCd = 0;
const send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const others = new Map(); let netT = 0;
function lock() { if (!panelOpen) renderer.domElement.requestPointerLock(); }
function hitBox(px, py, pz) { const r = .3; for (let x = Math.floor(px - r); x <= Math.floor(px + r); x++)for (let y = Math.floor(py); y <= Math.floor(py + 1.79); y++)for (let z = Math.floor(pz - r); z <= Math.floor(pz + r); z++)if (get(x, y, z)) return true; return false; }
function physics(dt) {
  if (!chunks.has(CK(P.x >> 4 | 0, P.z >> 4 | 0)) && !chunks.has(CK(Math.floor(P.x / 16), Math.floor(P.z / 16)))) return;
  const sp = keys.ShiftLeft ? 6.4 : 4.3; let mx = 0, mz = 0;
  if (!panelOpen) { if (keys.KeyW) mz -= 1; if (keys.KeyS) mz += 1; if (keys.KeyA) mx -= 1; if (keys.KeyD) mx += 1; }
  const l = Math.hypot(mx, mz) || 1, cy = Math.cos(P.yaw), sy = Math.sin(P.yaw);
  const tx = (mx * cy + mz * sy) / l * sp, tz = (-mx * sy + mz * cy) / l * sp, k = P.ground ? 14 : 4;
  P.vx += (tx - P.vx) * Math.min(1, k * dt); P.vz += (tz - P.vz) * Math.min(1, k * dt); P.vy -= 24 * dt; if (P.vy < -40) P.vy = -40;
  if (keys.Space && P.ground && !panelOpen) { P.vy = 8.3; noise(.06, 600, .15); }
  let nx = P.x + P.vx * dt; if (!hitBox(nx, P.y, P.z)) P.x = nx; else P.vx = 0;
  let nz = P.z + P.vz * dt; if (!hitBox(P.x, P.y, nz)) P.z = nz; else P.vz = 0;
  let ny = P.y + P.vy * dt; P.ground = false; if (!hitBox(P.x, ny, P.z)) P.y = ny; else { if (P.vy < 0) P.ground = true; P.vy = 0; }
  if (P.y < -20) { P.y = 60; P.vy = 0; }
  const mv = Math.hypot(P.vx, P.vz); P.bob = (P.bob || 0) + (P.ground ? mv * dt * 2.2 : 0);
  if (P.ground && mv > 1 && Math.floor(P.bob / Math.PI) != Math.floor(P.pb / Math.PI)) noise(.05, 500, .12); P.pb = P.bob;
}
function ray(o, d, max) {
  let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z); const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z);
  const td = (v, s, p) => s > 0 ? (Math.floor(p) + 1 - p) / v : s < 0 ? (p - Math.floor(p)) / -v : Infinity;
  let tx = td(d.x, sx, o.x), ty = td(d.y, sy, o.y), tz = td(d.z, sz, o.z); const dx = sx ? Math.abs(1 / d.x) : Infinity, dy = sy ? Math.abs(1 / d.y) : Infinity, dz = sz ? Math.abs(1 / d.z) : Infinity; let t = 0, nx = 0, ny = 0, nz = 0;
  while (t <= max) {
    if (get(x, y, z)) return { x, y, z, nx, ny, nz, t };
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += dx; nx = -sx; ny = nz = 0; } else if (ty < tz) { y += sy; t = ty; ty += dy; ny = -sy; nx = nz = 0; } else { z += sz; t = tz; tz += dz; nz = -sz; nx = ny = 0; }
  }
  return null;
}
function lookDir() { const v = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(P.pitch, P.yaw, 0, 'YXZ')); return v; }
function mineTime(b) { const d = BL[b], h = held(), tool = h && IT[h.id].kind ? IT[h.id] : null, match = tool && tool.kind === d.tool; const ok = d.tier < 0 || (match && tool.hv >= d.tier); return { t: d.hard * (ok ? 1.5 : 5) / (match ? tool.sp : 1), ok }; }
function wear() { const h = held(); if (h && IT[h.id].kind && --h.d <= 0) { inv[sel] = null; noise(.2, 300, .6); } ui(); }
function breakBlock(x, y, z) {
  const b = get(x, y, z), d = BL[b], m = mineTime(b);
  burst(x, y, z, tileCol(d.t[0])); setB(x, y, z, 0, true); noise(.18, 900, .7);
  if (m.ok && d.drop && (d.n !== 'leaves' || Math.random() < .25)) add(d.drop);
  wear();
}
function place(r) {
  const h = held(); if (!h || !IT[h.id].b) return; const x = r.x + r.nx, y = r.y + r.ny, z = r.z + r.nz;
  if (get(x, y, z)) return; const old = get(x, y, z); setB(x, y, z, IT[h.id].b, false); if (hitBox(P.x, P.y, P.z)) { setB(x, y, z, old, false); return; }
  setB(x, y, z, IT[h.id].b, true); if (--h.n <= 0) inv[sel] = null; ui(); noise(.1, 700, .5); swing = 1;
}

// ---------- animals ----------
const AK = { sheep: { hp: 8, c: '#ececec', hc: '#8c8c8c', s: [.9, .75, 1.2], l: .4, drop: [['wool', 1], ['meat', 1]] }, cow: { hp: 10, c: '#4e3322', hc: '#3a281a', s: [.95, .85, 1.35], l: .5, drop: [['leather', 1], ['meat', 2]] }, pig: { hp: 8, c: '#f0a2aa', hc: '#f0a2aa', s: [.8, .65, 1.1], l: .3, drop: [['meat', 2]] }, chicken: { hp: 4, c: '#fafafa', hc: '#fafafa', s: [.4, .4, .55], l: .25, lc: '#e8a020', drop: [['feather', 2], ['meat', 1]] } };
const animals = [], entities = new THREE.Group();
function box(w, h, l, col, x, y, z, g) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); g.add(m); return m; }
function model(k) {
  const a = AK[k], g = new THREE.Group(), [w, h, l] = a.s, ly = a.l; box(w, h, l, a.c, 0, ly + h / 2, 0, g);
  if (k == 'cow') { box(w + .02, .3, .4, '#eeeeee', 0, ly + h * .65, .15, g); box(.3, h + .02, .3, '#eeeeee', .2, ly + h / 2, -.3, g); }
  const hd = new THREE.Group(); hd.position.set(0, ly + h * .8, l / 2); g.add(hd); box(w * .6, w * .6, w * .6, a.hc, 0, 0, w * .3, hd);
  if (k == 'pig') box(.3, .2, .1, '#d07080', 0, -.05, w * .62, hd); if (k == 'cow') { box(.1, .1, .2, '#ddd', -.28, .25, w * .2, hd); box(.1, .1, .2, '#ddd', .28, .25, w * .2, hd); }
  if (k == 'chicken') { box(.1, .08, .15, '#ee9a20', 0, -.05, w * .65, hd); box(.06, .12, .12, '#d22', 0, .2, w * .3, hd); }
  const legs = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lg = new THREE.Group(); lg.position.set(sx * w * .32, ly, sz * l * .33); box(.18, ly, .18, a.lc || a.hc, 0, -ly / 2, 0, lg); g.add(lg); legs.push(lg); }
  g.userData = { hd, legs }; return g;
}
function ground(x, z) { const c = chunks.get(CK(Math.floor(x / 16), Math.floor(z / 16))); if (!c) return -1; for (let y = H - 1; y > 0; y--) { const b = get(Math.floor(x), y, Math.floor(z)); if (b && b !== B.leaves && b !== B.log) return y + 1; } return -1; }
function spawnAnimal() {
  const a = Math.random() * 6.28, r = 18 + Math.random() * 32, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, gy = ground(x, z); if (gy < 0) return;
  const k = Object.keys(AK)[Math.random() * 4 | 0], m = model(k); entities.add(m); animals.push({ k, m, x, y: gy, z, yaw: Math.random() * 6.28, t: 0, mv: false, ph: 0, hp: AK[k].hp, kx: 0, kz: 0, fl: 0, hf: 0 });
}
function updateAnimals(dt) {
  if (animals.length < 22 && Math.random() < .1) spawnAnimal();
  for (let i = animals.length - 1; i >= 0; i--) {
    const a = animals[i]; if (Math.hypot(a.x - P.x, a.z - P.z) > 110) { entities.remove(a.m); animals.splice(i, 1); continue; }
    a.t -= dt; if (a.t < 0) { a.t = 2 + Math.random() * 4; a.mv = Math.random() < .6; a.yaw = Math.random() * 6.28; }
    const sp = (a.fl > 0 ? 3.2 : a.k == 'chicken' ? 1.3 : 1) * (a.mv || a.fl > 0 ? 1 : 0); a.fl -= dt; a.hf -= dt;
    let nx = a.x + Math.sin(a.yaw) * sp * dt + a.kx * dt, nz = a.z + Math.cos(a.yaw) * sp * dt + a.kz * dt; a.kx *= .9; a.kz *= .9;
    const gy = ground(nx, nz); if (gy < 0 || Math.abs(gy - a.y) > 1.2) { a.yaw += 2.2; } else { a.x = nx; a.z = nz; a.y += (gy - a.y) * Math.min(1, 10 * dt); }
    const mv = sp > 0 ? 1 : 0; a.ph += mv * dt * (a.fl > 0 ? 14 : 7); const u = a.m.userData;
    u.legs.forEach((l, j) => l.rotation.x = Math.sin(a.ph + (j == 1 || j == 2 ? Math.PI : 0)) * .7 * mv);
    u.hd.rotation.x = Math.sin(a.ph * .5) * .15 * mv + (a.mv || mv ? 0 : Math.sin(performance.now() / 700 + a.x) * .25);
    a.m.position.set(a.x, a.y + Math.abs(Math.sin(a.ph)) * .04 * mv, a.z); a.m.rotation.y = a.yaw;
    const f = a.hf > 0 ? .6 : 0; a.m.traverse(o => { if (o.material && o.material.emissive) o.material.emissive.setRGB(f, 0, 0); });
  }
}
function hitAnimal(o, d) {
  let best = null, bt = 4; for (const a of animals) { const cx = a.x - o.x, cy = a.y + .5 - o.y, cz = a.z - o.z, t = cx * d.x + cy * d.y + cz * d.z; if (t < 0 || t > bt) continue; const px = cx - d.x * t, py = cy - d.y * t, pz = cz - d.z * t; if (px * px + py * py + pz * pz < .4) { best = a; bt = t; } }
  return best && { a: best, t: bt };
}
function attack(a) {
  const h = held(), dmg = h && IT[h.id].kind ? IT[h.id].dmg : 1; a.hp -= dmg; a.hf = .25; a.fl = 2.5; const d = lookDir(); a.kx = d.x * 6; a.kz = d.z * 6; a.yaw = Math.atan2(d.x, d.z); noise(.1, 350, .7); swing = 1; atkCd = .4;
  if (a.hp <= 0) { AK[a.k].drop.forEach(([id, n]) => add(id, n)); entities.remove(a.m); animals.splice(animals.indexOf(a), 1); noise(.15, 500, .5); } else if (h && IT[h.id].kind) wear();
}

// ---------- other players ----------
function label(t) { const c = document.createElement('canvas'); c.width = 256; c.height = 48; const x = c.getContext('2d'); x.font = '28px sans-serif'; x.fillStyle = '#0008'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(t, 128, 34); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.set(1.6, .3, 1); s.position.y = 2.3; return s; }
function playerModel(id, name) {
  const g = new THREE.Group(), col = new THREE.Color().setHSL((id * .37) % 1, .55, .5); box(.5, .6, .3, col, 0, 1.05, 0, g); box(.45, .45, .45, '#e3b88a', 0, 1.6, 0, g);
  const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * .13, .75, 0); box(.22, .75, .25, '#3a4a6a', 0, -.37, 0, l); g.add(l); return l; }); g.add(label(name)); g.userData = { legs }; return g;
}
function updateOthers(list) {
  const seen = new Set(); list.forEach(o => { seen.add(o.id); let e = others.get(o.id); if (!e) { e = { m: playerModel(o.id, o.name), tx: o.x, tz: o.z }; e.m.position.set(o.x, o.y, o.z); entities.add(e.m); others.set(o.id, e); } e.tx = o.x; e.ty = o.y; e.tz = o.z; e.yaw = o.yaw; });
  others.forEach((e, id) => { if (!seen.has(id)) { entities.remove(e.m); others.delete(id); } });
}

// ---------- particles / hand / overlay ----------
const parts = [], pgeo = new THREE.BoxGeometry(.1, .1, .1);
function burst(x, y, z, col) { for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(pgeo, new THREE.MeshBasicMaterial({ color: col })); m.position.set(x + .5 + (Math.random() - .5) * .8, y + .5 + (Math.random() - .5) * .8, z + .5 + (Math.random() - .5) * .8); m.v = new THREE.Vector3((Math.random() - .5) * 3, Math.random() * 3, (Math.random() - .5) * 3); m.life = .8; scene.add(m); parts.push(m); } }
function updateParts(dt) { for (let i = parts.length - 1; i >= 0; i--) { const m = parts[i]; m.v.y -= 14 * dt; m.position.addScaledVector(m.v, dt); m.scale.setScalar(Math.max(.01, m.life)); if ((m.life -= dt) < 0) { scene.remove(m); m.material.dispose(); parts.splice(i, 1); } } }
let handMesh, handTex = null, sbox, crack;
function setHand() {
  if (!handMesh) return; const h = held(); handMesh.visible = !!h; if (!h) return;
  if (handTex) handTex.dispose(); handTex = new THREE.CanvasTexture(icon(h.id)); handTex.magFilter = handTex.minFilter = THREE.NearestFilter; handMesh.material.map = handTex; handMesh.material.needsUpdate = true;
  const s = IT[h.id].b ? .32 : .55; handMesh.scale.set(s, s, 1);
}
function updateHand(dt, mining) {
  swing = Math.max(0, swing - dt * 4); const w = mining ? Math.sin(performance.now() / 70) * .5 + .5 : Math.sin(swing * Math.PI), bob = Math.sin(P.bob || 0) * .012;
  handMesh.position.set(.42 - w * .1, -.34 + bob - w * .06, -.7); handMesh.rotation.set(-w * 1.1, 0, -.35 + w * .4);
}

// ---------- lighting / main loop ----------
let sunLight, ambLight;
function lighting(dt) {
  tod = (tod + dt / 360) % 1; const a = tod * 6.2832, sun = new THREE.Vector3(Math.cos(a) * .9, Math.sin(a), .35).normalize(), sh = sun.y, day = ss(-.1, .2, sh);
  const hor = mix3([.02, .03, .08], mix3([1, .55, .3], [.7, .85, 1], ss(0, .35, sh)), ss(-.15, .1, sh));
  skyMat.uniforms.uSun.value.copy(sun); skyMat.uniforms.uT.value += dt; blockMat.uniforms.uDay.value = day; blockMat.uniforms.uTime.value += dt; blockMat.uniforms.uFog.value.set(hor[0], hor[1], hor[2]);
  const rd = +$('rd').value * 16; blockMat.uniforms.uFr.value.set(rd * .55, rd * .95);
  sunLight.position.copy(sun).multiplyScalar(60).add(camera.position); sunLight.intensity = Math.max(0, sh) * .9; ambLight.intensity = .25 + day * .45; sky.position.copy(camera.position);
}
function stream() {
  const rd = +$('rd').value, pcx = Math.floor(P.x / 16), pcz = Math.floor(P.z / 16), need = [];
  for (let dx = -rd; dx <= rd; dx++)for (let dz = -rd; dz <= rd; dz++)if (dx * dx + dz * dz <= rd * rd + 1 && !chunks.has(CK(pcx + dx, pcz + dz))) need.push([dx * dx + dz * dz, pcx + dx, pcz + dz]);
  need.sort((a, b) => a[0] - b[0]); need.slice(0, 2).forEach(([, x, z]) => gen(x, z));
  const dl = []; chunks.forEach(c => { const d = (c.cx - pcx) ** 2 + (c.cz - pcz) ** 2; if (d > (rd + 2) ** 2) { if (c.m) { scene.remove(c.m); c.m.geometry.dispose(); } chunks.delete(CK(c.cx, c.cz)); } else if (c.dirty) dl.push([d, c]); });
  dl.sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([, c]) => { c.dirty = false; build(c); });
}
let selMesh;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!ready) return;
  lighting(dt); stream(); physics(dt); atkCd -= dt;
  camera.position.set(P.x, P.y + 1.62 + Math.sin(P.bob || 0) * .02 * (P.ground ? 1 : 0), P.z); camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
  // targeting & mining
  const d = lookDir(), o = camera.position, r = panelOpen ? null : ray(o, d, 6), an = panelOpen ? null : hitAnimal(o, d); let mining = false;
  if (r && (!an || an.t > r.t)) { selMesh.visible = true; selMesh.position.set(r.x + .5, r.y + .5, r.z + .5); } else selMesh.visible = false;
  if (mouseL && !panelOpen && document.pointerLockElement) {
    if (an && (!r || an.t < r.t)) { if (atkCd <= 0) attack(an.a); crack.visible = false; }
    else if (r && BL[get(r.x, r.y, r.z)].hard !== Infinity) {
      const key = r.x + ',' + r.y + ',' + r.z; if (key !== mineKey) { mineKey = key; mineT = 0; }
      const m = mineTime(get(r.x, r.y, r.z)); mineT += dt; mining = true; crack.visible = true; crack.position.copy(selMesh.position); crack.material.opacity = Math.min(.75, mineT / m.t * .75);
      if (Math.random() < dt * 6) noise(.05, 700, .25);
      if (mineT >= m.t) { breakBlock(r.x, r.y, r.z); mineT = 0; mineKey = ''; crack.visible = false; }
    }
  } else { mineT = 0; mineKey = ''; crack.visible = false; }
  updateHand(dt, mining); updateAnimals(dt); updateParts(dt);
  others.forEach(e => { const m = e.m; m.position.x += (e.tx - m.position.x) * Math.min(1, 10 * dt); m.position.y += ((e.ty || 0) - m.position.y) * Math.min(1, 10 * dt); m.position.z += (e.tz - m.position.z) * Math.min(1, 10 * dt); m.rotation.y += ((e.yaw + Math.PI) - m.rotation.y) * Math.min(1, 10 * dt); const mv = Math.hypot(e.tx - m.position.x, e.tz - m.position.z) > .05 ? 1 : 0; m.userData.legs.forEach((l, j) => l.rotation.x = Math.sin(now / 120 + j * Math.PI) * .7 * mv); });
  netT -= dt; if (netT < 0) { netT = .08; send({ t: 'pos', x: P.x, y: P.y, z: P.z, yaw: P.yaw }); }
  $('info').textContent = `XYZ ${P.x.toFixed(1)} ${P.y.toFixed(1)} ${P.z.toFixed(1)}\n접속자 ${others.size + 1}명 · ${tod > .22 && tod < .78 ? '낮' : '밤'}`;
  renderer.render(scene, camera);
}

// ---------- boot ----------
function init(sd, edits) {
  seed = sd; (edits || []).forEach(([k, b]) => { const [x, y, z] = k.split(',').map(Number); addEdit(x, y, z, b); });
  renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight); document.body.prepend(renderer.domElement);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(+$('fov').value, innerWidth / innerHeight, .05, 600); scene.add(camera, entities);
  blockMat = new THREE.ShaderMaterial({ vertexShader: BVS, fragmentShader: BFS, uniforms: { map: { value: atlasTex }, uDay: { value: 1 }, uTime: { value: 0 }, uFog: { value: new THREE.Color() }, uFr: { value: new THREE.Vector2(40, 80) } } });
  skyMat = new THREE.ShaderMaterial({ vertexShader: SVS, fragmentShader: SFS, side: THREE.BackSide, depthWrite: false, uniforms: { uSun: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 0 } } });
  sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), skyMat); sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
  sunLight = new THREE.DirectionalLight(0xfff0d0, .9); ambLight = new THREE.AmbientLight(0xffffff, .6); scene.add(sunLight, ambLight);
  selMesh = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0 })); scene.add(selMesh);
  crack = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false })); scene.add(crack);
  handMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: .3, depthTest: false, fog: false, side: THREE.DoubleSide })); handMesh.renderOrder = 999; camera.add(handMesh);
  for (let dx = -2; dx <= 2; dx++)for (let dz = -2; dz <= 2; dz++)gen(dx, dz); chunks.forEach(c => { c.dirty = false; build(c); });
  P.y = Math.max(ground(.5, .5), 30) + .2; P.x = .5; P.z = .5;
  add('wood_sword'); add('wood_pickaxe'); ready = true; $('load').style.display = 'none'; $('menu').style.display = 'flex'; ui();
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  requestAnimationFrame(frame);
}
// settings persistence
const SET = ['vol', 'mus', 'sfx', 'sens', 'fov', 'rd', 'name'];
try { const s = JSON.parse(localStorage.getItem('bm') || '{}'); SET.forEach(k => { if (s[k] !== undefined) $(k).value = s[k]; }); } catch (e) { }
SET.forEach(k => $(k).addEventListener('input', () => { const s = {}; SET.forEach(j => s[j] = $(j).value); try { localStorage.setItem('bm', JSON.stringify(s)); } catch (e) { } vols(); if (camera) { camera.fov = +$('fov').value; camera.updateProjectionMatrix(); } }));
// input
addEventListener('keydown', e => {
  keys[e.code] = true; if (!ready) return;
  if (e.code === 'KeyE' && !e.repeat) { if (panelOpen) closePanel(); else if (document.pointerLockElement) openPanel(); }
  const n = parseInt(e.key); if (n >= 1 && n <= 9) { sel = n - 1; ui(); }
}); addEventListener('keyup', e => keys[e.code] = false);
addEventListener('wheel', e => { if (!ready || panelOpen) return; sel = (sel + (e.deltaY > 0 ? 1 : 8)) % 9; ui(); });
addEventListener('mousemove', e => { if (document.pointerLockElement) { const k = .0022 * +$('sens').value; P.yaw -= e.movementX * k; P.pitch = clamp(P.pitch - e.movementY * k, -1.55, 1.55); } });
addEventListener('mousedown', e => {
  if (!ready || !document.pointerLockElement || panelOpen) return; audio();
  if (e.button === 0) { mouseL = true; swing = 1; }
  else if (e.button === 2) {
    const r = ray(camera.position, lookDir(), 6); if (!r) return; const b = get(r.x, r.y, r.z);
    if (b === B.crafting_table) openPanel(true, false); else if (b === B.furnace) openPanel(false, true); else place(r);
  }
});
addEventListener('mouseup', e => { if (e.button === 0) mouseL = false; }); addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !panelOpen && ready) $('menu').style.display = 'flex'; else $('menu').style.display = 'none'; if (!document.pointerLockElement) mouseL = false; });
$('play').onclick = () => { audio(); $('menu').style.display = 'none'; lock(); send({ t: 'join', name: $('name').value }); };
// network (falls back to offline single-player)
let started = false; const go = (sd, ed) => { if (started) return; started = true; init(sd, ed); };
try {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.t === 'welcome') { myId = m.id; go(m.seed, m.edits); } else if (m.t === 'players') updateOthers(m.l); else if (m.t === 'block' && ready) { addEdit(m.x, m.y, m.z, m.b); setB(m.x, m.y, m.z, m.b, false); } };
  ws.onerror = () => go(20261220, []);
} catch (e) { }
setTimeout(() => go(20261220, []), 2500);
