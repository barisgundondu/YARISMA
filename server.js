// Canlı Yarışma Butonu: tek dosya, bağımlılık yok. Çalıştır: node server.js
const http = require('http'), os = require('os'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const KEY = (process.env.HOST_KEY || crypto.randomBytes(3).toString('hex')).trim();
const kq = k => String(k || '').replace(/ /g, '+'); // adres çubuğunda + işareti boşluğa dönüşür, geri çevir

const S = { phase: 'idle', winner: null, reaction: 0, locked: [], players: {} };
let openedAt = 0;
const clients = new Set();

const pub = () => JSON.stringify({
  phase: S.phase, winner: S.winner, reaction: S.reaction, locked: S.locked,
  scores: Object.fromEntries(Object.entries(S.players).map(([n, p]) => [n, p.score]))
});
const push = () => { const d = 'data: ' + pub() + '\n\n'; clients.forEach(r => r.write(d)); };

function lanUrls() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces()))
    for (const i of list) if (i.family === 'IPv4' && !i.internal) out.push('http://' + i.address + ':' + PORT);
  return out;
}

function buzz(name) {
  if (S.phase !== 'open' || !S.players[name] || S.locked.includes(name)) return false; // ilk gelen kazanır
  S.phase = 'won'; S.winner = name;
  S.reaction = Number(process.hrtime.bigint() - openedAt) / 1e6;
  return true;
}

function host(a, b) {
  if (a === 'open' && S.phase === 'idle') { S.phase = 'open'; S.winner = null; openedAt = process.hrtime.bigint(); }
  else if (a === 'wrong' && S.phase === 'won') { S.locked.push(S.winner); S.winner = null; S.phase = 'open'; openedAt = process.hrtime.bigint(); }
  else if (a === 'right' && S.phase === 'won') { S.players[S.winner].score++; }
  else if (a === 'reset') { S.phase = 'idle'; S.winner = null; S.locked = []; }
  else if (a === 'kick' && S.players[b.name]) { delete S.players[b.name]; if (S.winner === b.name) { S.winner = null; S.phase = 'idle'; } }
  else if (a === 'scores') { Object.values(S.players).forEach(p => p.score = 0); }
}

const CSS = `*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#15140f;color:#f1eee4;padding:16px;max-width:760px;margin-inline:auto}
button{font:inherit;border-radius:10px;border:1px solid #4a4738;background:#26241b;color:inherit;padding:12px 14px;cursor:pointer}
input{font:inherit;padding:14px;border-radius:10px;border:1px solid #4a4738;background:#1d1c15;color:inherit;width:100%}
.big{font-size:clamp(2rem,9vw,3.4rem);font-weight:800;text-align:center}.mute{color:#a39e8f;text-align:center}`;

const ICON180 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAIAAACyr5FlAAAEKklEQVR42u3dvdETMRQFUH8aIhISSOiBNojphhrohpg26IESiGmAYH+00n3SuTHMIHH2Ptlee98+ffzwEvlfmi0QOAQOgUPgEDgEDoFD4BA4BA4ROAQOgUPgEDgEDoFD4BA4BA4ROAQOgUMeyLs9l/3+x9ezf+Xv91+77dLbJt94u6CBlZVxdAexG5TVcAwDsQOUdXBMZ7EekfI4okwspqQwjnAWCxApiaMQi9JEiuEoyqIokUaGVdRujjVYlKuQAjgekvH788/jf/jLn28b+ojG0ZfFKQ0jrcQSycXRRUZHEI9CyfQRiuOmjAEmuisJ9BGHoyKLVYlk4bgjYzqLXkRyfAThuCwjikUXIiE+UnBckxHL4j6RBB8ROC7IKMHiJpHpPhoZY3Lh3zz9feFGBh+JY+XsyuuyuDliZs2XRkZ+hczqj7bkblpRYRynLoX1ZFxY15TyaGTwkYKDjEI+2hq75vxRHsdx+PvIOLvekeXRyOCjzFjZU0bm2gfhOIh9ZxmndmBMebQcGZK2q63cRaM81hkrBkrd4dJcK/pjDg6njdInj+YSUR4TcKiN6uXRNr84lEeNl7KSlqdwHOk6tdGrPB6aLJpDxuJQG2uUh+aQMBxqo8SOaQ4ZiMN7X7PSfecnNIeZUmXfjBWBQ6bjcOBY6dgxujkcOArtnrEicAgcEorDaXSxM+nQ5nAarbWHxorAIXAIHAKHwCFwCBwCh8AhcIjAIXAIHLIMji6Pfd88I/ewJ47Ap7FvmI7/C8aKwCFwSGEczqSFdq8zDmfSZU6jxorAIVVwOHZU2bf+OBw71jhwGCuSh8NkKbFjmkPG4jgy/JRH39p44qinOWQ4DuVRvTY0hwTjUB7J+/MgDu+Gjclz+9w2vzjUxjQcyqNubaQcSJVH5p60ENp8XNiNp4u5uVZ0xkwcTh5Fd7VFrUR5hAyUuLHCR9rax+E4jn1PH8dXPWxMD20OPgrJeCV/8LaPj9iVjsZxCv4OPk6tcfDrvgnNwUcJGdPGCh/5Ml5VbvZZz0eJFU3DcfZSWMnH2bXMeov57dPHDxO36cIDyUo/C+wC8YkfPkweKxdWXrdCasmIOHNs4qOcjPlj5c58qTJirlFO+Cg7BcfrxgNRY4lcbriQmxyCcLzuPTA3isidwZdz+0sWjtftBypPJ3LzPBR1Y1QcjrpEVmIRjePV6ZnsA5R0eemUeSdlLo5ePp6A0ve1dOw9ttE4niByzcpD76yE33pdAMdzPuYm/6b8GjgWI1LluxrNnlrFCs1RvULK4S6JoxyRop1XGEcJIqVHYXkcmUrWOB6tgyOEyErfGl8NxxQoq/6MwMo4HoWyw+9K7ILjvpUNf2VkUxxyJH7BWOAQOAQOgUPgEDgEDoFD4BA4ROAQOAQOgUPgEDgEDoFD4BA4ROAQOORG/gG+obQSzFV1KgAAAABJRU5ErkJggg==', 'base64'), ICON512 = Buffer.from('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', 'base64');

const PLAYER = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Yarışma</title><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><meta name="theme-color" content="#15140f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Yarışma"><style>${CSS}
#buzz{width:min(78vw,60vh);aspect-ratio:1;border-radius:50%;border:0;font-size:2rem;font-weight:800;color:#fff;background:#5d5a4d;display:block;margin:24px auto;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#buzz.go{background:#1f9d55;box-shadow:0 8px 0 #146b39}#buzz.go:active{transform:translateY(6px);box-shadow:none}
#buzz.me{background:#f2b705;color:#000}#buzz.no{background:#c0392b;opacity:.8}</style>
<div id="join"><h2>Yarışmaya katıl</h2><input id="nm" maxlength="16" placeholder="Adın" autocomplete="off"><p></p><button id="jb" style="width:100%">Katıl</button><p id="err" class="mute"></p></div>
<div id="game" hidden><div class="mute" id="who"></div><div class="big" id="msg"></div><button id="buzz" disabled>Bekle</button><div class="mute" id="sc"></div></div>
<script>
document.addEventListener('pointerdown',function(){try{navigator.wakeLock.request('screen').catch(function(){})}catch(e){}},{once:true});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js');
var me=localStorage.getItem('yname')||'',st=null;
function post(u,b){return fetch(u,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json()})}
function join(n){return post('/api/join',{name:n}).then(function(r){if(r.ok){me=n;localStorage.setItem('yname',n);show()}else{document.getElementById('err').textContent=r.error||'Hata'}})}
function show(){document.getElementById('join').hidden=true;document.getElementById('game').hidden=false;document.getElementById('who').textContent=me;render()}
document.getElementById('jb').onclick=function(){var n=document.getElementById('nm').value.trim();if(n)join(n)};
document.getElementById('nm').onkeydown=function(e){if(e.key==='Enter')document.getElementById('jb').click()};
var b=document.getElementById('buzz');
b.addEventListener('pointerdown',function(e){e.preventDefault();if(b.className==='go'){if(navigator.vibrate)navigator.vibrate(40);post('/api/buzz',{name:me})}});
function render(){if(!st||!me)return;var m=document.getElementById('msg'),l=st.locked.indexOf(me)>=0;
 if(!(me in st.scores)){join(me);return}
 if(st.phase==='idle'){b.className='';b.textContent='Bekle';m.textContent='Soru okunuyor…'}
 else if(st.phase==='open'){if(l){b.className='no';b.textContent='Kilitli';m.textContent='Bu soruda elendin'}else{b.className='go';b.textContent='BAS!';m.textContent='Hızlı ol!'}}
 else{if(st.winner===me){b.className='me';b.textContent='SEN!';m.textContent='İlk sen bastın 🎉'}else{b.className='no';b.textContent='Kilitli';m.textContent=st.winner+' önce bastı'}}
 document.getElementById('sc').textContent='Puanın: '+st.scores[me]}
var es=new EventSource('/events');es.onmessage=function(e){st=JSON.parse(e.data);render()};
if(me)join(me);
</script></html>`;

const HOST = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sunucu paneli</title><link rel="manifest" href="/manifest-host.webmanifest?key=__KEY__"><link rel="apple-touch-icon" href="/icon-180.png"><meta name="theme-color" content="#15140f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Sunucu"><style>${CSS}
.board{border:2px dashed #4a4738;border-radius:16px;padding:22px 8px;margin:12px 0}.board.open{border:2px solid #1f9d55}.board.won{border:2px solid #f2b705;background:#f2b7051f}
.row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.p{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;border:1px solid #38362b;border-radius:10px;margin:6px 0}
.p.w{border-color:#f2b705}.go{background:#1f9d55;border-color:#1f9d55;font-weight:700}.rs{background:#c0392b;border-color:#c0392b}button:disabled{opacity:.35}</style>
<h2 style="margin:0">Sunucu paneli</h2><div class="mute" style="text-align:left" id="url"></div>
<div class="board" id="bd"><div class="big" id="big"></div><div class="mute" id="sm"></div></div>
<div class="row"><button class="go" id="open">▶ Butonları aç</button><button id="wrong">✕ Yanlış, tekrar aç</button><button id="right">✓ Doğru +1</button><button class="rs" id="reset">↺ Yeni soru</button></div>
<div id="list"></div><button id="zero">Puanları sıfırla</button>
<script>
document.addEventListener('pointerdown',function(){try{navigator.wakeLock.request('screen').catch(function(){})}catch(e){}},{once:true});
var KEY=__KEYJS__,st=null,prev='idle',ac=null;
function act(a,extra){var b=Object.assign({key:KEY,action:a},extra||{});return fetch('/api/host',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)})}
function beep(f){try{ac=ac||new AudioContext();var o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.2,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.5);o.start();o.stop(ac.currentTime+.5)}catch(e){}}
['open','wrong','right','reset'].forEach(function(a){document.getElementById(a).onclick=function(){if(a==='open')beep(440);act(a)}});
document.getElementById('zero').onclick=function(){if(confirm('Tüm puanlar sıfırlansın mı?'))act('scores')};
fetch('/api/info').then(function(r){return r.json()}).then(function(i){document.getElementById('url').textContent='Arkadaşların şu adrese girsin: '+i.urls.join('  veya  ')});
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function render(){var bd=document.getElementById('bd'),big=document.getElementById('big'),sm=document.getElementById('sm');bd.className='board '+st.phase;
 if(st.phase==='idle'){big.textContent='Soru bekleniyor';sm.textContent='Soruyu oku, sonra butonları aç'}
 else if(st.phase==='open'){big.textContent='Basın!';sm.textContent=st.locked.length?'Kilitli: '+st.locked.join(', '):'İlk basan kazanır'}
 else{big.textContent='🔔 '+st.winner;sm.textContent=(st.reaction/1000).toFixed(2)+' sn içinde bastı'}
 if(st.phase==='won'&&prev!=='won')beep(880);prev=st.phase;
 document.getElementById('open').disabled=st.phase!=='idle';document.getElementById('wrong').disabled=document.getElementById('right').disabled=st.phase!=='won';
 var names=Object.keys(st.scores);document.getElementById('list').innerHTML=names.length?names.map(function(n){return '<div class="p '+(n===st.winner?'w':'')+'"><span>'+esc(n)+(st.locked.indexOf(n)>=0?' 🔒':'')+'</span><span>'+st.scores[n]+' puan <button data-k="'+esc(n)+'">çıkar</button></span></div>'}).join(''):'<p class="mute">Henüz kimse katılmadı.</p>';
 document.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){act('kick',{name:b.dataset.k})}})}
var es=new EventSource('/events');es.onmessage=function(e){st=JSON.parse(e.data);render()};
</script></html>`;

function body(req) {
  return new Promise(res => { let d = ''; req.on('data', c => { d += c; if (d.length > 2000) req.destroy(); }); req.on('end', () => { try { res(JSON.parse(d || '{}')); } catch { res({}); } }); });
}
const json = (res, o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };

function mani(res, name, short, start) {
  res.writeHead(200, { 'content-type': 'application/manifest+json' });
  res.end(JSON.stringify({ name, short_name: short, start_url: start, scope: '/', display: 'standalone', orientation: 'portrait',
    background_color: '#15140f', theme_color: '#15140f',
    icons: [{ src: '/icon-180.png', sizes: '180x180', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] }));
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'GET' && u.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(PLAYER); }
  if (req.method === 'GET' && u.pathname === '/host') {
    if (kq(u.searchParams.get('key')) !== KEY) { res.writeHead(403); return res.end('Anahtar gerekli. Terminaldeki sunucu adresini kullan.'); }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(HOST.replace('__KEY__', encodeURIComponent(KEY)).replace('__KEYJS__', JSON.stringify(KEY).replace(/</g, '\\u003c')));
  }
  if (req.method === 'GET' && u.pathname === '/manifest.webmanifest') return mani(res, 'Yarışma Butonu', 'Yarışma', '/');
  if (req.method === 'GET' && u.pathname === '/manifest-host.webmanifest') return mani(res, 'Yarışma Sunucusu', 'Sunucu', '/host?key=' + encodeURIComponent(kq(u.searchParams.get('key'))));
  if (req.method === 'GET' && u.pathname === '/icon-180.png') { res.writeHead(200, { 'content-type': 'image/png' }); return res.end(ICON180); }
  if (req.method === 'GET' && u.pathname === '/icon-512.png') { res.writeHead(200, { 'content-type': 'image/png' }); return res.end(ICON512); }
  if (req.method === 'GET' && u.pathname === '/sw.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end("self.addEventListener('fetch',function(){});"); }
  if (req.method === 'GET' && u.pathname === '/api/info') { const h = req.headers.host || ''; const proto = req.headers['x-forwarded-proto'] || 'http';
    return json(res, { urls: /^(localhost|127\.|\[::1\])/.test(h) ? lanUrls() : [proto + '://' + h] }); }
  if (req.method === 'GET' && u.pathname === '/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive', 'x-accel-buffering': 'no' });
    res.write('data: ' + pub() + '\n\n'); clients.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    return req.on('close', () => { clients.delete(res); clearInterval(ping); });
  }
  if (req.method === 'POST') {
    const b = await body(req);
    if (u.pathname === '/api/join') {
      const n = String(b.name || '').trim().slice(0, 16);
      if (!n) return json(res, { ok: false, error: 'İsim gerekli' });
      if (!S.players[n]) S.players[n] = { score: 0 };
      push(); return json(res, { ok: true });
    }
    if (u.pathname === '/api/buzz') { const ok = buzz(String(b.name || '')); if (ok) push(); return json(res, { ok }); }
    if (u.pathname === '/api/host') {
      if (String(b.key || '').trim() !== KEY) return json(res, { ok: false }, 403);
      host(b.action, b); push(); return json(res, { ok: true });
    }
  }
  res.writeHead(404); res.end('yok');
}).listen(PORT, '0.0.0.0', () => {
  console.log('\n🔔 Yarışma sunucusu çalışıyor\n');
  console.log('Sunucu paneli (sadece sen): http://localhost:' + PORT + '/host?key=' + encodeURIComponent(KEY));
  const l = lanUrls();
  console.log('Arkadaşların için adres   : ' + (l.length ? l.join('  |  ') : 'http://localhost:' + PORT) + '\n');
});
