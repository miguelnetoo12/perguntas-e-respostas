(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const pick = a => a[Math.floor(Math.random()*a.length)];
const shuffle = a => { for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const clamp = (x,a,b) => Math.max(a, Math.min(b, x));
const store = { get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} } };
const fmtPop = k => k >= 1000 ? (k/1000).toLocaleString('pt-BR',{maximumFractionDigits:1}) + ' milhão' + (k>=2000?'es':'') : Math.round(k) + ' mil';

/* ================= Som ================= */
let AC=null, soundOn = store.get('vb_sound', true);
function audio(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(AC && AC.state==='suspended') AC.resume().catch(()=>{}); return AC; }
function tone(f,d,type='triangle',v=.14,w=0){ if(!soundOn) return; const a=audio(); if(!a) return; try{ const o=a.createOscillator(), g=a.createGain(), t=a.currentTime+w; o.type=type; o.frequency.setValueAtTime(f,t); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0008,t+d); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t+d+.03); }catch(e){} }
const SFX = { ok(){ [523,659,784].forEach((f,i)=>tone(f,.16,'triangle',.15,i*.08)); }, bad(){ tone(196,.35,'sawtooth',.1); },
  rattle(){ tone(rnd(300,500),.04,'square',.05); }, hop(){ tone(700,.07,'sine',.1); }, stamp(){ tone(120,.12,'square',.14); tone(90,.15,'sine',.12,.03); },
  luck(){ [880,660,990].forEach((f,i)=>tone(f,.14,'triangle',.13,i*.09)); }, win(){ [523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.24,'triangle',.15,i*.12)); } };
function renderSound(){ $('#soundBtn').textContent = soundOn ? '🔊 Som' : '🔇 Mudo'; }
$('#soundBtn').addEventListener('click', () => { soundOn=!soundOn; store.set('vb_sound', soundOn); renderSound(); });
$('#fsBtn').addEventListener('click', () => { try{ if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); else { const p=document.documentElement.requestFullscreen?.(); if(p&&p.catch) p.catch(()=>{}); } }catch(e){} });

/* ================= Dados do Brasil ================= */
const UFS = Object.keys(ESTADOS);
const CAPITAL_NAME = {ES:'Vitória', SC:'Florianópolis', DF:'Brasília'};
const CAPITAL_POP = {ES:322, SC:537, DF:2817};
UFS.forEach(uf => { const e = ESTADOS[uf]; e.capital = CAPITAL_NAME[uf] || e.cid[0][0]; e.capPop = CAPITAL_POP[uf] || e.cid[0][1]; });
const CAP_COORD = {AC:[-9.97,-67.81],RO:[-8.76,-63.90],AM:[-3.12,-60.02],RR:[2.82,-60.67],AP:[0.03,-51.07],PA:[-1.46,-48.50],MA:[-2.53,-44.30],PI:[-5.09,-42.80],CE:[-3.73,-38.52],RN:[-5.79,-35.21],PB:[-7.12,-34.86],PE:[-8.05,-34.88],AL:[-9.67,-35.74],SE:[-10.91,-37.07],BA:[-12.97,-38.50],MG:[-19.92,-43.94],ES:[-20.32,-40.34],RJ:[-22.91,-43.17],SP:[-23.55,-46.63],PR:[-25.43,-49.27],SC:[-27.60,-48.55],RS:[-30.03,-51.23],MS:[-20.47,-54.62],MT:[-15.60,-56.10],TO:[-10.18,-48.33],GO:[-16.68,-49.26],DF:[-15.79,-47.89]};
const FULL_ROUTE = ['AC','RO','AM','RR','AP','PA','MA','PI','CE','RN','PB','PE','AL','SE','BA','MG','ES','RJ','SP','PR','SC','RS','MS','MT','TO','GO','DF'];
const ROUTES = {
  completa: FULL_ROUTE,
  media: ['AC','AM','RR','AP','PA','MA','CE','RN','PE','AL','BA','MG','RJ','SP','PR','RS','MT','DF'],
  curta: ['AM','PA','MA','CE','PE','BA','RJ','SP','RS','MS','GO','DF'],
};
const REG_NAME = r => REGIOES[r].nome;
// artigo de cada estado: "do Acre", "da Bahia", "de Goiás"
const ART = {AC:'o',AL:'',AP:'o',AM:'o',BA:'a',CE:'o',DF:'o',ES:'o',GO:'',MA:'o',MT:'',MS:'',MG:'',PA:'o',PB:'a',PR:'o',PE:'',PI:'o',RJ:'o',RN:'o',RS:'o',RO:'',RR:'',SC:'',SP:'',SE:'',TO:'o'};
const deUF = uf => ({o:'do ',a:'da ','':'de '}[ART[uf]]) + ESTADOS[uf].nome;
const emUF = uf => ({o:'no ',a:'na ','':'em '}[ART[uf]]) + ESTADOS[uf].nome;
const proj = (lat, lon) => [ (lon - MAP.proj.lon0)/MAP.proj.res*MAP.proj.kx*MAP.proj.scale, (MAP.proj.lat0 - lat)/MAP.proj.res*MAP.proj.scale ];

/* ================= Perguntas ================= */
const CATS = {
  estados:{icon:'🗺️', nome:'Estados e capitais'},
  geografia:{icon:'🌎', nome:'Geografia', bank:GEOGRAFIA},
  historia:{icon:'📜', nome:'História', bank:HISTORIA},
  ciencias:{icon:'🔬', nome:'Ciências', bank:CIENCIAS},
  matematica:{icon:'🧮', nome:'Matemática'},
  filmes:{icon:'🎬', nome:'Filmes', bank:FILMES},
  basico:{icon:'🌱', nome:'Fáceis (aquecimento)', bank:BASICO},
  custom:{icon:'✏️', nome:'Minhas perguntas'},
};
function qEstados(curUF){
  const kind = pick(['capital','capital','regiao','sigla','maior','cidade']);
  const uf = curUF && Math.random()<0.5 ? curUF : pick(UFS); const e = ESTADOS[uf];
  const others = n => shuffle(UFS.filter(u=>u!==uf)).slice(0,n);
  if(kind==='capital'){ const same = shuffle(UFS.filter(u=>u!==uf && ESTADOS[u].reg===e.reg)); const pool = same.concat(others(5)).filter((u,i,a)=>a.indexOf(u)===i).slice(0,3);
    return {text:`Qual é a capital ${deUF(uf)}?`, options:[e.capital, ...pool.map(u=>ESTADOS[u].capital)]}; }
  if(kind==='regiao'){ const regs = Object.keys(REGIOES).filter(r=>r!==e.reg); return {text:`Em que região do Brasil fica ${e.nome}?`, options:[REG_NAME(e.reg), ...shuffle(regs).slice(0,3).map(REG_NAME)]}; }
  if(kind==='sigla'){ return {text:`Qual estado tem a sigla ${uf}?`, options:[e.nome, ...others(3).map(u=>ESTADOS[u].nome)]}; }
  if(kind==='maior'){ const four = shuffle(UFS.slice()).slice(0,4).sort((a,b)=>ESTADOS[b].pop-ESTADOS[a].pop);
    return {text:'Qual destes estados tem MAIS habitantes?', options:four.map(u=>ESTADOS[u].nome)}; }
  const city = pick(e.cid.filter(c=>c[0]!==e.capital))[0];
  return {text:`Qual destas cidades fica ${emUF(uf)}?`, options:[city, ...others(3).map(u=>pick(ESTADOS[u].cid.filter(c=>c[0]!==city))[0])]};
}
function qMat(){
  const kind = pick(['mul','add','sub','div','pct','sq']); let t, a, b, ans;
  if(kind==='mul'){ a=rnd(6,15); b=rnd(3,12); ans=a*b; t=`${a} × ${b}`; }
  else if(kind==='add'){ a=rnd(120,800); b=rnd(45,600); ans=a+b; t=`${a} + ${b}`; }
  else if(kind==='sub'){ a=rnd(300,950); b=rnd(45,a-50); ans=a-b; t=`${a} − ${b}`; }
  else if(kind==='div'){ b=rnd(3,12); ans=rnd(6,20); a=b*ans; t=`${a} ÷ ${b}`; }
  else if(kind==='pct'){ const p=pick([10,20,25,50,75]); a=20*rnd(2,25); ans=p*a/100; t=`${p}% de ${a}`; }
  else { a=rnd(4,16); ans=a*a; t=`${a}²`; }
  const w = new Set(); shuffle([1,-1,2,-2,10,-10,5]).forEach(d=>{ if(w.size<3 && ans+d>=0 && ans+d!==ans) w.add(ans+d); });
  return {text:`Quanto é ${t}?`, options:[String(ans), ...[...w].map(String)]};
}
function parseCustom(text){ return text.split('\n').map(l=>l.split(/[;|]/).map(s=>s.trim()).filter(Boolean)).filter(p=>p.length>=3).map(p=>({text:p[0], options:p.slice(1,5)})); }
let pools = {};
function drawQuestion(curUF){
  const cat = pick(G.cats);
  let q;
  if(cat==='estados') q = qEstados(curUF);
  else if(cat==='matematica') q = qMat();
  else {
    if(!pools[cat] || !pools[cat].length) pools[cat] = shuffle(cat==='custom' ? parseCustom(cfg.custom) : CATS[cat].bank.map(r=>({text:r[0], options:r.slice(1)})));
    q = pools[cat].pop();
  }
  const opts = shuffle(q.options.map((t,i)=>({t, ok:i===0})));
  return {cat, text:q.text, options:opts.map(o=>o.t), correct:opts.findIndex(o=>o.ok)};
}

/* ================= Configuração ================= */
const COLORS = ['#e4572e','#2e86de','#f2b53a','#27ae60','#8e44ad','#e84393'];
const TOKENS = ['🚌','🚗','✈️','🚲','🛶','🚂','🛵','⛵'];
let cfg = Object.assign({teams:[{name:'Equipe Laranja',tok:'🚌'},{name:'Equipe Azul',tok:'✈️'},{name:'Equipe Amarela',tok:'🚗'},{name:'Equipe Verde',tok:'🛶'}],
  route:'media', cats:['estados','geografia','historia','ciencias','matematica'], time:30,
  custom:'Quanto é 12 × 12? ; 144 ; 124 ; 132 ; 154\nQual é o maior planeta do Sistema Solar? ; Júpiter ; Saturno ; Terra ; Netuno'}, store.get('vb_cfg', {}));
const saveCfg = () => store.set('vb_cfg', cfg);
function renderSetup(){
  const list = $('#teamList'); list.innerHTML = '';
  cfg.teams.forEach((t,i) => {
    const row = document.createElement('div'); row.className='team-row';
    row.innerHTML = `<span class="tok" style="--c:${COLORS[i]};background:${COLORS[i]}">${t.tok}</span>
      <input type="text" maxlength="24" value="${esc(t.name)}" aria-label="Nome da equipe ${i+1}">
      <div class="tok-pick">${TOKENS.slice(0,5).map(k=>`<button data-k="${k}" class="${t.tok===k?'on':''}" aria-label="Veículo ${k}">${k}</button>`).join('')}</div>
      <button class="x" aria-label="Remover equipe" ${cfg.teams.length<=2?'disabled':''}>✕</button>`;
    row.querySelector('input').addEventListener('input', e => { t.name = e.target.value; saveCfg(); });
    row.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { t.tok = b.dataset.k; saveCfg(); renderSetup(); }));
    row.querySelector('.x').addEventListener('click', () => { if(cfg.teams.length>2){ cfg.teams.splice(i,1); saveCfg(); renderSetup(); } });
    list.appendChild(row);
  });
  $('#addTeam').disabled = cfg.teams.length >= 6;
  $('#tCount').textContent = `(${cfg.teams.length} de 6)`;
  document.querySelectorAll('#routeSeg button').forEach(b=>b.classList.toggle('on', b.dataset.v===cfg.route));
  document.querySelectorAll('#timeSeg button').forEach(b=>b.classList.toggle('on', +b.dataset.v===cfg.time));
  $('#catChips').innerHTML = Object.entries(CATS).map(([id,c])=>`<button data-c="${id}" class="${cfg.cats.includes(id)?'on':''}" aria-pressed="${cfg.cats.includes(id)}">${c.icon} ${c.nome}</button>`).join('');
  $('#catChips').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const c = b.dataset.c; if(cfg.cats.includes(c)){ if(cfg.cats.length>1) cfg.cats = cfg.cats.filter(x=>x!==c); } else cfg.cats.push(c); saveCfg(); renderSetup(); }));
  $('#customField').style.display = cfg.cats.includes('custom') ? '' : 'none';
  $('#custom').value = cfg.custom;
}
$('#addTeam').addEventListener('click', () => {
  const names = ['Equipe Laranja','Equipe Azul','Equipe Amarela','Equipe Verde','Equipe Roxa','Equipe Rosa'];
  const used = new Set(cfg.teams.map(t=>t.tok));
  cfg.teams.push({name: names[cfg.teams.length] || `Equipe ${cfg.teams.length+1}`, tok: TOKENS.find(k=>!used.has(k)) || '🚌'}); saveCfg(); renderSetup();
});
document.querySelectorAll('#routeSeg button').forEach(b => b.addEventListener('click', () => { cfg.route = b.dataset.v; saveCfg(); renderSetup(); }));
document.querySelectorAll('#timeSeg button').forEach(b => b.addEventListener('click', () => { cfg.time = +b.dataset.v; saveCfg(); renderSetup(); }));
$('#custom').addEventListener('input', e => { cfg.custom = e.target.value; saveCfg(); });

/* ================= Jogo ================= */
let G = null;
const LUCK = [
  {t:'🌬️ Vento a favor! Avance 2 capitais.', f:tm=>({move:2})},
  {t:'✈️ Pegou um voo promocional! Avance 3 capitais.', f:tm=>({move:3})},
  {t:'🛞 O pneu furou na estrada. Volte 1 capital.', f:tm=>({move:-1})},
  {t:'🌧️ Estrada alagada pela chuva. Volte 2 capitais.', f:tm=>({move:-2})},
  {t:'🃏 Ganhou um coringa! Use para pular uma pergunta e jogar o dado direto.', f:tm=>{ tm.jokers++; return {}; }},
  {t:'🧭 Achou um atalho no mapa: na próxima vez, o dado vale o DOBRO.', f:tm=>{ tm.double = true; return {}; }},
  {t:'😴 Cochilou no ônibus e perdeu a parada: fica uma vez sem jogar.', f:tm=>{ tm.skip = true; return {}; }},
  {t:'🎒 Um guia local ensinou tudo sobre a região: ganhou um coringa.', f:tm=>{ tm.jokers++; return {}; }},
  {t:'🚦 Engarrafamento! Nada acontece, mas dá tempo de tirar uma foto. 📸', f:tm=>({})},
];
function luckNodes(n){ const s = new Set(); for(let i=3;i<n-1;i+=3) s.add(i); return s; }

function startGame(){
  const names = cfg.teams.map(t=>t.name.trim());
  if(names.some(n=>!n)){ $('#setupErr').textContent='Dê um nome para todas as equipes.'; return; }
  if(new Set(names.map(n=>n.toLowerCase())).size!==names.length){ $('#setupErr').textContent='Duas equipes estão com o mesmo nome.'; return; }
  if(cfg.cats.includes('custom') && cfg.cats.length===1 && !parseCustom(cfg.custom).length){ $('#setupErr').textContent='Escreva pelo menos uma pergunta em "Minhas perguntas".'; return; }
  $('#setupErr').textContent=''; audio();
  const route = ROUTES[cfg.route];
  G = {route, luck:luckNodes(route.length), cats:cfg.cats.filter(c=>c!=='custom' || parseCustom(cfg.custom).length), time:cfg.time,
    teams:cfg.teams.map((t,i)=>({id:i, name:names[i], tok:t.tok, color:COLORS[i], pos:0, jokers:1, double:false, skip:false, stamps:[route[0]], right:0, wrong:0})),
    turn:0, phase:'ask', q:null, winner:null, order:[], round:1};
  pools = {};
  showScreen('game'); renderMap(); beginTurn();
}

/* ---- mapa ---- */
// capitais do litoral do Nordeste e do Sudeste ficam com o nome do lado do mar; Brasília acima, para não cobrir Goiânia
const LBL_RIGHT = new Set(['RN','PB','PE','AL','SE','ES','BA','CE']);
function labelSVG(uf, cx, cy, last){
  const name = esc(ESTADOS[uf].capital);
  if(LBL_RIGHT.has(uf)) return `<text class="lbl" x="${cx+75}" y="${cy}" font-size="50" dominant-baseline="central">${name}</text>`;
  if(uf==='DF') return `<text class="lbl" x="${cx}" y="${cy-110}" font-size="60" text-anchor="middle">${name}</text>`;
  if(uf==='GO') return `<text class="lbl" x="${cx-75}" y="${cy+20}" font-size="50" text-anchor="end">${name}</text>`;
  return `<text class="lbl" x="${cx}" y="${cy+(last?130:105)}" font-size="50" text-anchor="middle">${name}</text>`;
}
function renderMap(){
  const [x,y,w,h] = MAP.viewBox; const pad = 120, padR = 520;
  const pts = G.route.map(uf => proj(...CAP_COORD[uf]));
  const routeD = 'M' + pts.map(p=>p.map(v=>v.toFixed(0)).join(' ')).join(' L');
  const nodes = G.route.map((uf,i) => { const [cx,cy] = pts[i]; const last = i===G.route.length-1, first = i===0, luck = G.luck.has(i);
    const fill = last ? '#c8372d' : first ? '#1f2a2a' : luck ? '#f2b53a' : '#0f3d3e';
    return `<g class="node"><circle class="base" cx="${cx}" cy="${cy}" r="${last?74:52}" fill="${fill}"/>
      <text x="${cx}" y="${cy}" font-size="${last?62:46}" text-anchor="middle" dominant-baseline="central" ${luck&&!last?'fill="#2a1d00"':''}>${last?'★':luck?'?':i+1}</text>
      ${labelSVG(uf, cx, cy, last)}</g>`; }).join('');
  $('#mapbox').innerHTML = `<svg class="map" viewBox="${x-pad} ${y-pad} ${w+pad+padR} ${h+2*pad}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Mapa do Brasil com a rota pelas capitais">
    ${UFS.map(uf=>`<path d="${MAP.paths[uf]}" fill="var(--land)" shape-rendering="crispEdges"/>`).join('')}
    <path d="${MAP.borders}" stroke="#fffaf0" stroke-width="8" fill="none"/>
    <path d="${MAP.coast}" stroke="#7a9a9c" stroke-width="8" fill="none"/>
    <path class="route" d="${routeD}"/>
    ${nodes}
    <g id="tokens">${G.teams.map(t=>`<g class="token" id="tk${t.id}"><circle r="62" fill="${t.color}"/><text font-size="70" text-anchor="middle" dominant-baseline="central">${t.tok}</text></g>`).join('')}</g>
  </svg>`;
  placeTokens();
}
function placeTokens(){
  const groups = {}; G.teams.forEach(t => (groups[t.pos] = groups[t.pos] || []).push(t));
  Object.entries(groups).forEach(([pos, ts]) => {
    const [cx,cy] = proj(...CAP_COORD[G.route[pos]]);
    ts.forEach((t,i) => {
      const ang = (i/ts.length)*Math.PI*2 - Math.PI/2, rad = ts.length>1 ? 95 : 0;
      const el = document.getElementById('tk'+t.id);
      el.setAttribute('transform', `translate(${(cx+Math.cos(ang)*rad).toFixed(0)} ${(cy+Math.sin(ang)*rad - (ts.length>1?0:95)).toFixed(0)})`);
      el.classList.toggle('active', t.id===cur().id);
    });
  });
  const tokG = document.getElementById('tokens'); const act = document.getElementById('tk'+cur().id); if(tokG && act) tokG.appendChild(act);
}
const cur = () => G.teams[G.turn];

/* ---- painel ---- */
function renderTeams(){
  const n = G.route.length-1;
  $('#teams').innerHTML = G.teams.map(t => `<div class="trow ${t.id===cur().id?'cur':''}" style="--c:${t.color}">
    <span class="tok" style="--c:${t.color};background:${t.color}">${t.tok}</span>
    <div><div class="nm">${esc(t.name)}</div><div class="pr"><i style="width:${t.pos/n*100}%"></i></div></div>
    <div class="meta">📍 ${esc(ESTADOS[G.route[t.pos]].capital)}<br>${t.pos}/${n} · 🃏 ${t.jokers}${t.double?' · 🧭×2':''}${t.skip?' · 😴':''}</div></div>`).join('');
}
function turnHead(){
  const t = cur();
  return `<div class="turn"><span class="tok" style="--c:${t.color};background:${t.color}">${t.tok}</span><div><div class="eyebrow">Rodada ${G.round} · vez de</div><h2>${esc(t.name)}</h2></div></div>`;
}
let timerRaf = 0;
function beginTurn(){
  cancelAnimationFrame(timerRaf);
  const t = cur();
  placeTokens(); renderTeams();
  if(t.skip){
    t.skip = false; G.phase = 'skip';
    $('#turnCard').innerHTML = `${turnHead()}<div class="card-luck">😴 ${esc(t.name)} está sem jogar nesta vez (cochilou no ônibus).</div>
      <div class="actions-row"><button class="btn gold" id="nextBtn">Próxima equipe (Enter)</button></div>`;
    $('#nextBtn').addEventListener('click', endTurn); return;
  }
  G.phase = 'ask'; G.q = drawQuestion(G.route[t.pos]);
  const q = G.q; const cat = CATS[q.cat];
  $('#turnCard').innerHTML = `${turnHead()}
    <div class="qcard" style="margin-top:14px"><span class="cat">${cat.icon} ${cat.nome}</span>
      <div class="q">${esc(q.text)}</div>
      <div class="opts">${q.options.map((o,i)=>`<button class="opt" data-i="${i}"><span class="l">${'ABCD'[i]}</span><span>${esc(o)}</span></button>`).join('')}</div>
      ${G.time ? '<div class="timer"><i id="tbar"></i></div>' : ''}
      <div id="fb"></div>
      <div class="actions-row">${t.jokers ? `<button class="btn" id="jokerBtn" style="background:var(--paper)">🃏 Usar coringa (${t.jokers})</button>` : ''}<span class="muted" style="font-size:13px;align-self:center">Responda com <kbd>A</kbd>–<kbd>D</kbd> ou <kbd>1</kbd>–<kbd>4</kbd></span></div></div>`;
  document.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => answer(+b.dataset.i)));
  const jb = $('#jokerBtn'); if(jb) jb.addEventListener('click', useJoker);
  if(G.time){
    const t0 = performance.now(), dur = G.time*1000;
    const tick = () => { if(G.phase!=='ask') return; const left = 1-(performance.now()-t0)/dur; const bar=$('#tbar'); if(bar){ bar.style.width=(clamp(left,0,1)*100)+'%'; bar.style.background = left<0.25?'var(--bad)':'var(--gold)'; }
      if(left<=0){ answer(-1); return; } timerRaf = requestAnimationFrame(tick); };
    timerRaf = requestAnimationFrame(tick);
  }
}
function answer(i){
  if(G.phase!=='ask') return;
  G.phase = 'answered'; cancelAnimationFrame(timerRaf);
  const t = cur(); const ok = i===G.q.correct;
  document.querySelectorAll('.opt').forEach((b,k) => { b.disabled = true; if(k===G.q.correct) b.classList.add('correct'); else if(k===i) b.classList.add('wrong'); });
  const jb = $('#jokerBtn'); if(jb) jb.remove();
  if(ok){ t.right++; SFX.ok(); showRoll(`✅ Acertou! Agora joga o dado.`); }
  else {
    t.wrong++; SFX.bad();
    $('#fb').innerHTML = `<div class="feedback bad">${i<0?'⏰ O tempo acabou!':'❌ Não foi dessa vez.'} A resposta certa era <b>${esc(G.q.options[G.q.correct])}</b>. A equipe fica onde está.</div>
      <div class="actions-row"><button class="btn gold" id="nextBtn">Próxima equipe (Enter)</button></div>`;
    $('#nextBtn').addEventListener('click', endTurn); $('#nextBtn').focus();
  }
}
function useJoker(){
  if(G.phase!=='ask') return;
  const t = cur(); if(!t.jokers) return; t.jokers--;
  G.phase = 'answered'; cancelAnimationFrame(timerRaf);
  document.querySelectorAll('.opt').forEach(b => b.disabled = true);
  const jb = $('#jokerBtn'); if(jb) jb.remove();
  renderTeams(); showRoll('🃏 Coringa usado! Pode jogar o dado.');
}
const PIPS = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const dieHTML = v => `<div class="die" id="die">${Array.from({length:9},(_,k)=>`<i style="visibility:${PIPS[v].includes(k)?'visible':'hidden'}"></i>`).join('')}</div>`;
function showRoll(msg){
  G.phase = 'roll';
  const t = cur();
  $('#fb').innerHTML = `<div class="feedback good">${msg}${t.double?' 🧭 O dado vale o dobro desta vez!':''}</div>
    <div class="die-wrap">${dieHTML(rnd(1,6))}<button class="btn red big" id="rollBtn">🎲 Jogar o dado</button></div>
    <div class="muted" style="text-align:center;font-size:13px">ou aperte <kbd>Espaço</kbd></div>`;
  $('#rollBtn').addEventListener('click', roll); $('#rollBtn').focus();
}
function roll(){
  if(G.phase!=='roll') return;
  G.phase = 'rolling'; $('#rollBtn').disabled = true;
  const die = $('#die'); die.classList.add('roll');
  const final = rnd(1,6); let n = 0;
  const spin = setInterval(() => {
    n++; SFX.rattle();
    const v = n<12 ? rnd(1,6) : final;
    die.querySelectorAll('i').forEach((p,k)=>p.style.visibility = PIPS[v].includes(k)?'visible':'hidden');
    if(n>=12){ clearInterval(spin); die.classList.remove('roll'); afterRoll(final); }
  }, 70);
}
function afterRoll(v){
  const t = cur(); const steps = t.double ? v*2 : v; t.double = false;
  $('#rollBtn').outerHTML = `<div class="disp" style="font-size:30px">${v}${steps!==v?` × 2 = ${steps}`:''} ${steps===1?'casa':'casas'}</div>`;
  moveTeam(t, steps, () => landed(t));
}
function moveTeam(t, steps, done){
  const last = G.route.length-1;
  const dir = Math.sign(steps); let left = Math.abs(steps);
  const step = () => {
    if(left<=0 || (dir>0 && t.pos>=last) || (dir<0 && t.pos<=0)){ done(); return; }
    t.pos += dir; left--;
    if(dir>0 && !t.stamps.includes(G.route[t.pos])) t.stamps.push(G.route[t.pos]);
    SFX.hop(); placeTokens(); renderTeams();
    setTimeout(step, 330);
  };
  step();
}
function landed(t){
  const uf = G.route[t.pos]; const e = ESTADOS[uf];
  const last = G.route.length-1;
  SFX.stamp();
  let html = `<div class="place" style="margin-top:10px"><div class="st">${uf}</div><div><b>📍 ${esc(t.name)} chegou em ${esc(e.capital)} (${uf})</b><br>
    <span class="muted" style="font-size:14px">Capital ${esc(deUF(uf))}, região ${REG_NAME(e.reg)} · cerca de ${fmtPop(e.capPop)} de habitantes.</span></div></div>`;
  if(t.pos >= last){ $('#fb').insertAdjacentHTML('beforeend', html); G.winner = t; setTimeout(finish, 1400); return; }
  if(G.luck.has(t.pos)){
    const card = pick(LUCK); const eff = card.f(t) || {};
    SFX.luck();
    html += `<div class="card-luck">🎴 <b>Sorte ou Revés:</b><br>${card.t}</div>`;
    $('#fb').insertAdjacentHTML('beforeend', html);
    renderTeams();
    if(eff.move){ setTimeout(() => moveTeam(t, eff.move, () => { if(t.pos>=last){ G.winner=t; setTimeout(finish, 900); } else nextButton(); }), 900); return; }
  } else $('#fb').insertAdjacentHTML('beforeend', html);
  nextButton();
}
function nextButton(){
  G.phase = 'done';
  $('#fb').insertAdjacentHTML('beforeend', `<div class="actions-row"><button class="btn gold" id="nextBtn">Próxima equipe (Enter)</button></div>`);
  $('#nextBtn').addEventListener('click', endTurn); $('#nextBtn').focus();
}
function endTurn(){
  if(G.winner) return;
  G.turn = (G.turn+1) % G.teams.length;
  if(G.turn===0) G.round++;
  beginTurn();
}

document.addEventListener('keydown', e => {
  if(!G || !$('#game').classList.contains('active') || e.repeat) return;
  if(e.target.matches('input, textarea')) return;
  const k = e.key.toUpperCase();
  if(G.phase==='ask'){ const i = 'ABCD'.indexOf(k) >= 0 ? 'ABCD'.indexOf(k) : '1234'.indexOf(e.key); if(i>=0 && i<G.q.options.length){ e.preventDefault(); answer(i); } }
  else if(G.phase==='roll' && (e.key===' ' || e.key==='Enter')){ e.preventDefault(); roll(); }
  else if((G.phase==='done' || G.phase==='answered' || G.phase==='skip') && e.key==='Enter' && $('#nextBtn')){ e.preventDefault(); endTurn(); }
});

/* ================= Final ================= */
function finish(){
  const w = G.winner;
  const rank = G.teams.slice().sort((a,b)=> (b.id===w.id) - (a.id===w.id) || b.pos-a.pos || b.right-a.right);
  showScreen('final');
  $('#finalHero').innerHTML = `<div class="eyebrow" style="color:#d6ebe8">Chegada em Brasília · rodada ${G.round}</div>
    <h1><span style="font-size:.9em">${w.tok}</span> ${esc(w.name)} venceu!</h1>
    <p>Deu a volta ao Brasil e chegou primeiro ao Planalto Central, com ${w.stamps.length} carimbos no passaporte e ${w.right} acertos.</p>`;
  $('#passports').innerHTML = rank.map((t,i) => `<div class="pass" style="--c:${t.color}">
    <h3><span>${t.tok}</span>${esc(t.name)}<span class="pos">${['🥇','🥈','🥉'][i]||''}</span></h3>
    <div style="font-size:12px;letter-spacing:.12em;opacity:.8;margin-top:2px">PASSAPORTE · REPÚBLICA FEDERATIVA DA TURMA</div>
    <div class="pg">${t.stamps.map(uf=>`<span class="s" title="${esc(ESTADOS[uf].capital)}">${uf}</span>`).join('')}</div>
    <div class="stats"><span>${i+1}º lugar</span><span>📍 ${esc(ESTADOS[G.route[t.pos]].capital)}</span><span>✅ ${t.right} · ❌ ${t.wrong}</span></div></div>`).join('');
  SFX.win(); confetti(w.color);
}
$('#againBtn').addEventListener('click', startGame);
$('#cfgBtn').addEventListener('click', () => { G = null; showScreen('setup'); renderSetup(); });
let quitArm = 0;
$('#quitBtn').addEventListener('click', () => { if(Date.now()-quitArm < 2500){ G=null; showScreen('setup'); renderSetup(); } else { quitArm = Date.now(); $('#quitBtn').textContent = 'Clique de novo para sair'; setTimeout(()=>{ $('#quitBtn').textContent='Encerrar'; }, 2500); } });
$('#startBtn').addEventListener('click', startGame);

function confetti(color){
  const cv = $('#confetti'), ctx = cv.getContext('2d'); const W = cv.width = innerWidth, H = cv.height = innerHeight;
  const cols = [color,'#f2b53a','#27ae60','#2e86de','#ffffff','#c8372d'];
  const ps = Array.from({length:180}, () => ({x:Math.random()*W, y:-20-Math.random()*H*.5, vx:(Math.random()-.5)*3, vy:2+Math.random()*4, s:6+Math.random()*9, r:Math.random()*6, vr:(Math.random()-.5)*.3, c:pick(cols)}));
  const end = performance.now()+6000;
  (function f(t){ ctx.clearRect(0,0,W,H); ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);ctx.restore();}); if(t<end) requestAnimationFrame(f); else ctx.clearRect(0,0,W,H); })(performance.now());
}
function showScreen(id){ document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active', s.id===id)); window.scrollTo(0,0); }
renderSound(); renderSetup();
})();
