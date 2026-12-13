/* Central de Confirmação — O Conselho · gravação 17 de dezembro de 2026, 13h30, MLS House
   Fila única: nenhum lead é pré-distribuído. Quem pega, liga e registra.
   Controle exclusivo deste dia — o do outro dia é separado. */
const CAT = window.CAT;
const EQUIPE = ['Ana Fialho','Emily Silva','Larissa','Grasi Nunes'];
const EVENTO = new Date(2026,11,17,13,30,0);
const LOCAL = 'MLS House · 13h30';
const DIA_ROT = '17/12';
const ROT_PADRAO = 'Oi {primeiro}! Aqui é da equipe do Joel Jota. Estamos com as gravações d\u2019O Conselho nos dias 16 e 17 de dezembro, às 13h30, na MLS House. Posso te ligar para confirmar sua participação e acertar o melhor dia?';

const ST = {
  fila:      {rot:'Não contatado',   curto:'Na fila',     cor:'var(--slate-s)', bg:''},
  sem:       {rot:'Sem resposta',    curto:'Sem resposta',cor:'var(--blue-s)',  bg:'blue'},
  falando:   {rot:'Em conversa',     curto:'Em conversa', cor:'var(--amber-s)', bg:'amber'},
  confirmado:{rot:'Confirmou',       curto:'Confirmou',   cor:'var(--ok-s)',    bg:'ok'},
  recusou:   {rot:'Não vai',         curto:'Não vai',     cor:'var(--red-s)',   bg:'red'},
  invalido:  {rot:'Telefone errado', curto:'Tel. errado', cor:'var(--slate-s)', bg:''}
};
const ORD = ['confirmado','falando','sem','recusou','invalido','fila'];
const TOTAL = CAT.length;

let estado = {};
let cfg = {nomes:EQUIPE.slice(), roteiro:ROT_PADRAO};
let eu = localStorage.getItem('cc_eu') || '';
let fEsc = localStorage.getItem('cc_esc') || 'todos';
let fSt = 'todos';
let busca = '';
let online = false;

const $  = s => document.querySelector(s);
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl = v => (v==null || v==='') ? 'faturamento não informado' : typeof v==='string' ? v : 'R$ ' + v.toLocaleString('pt-BR');
const dig = s => String(s||'').replace(/\D/g,'');
const ST0 = Object.fromEntries((CAT||[]).map(l => [l.n, l.st0||'fila']));
const st  = n => Object.assign({status:ST0[n]||'fila',tent:0,obs:'',fone:'',updAt:0,updBy:''}, estado[n]||{});
const foneDe = l => st(l.n).fone || l.fone;
const conta = k => CAT.filter(l => st(l.n).status===k).length;
const confs = () => CAT.filter(l => st(l.n).status==='confirmado');
const ini = nm => nm ? nm.trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase() : '';

function waLink(l){
  const d = dig(foneDe(l));
  if(d.length < 10) return null;
  const full = d.length>=12 ? d : '55'+d;
  const txt = (cfg.roteiro||ROT_PADRAO)
    .replace(/\{primeiro\}/g, l.nome.split(' ')[0])
    .replace(/\{nome\}/g, l.nome)
    .replace(/\{empresa\}/g, l.empresa || 'sua empresa');
  return 'https://wa.me/'+full+'?text='+encodeURIComponent(txt);
}
function telLink(l){
  const d = dig(foneDe(l));
  return d.length>=10 ? 'tel:+'+(d.length>=12?d:'55'+d) : null;
}
function quando(ts){
  if(!ts) return '—';
  const m = Math.floor((Date.now()-ts)/60000);
  if(m < 1) return 'agora';
  if(m < 60) return m+' min';
  if(m < 1440) return Math.floor(m/60)+' h';
  const d = new Date(ts);
  return d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
}

/* ---------------- API ---------------- */
let puxando = false;
async function puxar(){
  if(puxando) return;
  puxando = true;
  try{
    const r = await fetch('/api/estado', {cache:'no-store'});
    if(!r.ok) throw new Error(r.status);
    const d = await r.json();
    estado = d.leads || {};
    if(d.cfg && d.cfg.roteiro) cfg.roteiro = d.cfg.roteiro;
    online = true;
    conferirVersao();
  }catch(e){ online = false; }
  finally{ puxando = false; desenhar(); }
}
async function empurrar(n, patch){
  const novo = Object.assign({}, st(n), patch, {updAt:Date.now(), updBy:eu||'—'});
  estado[n] = novo; desenhar();
  try{
    const r = await fetch('/api/estado', {method:'POST', headers:{'content-type':'application/json'},
      body: JSON.stringify({n, dados:novo})});
    if(!r.ok) throw new Error(r.status);
    online = true;
  }catch(e){ online = false; desenhar(); }
}

/* a lista mudou no servidor? recarrega sozinho, sem ninguém precisar dar refresh */
let recarregando = false;
async function conferirVersao(){
  if(recarregando || !window.CATV) return;
  try{
    const r = await fetch('/versao.json', {cache:'no-store'});
    if(!r.ok) return;
    const {v} = await r.json();
    if(v && v !== window.CATV){ recarregando = true; location.reload(); }
  }catch(e){}
}

/* ---------------- topo ---------------- */
function pintaTopo(){
  const dias = Math.ceil((EVENTO - new Date())/86400000);
  const p = $('#pFalta');
  if(p) p.textContent = dias>1 ? 'faltam '+dias+' dias' : dias===1 ? 'é amanhã' : dias===0 ? 'é hoje' : 'encontro já passou';
  const d = $('#dot');
  if(d){ d.classList.toggle('off', !online); d.lastElementChild.textContent = online ? 'ao vivo' : 'sem conexão'; }
  const ag = $('#agora');
  if(ag) ag.textContent = 'Lido às ' + new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  pintaPrazo();
}

function pintaPrazo(){
  const falta = CAT.filter(l => ['fila','sem','falando'].includes(st(l.n).status)).length;
  const dias = Math.ceil((EVENTO - new Date())/86400000);
  const box = $('#prazo');
  if(box){
    const ok = falta === 0;
    box.classList.toggle('ok', ok);
    $('#prazoSub').textContent = !CAT.length
      ? 'A lista de contatos ainda não foi carregada.'
      : ok ? 'Lista fechada — todos os contatos tiveram retorno.'
      : falta + (falta===1?' contato ainda sem retorno.':' contatos ainda sem retorno.');
    $('#prazoN').textContent = dias > 0 ? dias : 0;
    $('#prazoL').textContent = dias > 1 ? 'dias para a gravação' : dias === 1 ? 'dia para a gravação' : 'é hoje';
  }
  const op = $('#prazoOp');
  if(op){
    const n = $('#prazoOpN'); if(n) n.textContent = falta;
    const t = $('#prazoOpT'); if(t) t.textContent = dias>0 ? 'faltam '+dias+' dias' : 'é hoje';
    op.style.display = (falta === 0) ? 'none' : '';
  }
}

/* ---------------- painel ---------------- */
function pintaPainel(){
  const tot = CAT.length, c = {};
  Object.keys(ST).forEach(k => c[k] = conta(k));
  const decid = c.confirmado + c.recusou + c.invalido;
  const taxa = decid ? Math.round(c.confirmado/decid*100) : 0;
  const trab = tot - c.fila;

  $('#hConf').textContent = c.confirmado;
  const den = $('#hDen'); if(den) den.textContent = ' / ' + TOTAL;
  $('#hSay').textContent = c.confirmado === 0
    ? (trab === 0 ? 'Ninguém foi contatado ainda — os ' + TOTAL + ' estão na fila.' : trab+' contatos feitos, nenhuma confirmação fechada ainda.')
    : Math.round(c.confirmado/tot*100)+'% da lista confirmada · '+c.fila+' ainda sem contato.';
  $('#hBar').innerHTML = ORD.map(k => c[k] ? `<span style="width:${c[k]/tot*100}%;background:${ST[k].cor}" title="${ST[k].rot}: ${c[k]}"></span>` : '').join('');
  $('#hLeg').innerHTML = ORD.filter(k=>c[k]).map(k => `<span><i style="background:${ST[k].cor}"></i>${ST[k].rot} <b>${c[k]}</b></span>`).join('');

  $('#kpis').innerHTML = [
    ['ok','Confirmados',c.confirmado,'participação garantida'],
    ['amber','Em conversa',c.falando,'conversa aberta, falta fechar'],
    ['blue','Sem resposta',c.sem,'ligou, não atendeu'],
    ['red','Não vão',c.recusou,'recusaram a participação'],
    ['slate','Na fila',c.fila,'disponíveis para quem pegar'],
    ['','Aproveitamento',taxa+'%', decid ? c.confirmado+' sim em '+decid+' respostas' : 'sem respostas fechadas']
  ].map(([cl,lab,v,d]) => `<div class="kpi ${cl}"><div class="lbl">${lab}</div><div class="v num">${v}</div><div class="d">${d}</div></div>`).join('');

  $('#map').innerHTML = CAT.map(l => {
    const e = st(l.n);
    const quem = e.status==='fila' ? '' : ini(e.updBy==='—' ? '' : e.updBy);
    return `<div class="cl ${e.status}" data-i="${esc(quem)}" title="${esc(l.n+'. '+l.nome+' — '+ST[e.status].rot+(quem?' ('+e.updBy+')':''))}">${l.n}</div>`;
  }).join('');

  // produção por pessoa: conta quem registrou, não quem "é dono"
  const feitos = CAT.filter(l => st(l.n).status !== 'fila');
  const nomes = cfg.nomes.slice();
  feitos.forEach(l => { const b = st(l.n).updBy; if(b && b!=='—' && !nomes.includes(b)) nomes.push(b); });
  $('#pessoas').innerHTML = nomes.map(nm => {
    const meus = feitos.filter(l => st(l.n).updBy === nm), n = {};
    Object.keys(ST).forEach(k => n[k] = meus.filter(l => st(l.n).status===k).length);
    const barra = meus.length
      ? ORD.filter(k=>k!=='fila').map(k => n[k] ? `<span style="width:${n[k]/meus.length*100}%;background:${ST[k].cor}" title="${ST[k].rot}: ${n[k]}"></span>` : '').join('')
      : '';
    return `<div class="oc">
      <div class="r1"><h3>${esc(nm)}</h3><div class="sc">${n.confirmado}<small>/${meus.length}</small></div></div>
      <div class="hint">${meus.length ? meus.length+' lead'+(meus.length>1?'s':'')+' atendido'+(meus.length>1?'s':'')+' · '+n.confirmado+' confirmado'+(n.confirmado===1?'':'s') : 'ainda não registrou nenhum contato'}</div>
      <div class="tk">${barra}</div>
      <div class="lg">${ORD.filter(k=>k!=='fila'&&n[k]).map(k => `<span><i style="background:${ST[k].cor}"></i>${ST[k].curto} <b>${n[k]}</b></span>`).join('')||'<span class="hint">—</span>'}</div>
    </div>`;
  }).join('');

  const confs = CAT.filter(l => st(l.n).status==='confirmado');
  $('#confN').textContent = confs.length ? confs.length+' de '+TOTAL : '';
  $('#tbConf').innerHTML = confs.length
    ? confs.map(l => { const e = st(l.n); return `<tr><td class="num">${l.n}</td><td><b>${esc(l.nome)}</b></td><td>${esc(l.empresa||'—')}</td><td>${esc(l.cidade)}</td><td class="num">${brl(l.fat)}</td><td>${esc(e.updBy||'—')}</td></tr>`; }).join('')
    : '<tr><td colspan="6" class="none">Nenhuma participação confirmada ainda. Assim que alguém tocar em “Confirmou”, o nome aparece aqui.</td></tr>';

  const mov = CAT.filter(l => st(l.n).updAt).sort((a,b) => st(b.n).updAt - st(a.n).updAt).slice(0,15);
  $('#tbFeed').innerHTML = mov.length
    ? mov.map(l => { const e = st(l.n), S = ST[e.status];
        return `<tr><td class="t">${quando(e.updAt)}</td><td><b>${esc(l.nome)}</b><br><span class="hint">${esc(l.empresa||'—')}</span></td><td><span class="bg ${S.bg}">${S.rot}</span></td><td class="hint">${esc(e.obs)||'—'}</td><td>${esc(e.updBy||'—')}</td></tr>`; }).join('')
    : '<tr><td colspan="5" class="none">Nada registrado ainda — cada ação do time cai aqui na hora.</td></tr>';
}

/* ---------------- operação ---------------- */
function pintaFiltros(){
  const meus = eu ? CAT.filter(l => st(l.n).updBy === eu).length : 0;
  $('#segR').innerHTML = [
    ['todos','Fila completa', CAT.length],
    ['meus', eu ? 'Meus contatos' : 'Meus contatos', meus]
  ].map(([v,r,c]) => `<button data-r="${v}" aria-pressed="${fEsc===v}">${esc(r)}<span class="c">${c}</span></button>`).join('');
  $('#segS').innerHTML = [['todos','Tudo'],['fila','Ninguém pegou'],['aberto','Em aberto'],['confirmado','Confirmados']].map(([v,r]) => {
    const c = v==='todos' ? CAT.length
      : v==='aberto' ? CAT.filter(l=>['sem','falando'].includes(st(l.n).status)).length
      : conta(v);
    return `<button data-s="${v}" aria-pressed="${fSt===v}">${r}<span class="c">${c}</span></button>`;
  }).join('');
  $('#who').innerHTML = cfg.nomes.map(nm =>
    `<button class="wb" data-eu="${esc(nm)}" aria-pressed="${eu===nm}"><span class="av">${esc(ini(nm))}</span>${esc(nm)}</button>`).join('');
  $('#euHint').textContent = eu
    ? 'Tudo que você registrar entra no painel como ' + eu + '.'
    : 'Escolha seu nome antes de começar — é assim que o painel sabe quem falou.';
}
function filtrados(){
  const q = busca.trim().toLowerCase();
  return CAT.filter(l => {
    const e = st(l.n);
    if(fEsc==='meus' && e.updBy !== eu) return false;
    if(fSt==='fila' && e.status!=='fila') return false;
    if(fSt==='aberto' && !['sem','falando'].includes(e.status)) return false;
    if(fSt==='confirmado' && e.status!=='confirmado') return false;
    if(q && !(l.nome+' '+l.empresa+' '+l.cidade+' '+(l.ramo||'')).toLowerCase().includes(q)) return false;
    return true;
  });
}
function pintaLista(){
  const pl = $('#placar');
  if(pl){
    const t = CAT.length, c = confs().length, f = conta('fila');
    pl.innerHTML = t
      ? `<b>${c}</b> confirmados para a gravação de <b>17/12</b>, de <b>${t}</b> contatos`
        + (f ? ` · <span>${f} sem contato</span>` : ' · <span class="done">lista toda trabalhada</span>')
        + `<i style="width:${t?(t-f)/t*100:0}%"></i>`
      : 'Lista ainda não carregada.';
  }
  const ls = filtrados(), el = $('#lista');
  if(!CAT.length){
    el.innerHTML = '<div class="vazio"><b>Ainda não há confirmações para o dia 17/12</b>'
      + 'Quem confirmar pelo formulário do dia 17/12 entra aqui automaticamente, já como Confirmou.</div>';
    return;
  }
  if(!ls.length){
    el.innerHTML = '<div class="card none">'+(fEsc==='meus'&&!eu ? 'Escolha seu nome lá em cima para ver seus contatos.' : 'Nenhum lead com esse filtro.')+'</div>';
    return;
  }
  el.innerHTML = ls.map(l => {
    const e = st(l.n), S = ST[e.status], wa = waLink(l), tl = telLink(l);
    const km = l.dist==null ? '' : (l.dist===0 ? 'Capital' : l.dist+' km de SP');
    const b = (k,cl,rot) => `<button class="sb ${cl}" data-set="${l.n}|${k}" aria-pressed="${e.status===k}">${rot}</button>`;
    const quem = e.updBy && e.updBy!=='—' ? e.updBy : '';
    return `<article class="ld ${e.status}">
      <div class="rk">${l.n}</div>
      <div>
        <div class="nm">${esc(l.nome)}${e.status!=='fila'?`<span class="bg ${S.bg}">${S.curto}</span>`:''}</div>
        <div class="co">${esc(l.empresa||'— empresa não informada —')}</div>
        <div class="rl">${esc([l.cargo,l.ramo].filter(Boolean).join(' · '))||'&nbsp;'}</div>
      </div>
      <div class="mn">
        <span class="v">${brl(l.fat)}</span>
        <span class="k">${esc(l.cidade)||'cidade não informada'}${km?'<br>'+km:''}</span>
        ${l.fatFlag?'<span class="fl">confirmar valor</span>':''}${l.foraRaio?'<span class="fl">fora do raio de 200 km</span>':''}
      </div>
      <div class="ct">
        ${foneDe(l)
          ? `<div class="tel">${esc(foneDe(l))}${l.foneOk===false&&!st(l.n).fone?'<small>número incompleto — confirmar</small>':''}</div>`
          : `<input class="telin" data-fone="${l.n}" value="" placeholder="telefone com DDD" inputmode="tel" aria-label="Telefone de ${esc(l.nome)}">`}
        ${l.email?`<a class="mailto" href="mailto:${esc(l.email)}">${esc(l.email)}</a>`:''}
        ${l.cpf?`<div class="cpf">CPF ${esc(l.cpf)}</div>`:''}
        ${l.nip?`<div class="cpf">NIP ${esc(l.nip)}</div>`:''}
        <div class="cta">
          ${wa?`<a class="b-wa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>`:''}
          ${tl?`<a class="b-sm" href="${tl}">Ligar</a>`:''}
          ${l.video?`<a class="b-sm" href="${esc(l.video)}" target="_blank" rel="noopener">Vídeo</a>`:''}
        </div>
      </div>
      <div class="ac">
        <div class="sts">
          ${b('confirmado','ok','Confirmou')}${b('falando','amber','Em conversa')}
          ${b('sem','blue','Sem resposta')}${b('recusou','red','Não vai')}
        </div>
        <div class="sub">
          ${e.status!=='fila'?`<button class="b-x" data-set="${l.n}|fila">devolver para a fila</button>`:'<span class="hint">livre — quem pegar, liga</span>'}
          <span class="tm">${e.tent?e.tent+'ª tent.<br>':''}${quando(e.updAt)}${quem?'<br>'+esc(quem):''}</span>
        </div>
      </div>
      <div class="note"><label for="o${l.n}">Anotação</label>
        <input id="o${l.n}" data-obs="${l.n}" value="${esc(e.obs)}" placeholder="o que respondeu, melhor horário, objeção…"></div>
    </article>`;
  }).join('');
}

/* ---------------- boot ---------------- */
let MODO = 'op';
function desenhar(){
  pintaTopo();
  if(MODO==='op' && $('#lista')){ pintaFiltros(); pintaLista(); }
  if($('#hConf')) pintaPainel();
}

function ligarOperacao(){
  MODO = 'op';
  $('#who').addEventListener('click', ev => {
    const b = ev.target.closest('[data-eu]'); if(!b) return;
    eu = b.dataset.eu; localStorage.setItem('cc_eu', eu); desenhar();
  });
  $('#segR').addEventListener('click', ev => { const b = ev.target.closest('[data-r]'); if(!b) return;
    fEsc = b.dataset.r; localStorage.setItem('cc_esc', fEsc); desenhar(); });
  $('#segS').addEventListener('click', ev => { const b = ev.target.closest('[data-s]'); if(!b) return;
    fSt = b.dataset.s; desenhar(); });
  $('#srch').addEventListener('input', ev => { busca = ev.target.value; pintaLista(); });

  $('#lista').addEventListener('click', ev => {
    const b = ev.target.closest('[data-set]'); if(!b) return;
    if(!eu){ $('#euHint').textContent = 'Escolha seu nome aqui em cima antes de registrar.'; $('#who').scrollIntoView({block:'center'}); return; }
    const [n,k] = b.dataset.set.split('|'), num = Number(n), cur = st(num);
    if(k !== 'fila' && cur.status !== 'fila' && cur.updBy && cur.updBy !== eu && cur.updBy !== '—'){
      if(!confirm(cur.updBy + ' já registrou este lead. Quer assumir o contato no seu nome?')) return;
    }
    const p = {status:k};
    if(k==='sem') p.tent = (cur.tent||0)+1;
    if(k==='fila'){ p.tent = 0; p.obs = cur.obs; }
    empurrar(num, p);
  });

  let tFone;
  $('#lista').addEventListener('input', ev => {
    const f = ev.target.dataset.fone;
    if(!f) return;
    clearTimeout(tFone);
    const v = ev.target.value;
    tFone = setTimeout(() => empurrar(Number(f), {fone:v}), 800);
  });
  $('#lista').addEventListener('blur', ev => {
    const o = ev.target.dataset.obs;
    if(o && ev.target.value !== st(Number(o)).obs) empurrar(Number(o), {obs:ev.target.value});
  }, true);

  arrancar();
}
function ligarPainel(){ MODO = 'pa'; arrancar(); }

function arrancar(){
  desenhar();
  puxar();
  setInterval(() => { if(!document.hidden) puxar(); }, 7000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) puxar(); });
  setInterval(pintaTopo, 60000);
}
