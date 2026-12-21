import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {initializeFirestore,getFirestore,persistentLocalCache,persistentSingleTabManager,memoryLocalCache,collection,doc,onSnapshot,setDoc,updateDoc,deleteDoc,writeBatch,getDoc} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {firebaseConfig} from './firebase-config.js';
/* ---------- utilidades ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lsGet=(k,d)=>{try{const v=localStorage.getItem('jw.'+k);return v==null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem('jw.'+k,v)}catch(e){}};
const tabId=Math.random().toString(36).slice(2,10)+Date.now().toString(36);
let toastT;
function toast(msg){let t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t)}t.textContent=msg;clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),3200)}
function errMsg(e){const c=e&&e.code;if(c==='permission-denied')return 'Solo el equipo autorizado puede editar. Inicia sesión con una cuenta de editor con el correo verificado.';if(c==='resource-exhausted')return 'Se alcanzó el límite gratuito de Firebase por hoy.';return 'No se pudo guardar. Revisa la conexión e inténtalo otra vez.'}

/* ---------- música ---------- */
const SH=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'],FL=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const LSH=['Do','Do#','Re','Re#','Mi','Fa','Fa#','Sol','Sol#','La','La#','Si'],LFL=['Do','Reb','Re','Mib','Mi','Fa','Solb','Sol','Lab','La','Sib','Si'];
const KEYS_MAJ=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'],KEYS_MIN=['Cm','C#m','Dm','Ebm','Em','Fm','F#m','Gm','G#m','Am','Bbm','Bm'];
const BASE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const pcOf=(l,a)=>(BASE[l]+(a==='#'?1:a==='b'?-1:0)+12)%12;
function keyInfo(k){const m=String(k||'C').match(/^([A-G])([#b]?)(m?)/);if(!m)return{pc:0,minor:false};return{pc:pcOf(m[1],m[2]),minor:!!m[3]}}
function flatsFor(pc,minor){const maj=minor?(pc+3)%12:pc;return [5,10,3,8,1].includes(maj)}
function nn(pc,flats){pc=(pc%12+12)%12;return S.nota==='latin'?(flats?LFL:LSH)[pc]:(flats?FL:SH)[pc]}
function keyLabel(k){const i=keyInfo(k);return nn(i.pc,flatsFor(i.pc,i.minor))+(i.minor?'m':'')}
const CRX=/^([A-G])([#b]?)(.*?)(?:\/([A-G])([#b]?))?$/;
function parseChord(s){const m=String(s).trim().match(CRX);if(!m)return null;return{r:pcOf(m[1],m[2]),suf:m[3],b:m[4]?pcOf(m[4],m[5]):null}}
function tChord(s,semi,flats){const p=parseChord(s);if(!p)return s;return nn(p.r+semi,flats)+p.suf+(p.b!=null?'/'+nn(p.b+semi,flats):'')}
const QRX=[[/^$/,'maj'],[/^(M|maj)$/,'maj'],[/^(m|min|-)$/,'m'],[/^7$/,'7'],[/^(maj7|M7|Δ|Δ7|ma7)$/,'maj7'],[/^(m7|min7|-7)$/,'m7'],[/^(sus|sus4|4)$/,'sus4'],[/^(sus2|2)$/,'sus2'],[/^(add9|add2)$/,'add9'],[/^(madd9|madd2|m2|madd)$/,'madd9'],[/^5$/,'5'],[/^6$/,'6'],[/^m6$/,'m6'],[/^9$/,'9'],[/^(maj9|M9)$/,'maj9'],[/^m9$/,'m9'],[/^(dim|°|o)$/,'dim'],[/^(dim7|°7|o7)$/,'dim7'],[/^(aug|\+|\+5|#5)$/,'aug'],[/^(m7b5|ø|ø7|m7-5)$/,'m7b5'],[/^(7sus4|7sus)$/,'7sus4']];
function qual(suf){const s=String(suf).replace(/[()]/g,'');for(const[r,q]of QRX)if(r.test(s))return q;if(/^m(?!aj)/.test(s))return /7/.test(s)?'m7':'m';if(/maj7/.test(s))return 'maj7';if(/7/.test(s))return '7';if(/sus/.test(s))return 'sus4';return 'maj'}
const IV={maj:[0,4,7],m:[0,3,7],'7':[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],sus4:[0,5,7],sus2:[0,2,7],add9:[0,4,7,14],madd9:[0,3,7,14],'5':[0,7],'6':[0,4,7,9],m6:[0,3,7,9],'9':[0,4,7,10,14],maj9:[0,4,7,11,14],m9:[0,3,7,10,14],dim:[0,3,6],dim7:[0,3,6,9],aug:[0,4,8],m7b5:[0,3,6,10],'7sus4':[0,5,7,10]};
const ESH={maj:[0,2,2,1,0,0],m:[0,2,2,0,0,0],'7':[0,2,0,1,0,0],m7:[0,2,0,0,0,0],maj7:[0,-1,1,1,0,-1],sus4:[0,2,2,2,0,0],'5':[0,2,2,-1,-1,-1],'7sus4':[0,2,0,2,0,0]};
const ASH={maj:[-1,0,2,2,2,0],m:[-1,0,2,2,1,0],'7':[-1,0,2,0,2,0],m7:[-1,0,2,0,1,0],maj7:[-1,0,2,1,2,0],sus4:[-1,0,2,2,3,0],sus2:[-1,0,2,2,0,0],add9:[-1,0,2,4,2,0],madd9:[-1,0,2,4,1,0],'5':[-1,0,2,2,-1,-1],'6':[-1,0,2,2,2,2],m6:[-1,0,2,2,1,2],'9':[-1,0,2,4,2,3],maj9:[-1,0,2,1,0,0],m9:[-1,0,2,4,1,3],dim:[-1,0,1,2,1,-1],dim7:[-1,0,1,2,1,2],aug:[-1,0,3,2,2,1],m7b5:[-1,0,1,0,1,-1],'7sus4':[-1,0,2,0,3,0]};
const OPEN={},SLASH={};
[['C','maj',[-1,3,2,0,1,0]],['C','maj7',[-1,3,2,0,0,0]],['C','7',[-1,3,2,3,1,0]],['C','add9',[-1,3,2,0,3,0]],['C','sus4',[-1,3,3,0,1,1]],['C','sus2',[-1,3,0,0,1,3]],
 ['D','maj',[-1,-1,0,2,3,2]],['D','m',[-1,-1,0,2,3,1]],['D','7',[-1,-1,0,2,1,2]],['D','maj7',[-1,-1,0,2,2,2]],['D','sus4',[-1,-1,0,2,3,3]],['D','sus2',[-1,-1,0,2,3,0]],['D','m7',[-1,-1,0,2,1,1]],
 ['G','maj',[3,2,0,0,0,3]],['G','7',[3,2,0,0,0,1]],['G','maj7',[3,2,0,0,0,2]],['G','sus4',[3,3,0,0,1,3]],['G','add9',[3,0,0,0,0,3]],['G','sus2',[3,0,0,0,3,3]],
 ['F','maj7',[-1,-1,3,2,1,0]],['B','7',[-1,2,1,2,0,2]]].forEach(([n,q,f])=>OPEN[BASE[n[0]]+'|'+q]=f);
[['D','maj','F#',[2,-1,0,2,3,2]],['G','maj','B',[-1,2,0,0,0,3]],['C','maj','E',[0,3,2,0,1,0]],['C','maj','G',[3,3,2,0,1,0]],['A','maj','C#',[-1,4,2,2,2,-1]],['G','maj','D',[-1,-1,0,0,0,3]],['A','m','G',[3,0,2,2,1,0]],['F','maj','C',[-1,3,3,2,1,1]],['D','maj','A',[-1,0,0,2,3,2]],['E','maj','G#',[4,-1,2,1,0,0]],['A','m','C',[-1,3,2,2,1,0]],['E','m','D',[-1,-1,0,0,0,0]]].forEach(([n,q,b,f])=>SLASH[BASE[n]+'|'+q+'|'+pcOf(b[0],b[1]||'')]=f);
function guitarVoicings(ch,electric){
  const p=parseChord(ch);if(!p)return[];let q=qual(p.suf);const out=[];
  if(p.b!=null&&SLASH[p.r+'|'+q+'|'+p.b])out.push({f:SLASH[p.r+'|'+q+'|'+p.b],k:'open'});
  if(OPEN[p.r+'|'+q])out.push({f:OPEN[p.r+'|'+q],k:'open'});
  const shape=(sh,off)=>{const rr=(p.r-off+12)%12;return{f:sh.map(v=>v<0?-1:v+rr),k:rr?'barre':'open'}};
  if(!ESH[q]&&!ASH[q])q=/^m/.test(q)?'m':'maj';
  const mv=[];if(ESH[q])mv.push(shape(ESH[q],4));if(ASH[q])mv.push(shape(ASH[q],9));
  mv.sort((a,b)=>Math.max(...a.f)-Math.max(...b.f));
  let list=electric?[...mv,...out]:[...out,...mv.sort((a,b)=>(a.k==='open'?0:1)-(b.k==='open'?0:1))];
  if(electric&&q!=='5'){const e5=shape(ESH['5'],4),a5=shape(ASH['5'],9);list.push(Math.max(...e5.f)<=Math.max(...a5.f)?e5:a5)}
  const seen=new Set();return list.filter(v=>{const k=v.f.join();if(seen.has(k))return false;seen.add(k);return true});
}
function chordTones(ch){const p=parseChord(ch);if(!p)return null;const q=qual(p.suf);return{r:p.r,b:p.b,iv:IV[q]||IV.maj}}

/* ---------- dibujos de acordes ---------- */
function svgGuitar(v,sz){
  const W=104,H=124,f=v.f,pos=f.filter(x=>x>0),mx=pos.length?Math.max(...pos):0,st=mx<=4?1:Math.min(...pos);
  const x=i=>16+i*14.4,y=r=>30+r*18;let s=`<svg width="${W*sz}" height="${H*sz}" viewBox="0 0 ${W} ${H}" role="img">`;
  for(let i=0;i<6;i++)s+=`<line x1="${x(i)}" y1="30" x2="${x(i)}" y2="${y(5)}" stroke="currentColor" stroke-width="1.2" opacity=".75"/>`;
  for(let r=0;r<=5;r++)s+=`<line x1="${x(0)}" y1="${y(r)}" x2="${x(5)}" y2="${y(r)}" stroke="currentColor" stroke-width="${r===0&&st===1?4:1.2}" opacity=".75"/>`;
  if(st>1)s+=`<text x="4" y="${y(0)+13}" font-size="11" fill="currentColor">${st}</text>`;
  f.forEach((fr,i)=>{if(fr<0)s+=`<text x="${x(i)}" y="24" font-size="12" text-anchor="middle" fill="currentColor" opacity=".7">×</text>`;else if(fr===0)s+=`<circle cx="${x(i)}" cy="20" r="4" fill="none" stroke="currentColor" stroke-width="1.4"/>`});
  if(v.k==='barre'&&pos.length){const bf=Math.min(...pos),idx=f.map((v2,i)=>v2===bf?i:-1).filter(i=>i>=0);if(idx.length>=2){const r=bf-st;s+=`<rect x="${x(idx[0])-6}" y="${y(r)+3}" width="${x(idx[idx.length-1])-x(idx[0])+12}" height="12" rx="6" fill="var(--acc)"/>`}}
  f.forEach((fr,i)=>{if(fr>0){const r=fr-st;s+=`<circle cx="${x(i)}" cy="${y(r)+9}" r="6" fill="var(--acc)"/>`}});
  return s+'</svg>';
}
function svgBass(ch,sz){
  const t=chordTones(ch);if(!t)return'';const root=t.b??t.r,tones=new Set(t.iv.map(i=>(t.r+i)%12));
  const OPENS=[4,9,2,7],W=104,H=124,x=i=>22+i*20,y=r=>30+r*18;let s=`<svg width="${W*sz}" height="${H*sz}" viewBox="0 0 ${W} ${H}" role="img">`;
  for(let i=0;i<4;i++)s+=`<line x1="${x(i)}" y1="30" x2="${x(i)}" y2="${y(5)}" stroke="currentColor" stroke-width="${1.2+(3-i)*.4}" opacity=".75"/>`;
  for(let r=0;r<=5;r++)s+=`<line x1="${x(0)}" y1="${y(r)}" x2="${x(3)}" y2="${y(r)}" stroke="currentColor" stroke-width="${r===0?4:1.2}" opacity=".75"/>`;
  OPENS.forEach((o,i)=>{for(let fr=0;fr<=5;fr++){const pc=(o+fr)%12;const cy=fr===0?18:y(fr-1)+9;
    if(pc===root)s+=`<circle cx="${x(i)}" cy="${cy}" r="7" fill="var(--acc)"/><text x="${x(i)}" y="${cy+4}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">R</text>`;
    else if(tones.has(pc))s+=`<circle cx="${x(i)}" cy="${cy}" r="5" fill="none" stroke="var(--acc)" stroke-width="2"/>`}});
  return s+'</svg>';
}
function svgPiano(ch,sz){
  const t=chordTones(ch);if(!t)return'';const oct=t.b!=null?3:2,start=t.b!=null?12:0;
  let notes=t.iv.map(i=>t.r+start+i).map(n=>n>=oct*12?n-12:n);const bass=t.b!=null?t.b:null;
  const on=new Set(notes),wh=[0,2,4,5,7,9,11],bk=[1,3,6,8,10],ww=11,W=oct*7*ww,H=52;
  let s=`<svg width="${(W+2)*sz}" height="${(H+2)*sz}" viewBox="-1 -1 ${W+2} ${H+2}" role="img">`;
  for(let o=0;o<oct;o++)wh.forEach((n,i)=>{const a=o*12+n,X=(o*7+i)*ww;const fill=a===bass?'var(--acc2)':on.has(a)?'var(--acc)':'#fff';s+=`<rect x="${X}" y="0" width="${ww}" height="${H}" fill="${fill}" stroke="#5a4650" stroke-width=".8" rx="1.5"/>`});
  for(let o=0;o<oct;o++)bk.forEach(n=>{const a=o*12+n,wi=wh.filter(w=>w<n).length,X=(o*7+wi)*ww-3.6;const fill=a===bass?'var(--acc2)':on.has(a)?'var(--acc)':'#24161d';s+=`<rect x="${X}" y="0" width="7.2" height="31" fill="${fill}" stroke="#24161d" stroke-width=".6" rx="1"/>`});
  return s+'</svg>';
}
function diagram(ch,inst,sz,vi){
  if(inst==='pi')return svgPiano(ch,sz);if(inst==='ba')return svgBass(ch,sz);
  const vs=guitarVoicings(ch,inst==='el');if(!vs.length)return'';return svgGuitar(vs[(vi||0)%vs.length],sz);
}

/* ---------- letra con acordes ---------- */
function parseLine(line){const parts=line.split(/\[([^\]]*)\]/);const segs=[];if(parts[0])segs.push({c:'',t:parts[0]});for(let i=1;i<parts.length;i+=2)segs.push({c:parts[i],t:parts[i+1]||''});return segs}
function sectionName(line){let m=line.match(/^\s*\{\s*(?:c(?:omment)?\s*:\s*)?([^}]+)\}\s*$/);if(m)return m[1].trim();m=line.match(/^\s*#\s*(.+)$/);if(m)return m[1].trim();m=line.match(/^\s*([A-Za-zÁÉÍÓÚáéíóúñÑ][\wÁÉÍÓÚáéíóúñÑ .]{0,24}):\s*$/);if(m&&!/\[/.test(line))return m[1].trim();return null}
function renderBody(body,semi,flats){
  const out=[];for(const raw of String(body||'').split(/\r?\n/)){
    const line=raw.replace(/\s+$/,'');if(!line.trim()){out.push('<div class="gap"></div>');continue}
    const sec=sectionName(line);if(sec){out.push(`<div><span class="sec">${esc(sec)}</span></div>`);continue}
    if(!/\[/.test(line)){out.push(`<div class="lyr">${esc(line)}</div>`);continue}
    const segs=parseLine(line),chordOnly=segs.every(s=>!s.t.trim());let h='';
    segs.forEach((s,si)=>{const c=s.c?tChord(s.c,semi,flats):'';const words=s.t.match(/\S+\s*|\s+/g)||[''];
      words.forEach((w,i)=>{const cc=i===0?c:'';const mid=cc&&w&&!/\s$/.test(w)&&i===words.length-1&&si<segs.length-1&&/^\S/.test(segs[si+1].t);h+=`<span class="sg"><span class="ch"${cc?` data-c="${esc(cc)}"`:''}>${cc?esc(cc):' '}</span><span class="tx${mid?' mid':''}">${w?esc(w):' '}</span></span>`})});
    out.push(`<div class="ln${chordOnly?' only':''}">${h}</div>`)}
  return out.join('');
}
function songChords(body,semi,flats){const set=[];const re=/\[([^\]]+)\]/g;let m;while(m=re.exec(String(body||''))){const c=tChord(m[1].trim(),semi,flats);if(parseChord(m[1].trim())&&!set.includes(c))set.push(c)}return set}
/* convertir "acordes arriba de la letra" a [Acorde]letra */
const TOK=/^\(?[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|°|ø|\+|-|\d|#|b)*(?:\/[A-G][#b]?)?\)?$/;
const isChordLine=l=>{const t=l.trim().split(/\s+/).filter(x=>x&&!/^(\||x\d+|\(?x\d+\)?|-+)$/i.test(x));return t.length>0&&t.every(x=>TOK.test(x))};
function convertAbove(text){
  const L=String(text).replace(/\t/g,'    ').replace(/\u00a0/g,' ').split(/\r?\n/),out=[];convertAbove.key=null;
  for(let i=0;i<L.length;i++){let l=L[i];
    const tm=l.match(/^\s*(?:tom|tono|tonalidad|key)\s*:\s*([A-G][#b]?m?)(?![\w#])/i);if(tm){convertAbove.key=tm[1];continue}
    if(/^\s*[EADGBe]\s*\|[-\d|hpbrsx\/\\~() ]*\|?\s*$/.test(l))continue;
    const sm=l.match(/^\s*\[([^\]]+)\]\s*(.*)$/);
    if(sm&&!TOK.test(sm[1].trim())){out.push('{'+sm[1].trim()+'}');l=sm[2];if(!l.trim())continue;if(!isChordLine(l)){out.push(l);continue}}
    if(isChordLine(l)){const nx=L[i+1];const pos=[];const re=/\S+/g;let m;while(m=re.exec(l)){const t=m[0].replace(/^\(|\)$/g,'');if(TOK.test(t))pos.push([m.index,t])}
      if(nx!=null&&nx.trim()&&!isChordLine(nx)&&!sectionName(nx)&&!/^\s*\[[^\]]+\]\s*$/.test(nx)){let s=nx.replace(/\t/g,'    ');const need=Math.max(...pos.map(p=>p[0]));if(s.length<need)s=s.padEnd(need,' ');
        for(let k=pos.length-1;k>=0;k--)s=s.slice(0,pos[k][0])+'['+pos[k][1]+']'+s.slice(pos[k][0]);out.push(s.replace(/\s+$/,''));i++}
      else out.push(pos.map(p=>'['+p[1]+']').join(' '))}
    else out.push(l)}
  return out.join('\n').replace(/\n{3,}/g,'\n\n').trim();
}

/* ---------- estado ---------- */
const S={view:'lib',songs:new Map(),services:new Map(),live:null,q:'',svcId:null,editId:null,player:null,localKey:{},
  inst:lsGet('inst','ac'),nota:lsGet('nota','en'),fs:+lsGet('fs','24')||24,lyr:lsGet('lyr','0')==='1',follow:lsGet('follow','1')==='1',
  leading:false,paused:false,cardKey:{},user:null,editors:new Set(),peers:0,dbState:'loading',songsReady:false,svcsReady:false};
let db=null,wake=null,auth=null,fsdb=null;
const myMail=()=>String(S.user&&S.user.email||'').toLowerCase();
const isAdmin=()=>!!(S.user&&S.admin);
const canEdit=()=>!!(S.user&&(S.admin||S.editors.has(myMail())));
const songsSorted=()=>[...S.songs.values()].sort((a,b)=>String(a.title||'').localeCompare(String(b.title||''),'es'));
const svcsSorted=()=>[...S.services.values()].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
function fmtDate(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return'Sin fecha';return new Date(+m[1],m[2]-1,+m[3]).toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
function nextSunday(){const d=new Date();d.setDate(d.getDate()+((7-d.getDay())%7||7));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const chains={};function queue(path,fn){chains[path]=(chains[path]||Promise.resolve()).then(fn).catch(e=>{toast(errMsg(e));throw e}).catch(()=>{});return chains[path]}

/* ---------- vistas ---------- */
function setNav(){const ac=$('acct');if(ac)ac.textContent=S.user?(S.user.email.split('@')[0]+(canEdit()?' · editor':'')):'Entrar';const tm=$('navTeam');if(tm){tm.hidden=!isAdmin();tm.classList.toggle('on',S.view==='team')}$('navLib').classList.toggle('on',S.view==='lib'||S.view==='edit');$('navSvc').classList.toggle('on',S.view==='svcs'||S.view==='svc')}
function statusLine(){if(!db&&S.dbState==='none')return'<p class="status">Sin conexión con la base de datos: mostrando la copia guardada en este dispositivo.</p>';if(S.dbState==='slow')return'<p class="status">Conectando… lo que ves puede estar desactualizado.</p>';return''}
function render(){
  setNav();const app=$('app');
  if(S.view==='lib')app.innerHTML=viewLib();
  else if(S.view==='svcs')app.innerHTML=viewSvcs();
  else if(S.view==='svc')app.innerHTML=viewSvc();
  else if(S.view==='edit'){app.innerHTML=viewEdit();bindEdit()}
  else if(S.view==='team')app.innerHTML=viewTeam();
  if(S.view==='svc'&&!canEdit())document.querySelectorAll('.fs0 input,.fs0 select,.fs0 button:not([data-act=it-play])').forEach(e=>{e.disabled=true;if(/del|add-item/.test(e.dataset.act||''))e.hidden=true});
  if(S.view==='lib'){const i=$('q');i.addEventListener('input',()=>{S.q=i.value;$('songGrid').innerHTML=songCards()})}
  renderPlayer(true);updateLive();
}
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const hay=s=>norm(s.title+' '+s.artist+' '+String(s.body||'').replace(/\[[^\]]*\]/g,''));
const matches=(s,q)=>{const w=norm(q).split(/\s+/).filter(Boolean);if(!w.length)return true;const h=hay(s);return w.every(x=>h.includes(x))};
const teamKey=s=>s.playKey||s.key;
const ssLink=q=>`<a href="https://www.cifraclub.com/?q=${encodeURIComponent(q)}" target="_blank" rel="noopener">Buscar «${esc(q)}» en Cifra Club</a> · <a href="https://acordes.lacuerda.net/busca.php?exp=${encodeURIComponent(q)}" target="_blank" rel="noopener">en LaCuerda</a> · <a href="https://songselect.ccli.com/search/results?search=${encodeURIComponent(q)}" target="_blank" rel="noopener">en SongSelect (CCLI)</a>`;
function songCards(){
  const q=S.q.trim();const list=songsSorted().filter(s=>matches(s,q));
  if(!list.length)return`<div class="empty">${S.songs.size?'Ninguna canción coincide con la búsqueda.<br><br>'+ssLink(q)+'<br><span class="note">Ábrela, copia la letra con acordes y pégala en «Nueva canción»: se acomoda sola, con su tono.</span>':(S.songsReady?('Todavía no hay canciones.'+(isAdmin()?'<br><br><button class="pri" data-act="seed">Importar canciones de ejemplo</button>':'')):S.dbState==='none'?'No se pudo conectar con la base de datos. Revisa la conexión.':'Cargando el repertorio…')}</div>`;
  return list.map(s=>{const first=String(s.body||'').split(/\n/).map(l=>l.replace(/\[[^\]]*\]/g,'')).find(l=>l.trim()&&!sectionName(l))||'';
    return`<div class="card"><div class="top2"><div><h3>${esc(s.title||'Sin título')}</h3><div class="meta">${esc(s.artist||'Artista desconocido')}${s.bpm?' · '+esc(s.bpm)+' BPM':''}</div></div><span class="key" title="Tono del equipo">${esc(keyLabel(teamKey(s)))}</span></div>
    <div class="prev">${esc(first)}</div><div class="acts"><label class="tono">Tocar en<select data-act="card-key" data-id="${esc(s.id)}" aria-label="Tono para tocar">${keyOptions(s.key,S.cardKey[s.id]||teamKey(s))}</select></label><button class="pri" data-act="play" data-id="${esc(s.id)}">Abrir</button>${canEdit()?`<button data-act="edit" data-id="${esc(s.id)}">Editar</button>`:''}</div></div>`}).join('');
}
function viewLib(){return`<div class="hero"><div><h1>Canciones</h1><p>${S.songs.size} en el repertorio. Abre una para cambiar el tono y ver los acordes de tu instrumento.</p></div>
  <div class="row"><input id="q" class="search" type="search" placeholder="Buscar título, artista o letra" value="${esc(S.q)}" aria-label="Buscar">${canEdit()?'<button class="pri" data-act="new-song">Nueva canción</button>':''}</div></div>${statusLine()}<div class="grid" id="songGrid">${songCards()}</div>`}
function viewSvcs(){
  const list=svcsSorted();
  return`<div class="hero"><div><h1>Servicios</h1><p>Planea el orden de las canciones y el tono de cada una. Desde aquí diriges en vivo.</p></div>${canEdit()?'<button class="pri" data-act="new-svc">Nuevo servicio</button>':''}</div>${statusLine()}
  <div class="grid">${list.length?list.map(v=>`<button class="card" data-act="open-svc" data-id="${esc(v.id)}"><div class="meta">${esc(fmtDate(v.date))}</div><h3>${esc(v.name||'Servicio')}</h3><div class="meta">${(v.items||[]).length} canciones${S.live?.active&&S.live.serviceId===v.id?' · <b style="color:var(--acc)">En vivo ahora</b>':''}</div></button>`).join(''):`<div class="empty">${S.svcsReady?'No hay servicios planeados. Crea el primero.':'Cargando…'}</div>`}</div>`}
function keyOptions(orig,sel){const minor=keyInfo(orig).minor,list=minor?KEYS_MIN:KEYS_MAJ;const si=keyInfo(sel);return list.map(k=>{const i=keyInfo(k);return`<option value="${k}"${i.pc===si.pc?' selected':''}>${esc(keyLabel(k))}</option>`}).join('')}
function viewSvc(){
  const v=S.services.get(S.svcId);if(!v)return`<div class="empty">Este servicio ya no existe. <button data-act="nav" data-v="svcs">Volver</button></div>`;
  const items=v.items||[];
  return`<div class="hero"><div><button class="ghost" data-act="nav" data-v="svcs">‹ Servicios</button><h1 style="margin-top:10px">${esc(v.name||'Servicio')}</h1><p>${esc(fmtDate(v.date))}</p></div>
   <div class="row"><button data-act="rehearse" ${items.length?'':'disabled'}>Ensayar</button>${canEdit()?`<button class="pri" data-act="lead" ${items.length?'':'disabled'}>Dirigir en vivo</button>`:''}</div></div>
   <div class="fs0"><div class="form" style="margin-bottom:18px"><label class="w2">Nombre<input id="svName" value="${esc(v.name)}"></label><label>Fecha<input id="svDate" type="date" value="${esc(v.date)}"></label><label>Notas<input id="svNotes" value="${esc(v.notes||'')}" placeholder="Ej. Santa Cena"></label></div>
   <div class="svc">${items.map((it,i)=>{const s=S.songs.get(it.songId);return`<div class="item"><div class="n">${i+1}</div><div class="t"><b>${esc(s?s.title:'Canción eliminada')}</b><br><span>${esc(s?s.artist:'')}${s?' · original '+esc(keyLabel(s.key)):''}</span></div>
     <div class="ctl"><select data-act="it-key" data-i="${i}" aria-label="Tono">${s?keyOptions(s.key,it.key||s.key):''}</select><input data-act="it-who" data-i="${i}" value="${esc(it.who||'')}" placeholder="Voz / quién dirige" aria-label="Quién canta"><button data-act="it-up" data-i="${i}" aria-label="Subir" ${i?'':'disabled'}>↑</button><button data-act="it-down" data-i="${i}" aria-label="Bajar" ${i<items.length-1?'':'disabled'}>↓</button><button data-act="it-play" data-i="${i}">Abrir</button><button data-act="it-del" data-i="${i}" aria-label="Quitar">✕</button></div></div>`}).join('')||'<div class="empty">Agrega las canciones de este servicio.</div>'}</div>
   <div class="row" style="margin-top:14px"><button class="pri" data-act="add-item">Agregar canción</button><button class="ghost" data-act="del-svc" style="margin-inline-start:auto">Eliminar servicio</button></div></div>`}
function viewEdit(){
  const s=S.editId?S.songs.get(S.editId):null,d=s||{title:'',artist:'',key:'G',bpm:'',body:''};
  return`<div class="hero"><div><button class="ghost" data-act="nav" data-v="lib">‹ Canciones</button><h1 style="margin-top:10px">${s?'Editar canción':'Nueva canción'}</h1></div></div>
  <form class="form" id="edForm"><label class="w2">Título<input id="edTitle" required value="${esc(d.title)}"></label><label class="w2">Artista<input id="edArtist" value="${esc(d.artist)}"></label>
  <label>Tono original<select id="edKey">${[...KEYS_MAJ,...KEYS_MIN].map(k=>`<option value="${k}"${k===d.key?' selected':''}>${esc(keyLabel(k))}</option>`).join('')}</select></label><label>BPM<input id="edBpm" inputmode="numeric" value="${esc(d.bpm||'')}"></label>
  <div class="help w2">Escribe el acorde entre corchetes justo antes de la sílaba: <code>[G]Santo, [D]santo</code>. Las secciones van entre llaves: <code>{Coro}</code>. ¿Copiaste una canción con los acordes en la línea de arriba? Pégala aquí y se convierte sola (o toca «Convertir»).<div id="ssl" style="margin-top:6px"></div></div>
  <label class="w4">Letra y acordes<textarea id="edBody" spellcheck="false">${esc(d.body)}</textarea></label>
  <div class="row w4"><button type="button" data-act="convert">Convertir acordes de arriba</button><button type="submit" class="pri">Guardar</button><button type="button" class="ghost" data-act="nav" data-v="lib">Cancelar</button>${s?'<button type="button" class="ghost" data-act="del-song" style="margin-inline-start:auto">Eliminar</button>':''}</div></form>
  <p class="note">Respeta los derechos de autor: agrega canciones que tu iglesia tenga licencia para usar (por ejemplo, con CCLI).</p>`}
function setKeyFrom(k){if(!k)return;const i=keyInfo(k);const list=i.minor?KEYS_MIN:KEYS_MAJ;const m=list.find(x=>keyInfo(x).pc===i.pc);if(m&&$('edKey'))$('edKey').value=m}
function bindEdit(){$('edForm').addEventListener('submit',e=>{e.preventDefault();saveSong()});
  const t=$('edBody');t.addEventListener('paste',()=>{const was=t.value;setTimeout(()=>{const v=t.value;const lines=v.replace(/\t/g,'    ').split(/\r?\n/);if(lines.some(isChordLine)||/^\s*tom\s*:/im.test(v)){t.value=convertAbove(v);setKeyFrom(convertAbove.key);toast('Convertí los acordes automáticamente. Revisa que quedaron en su lugar.')}},0)});
  const ti=$('edTitle'),ln=$('ssl');const upd=()=>{ln.innerHTML=ti.value.trim()?ssLink(ti.value.trim()):''};ti.addEventListener('input',upd);upd()}

/* ---------- reproductor ---------- */
function playerCtx(){const p=S.player;if(!p)return null;if(p.serviceId){const v=S.services.get(p.serviceId);if(!v)return null;const items=v.items||[];const it=items[p.idx];if(!it)return null;return{svc:v,items,it,song:S.songs.get(it.songId),lk:p.serviceId+':'+p.idx}}return{song:S.songs.get(p.songId),lk:'s:'+p.songId}}
let lastPlayerKey='';
function renderPlayer(keep){
  const L=$('layer');if(!S.player){if(L.querySelector('.player'))L.innerHTML='';document.body.style.overflow='';return}
  const c=playerCtx();document.body.style.overflow='hidden';
  const sc=$('scroller'),frac=keep&&sc?sc.scrollTop/Math.max(1,sc.scrollHeight-sc.clientHeight):0;
  if(!c||!c.song){L.innerHTML=`<div class="player"><div class="pbar"><button data-act="close-player">‹ Volver</button><div class="pt"><h2>No se encontró la canción</h2></div></div></div>`;return}
  const s=c.song,orig=keyInfo(s.key),target=S.localKey[c.lk]||(c.it&&c.it.key)||teamKey(s),ti=keyInfo(target),semi=(ti.pc-orig.pc+12)%12,flats=flatsFor(ti.pc,ti.minor);
  const chords=songChords(s.body,semi,flats),local=S.localKey[c.lk]&&keyInfo(S.localKey[c.lk]).pc!==keyInfo(c.it?(c.it.key||teamKey(s)):teamKey(s)).pc&&canEdit();
  const inst=[['pi','Piano'],['ac','Acústica'],['el','Eléctrica'],['ba','Bajo']];
  const n=c.items?c.items.length:0,i=S.player.idx;
  const nextSong=c.items&&c.items[i+1]?S.songs.get(c.items[i+1].songId):null;
  L.innerHTML=`<div class="player"><div class="pbar"><button data-act="close-player">‹ Volver</button>
   <div class="pt"><h2>${esc(s.title)}</h2><p>${esc(s.artist||'')}${c.it&&c.it.who?' · '+esc(c.it.who):''} · original ${esc(keyLabel(s.key))}${s.bpm?' · '+esc(s.bpm)+' BPM':''}</p></div>
   ${c.items?`<div class="pnav"><button data-act="pprev" ${i?'':'disabled'} aria-label="Anterior">‹</button><span>${i+1} / ${n}</span><button data-act="pnext" ${i<n-1?'':'disabled'} aria-label="Siguiente">›</button></div>`:''}
   <div class="plive" id="plive"></div></div>
   <div class="keys" role="group" aria-label="Elegir tono">${(orig.minor?KEYS_MIN:KEYS_MAJ).map(k=>{const kp=keyInfo(k).pc;return`<button data-act="kset" data-k="${k}" class="${kp===ti.pc?'on':''}" aria-pressed="${kp===ti.pc}">${esc(keyLabel(k))}${kp===orig.pc?'<small>orig.</small>':''}</button>`}).join('')}</div>
   <div class="ptools"><div class="keyc"><button data-act="kstep" data-d="-1" aria-label="Bajar medio tono">−</button><select id="pKey" aria-label="Tono">${keyOptions(s.key,target)}</select><button data-act="kstep" data-d="1" aria-label="Subir medio tono">+</button></div>
   ${local?`<button class="pri" data-act="savekey">${c.it?'Guardar tono en el servicio':'Guardar como tono del equipo'}</button>`:''}
   <div class="seg" role="group" aria-label="Instrumento">${inst.map(([k,l])=>`<button data-act="inst" data-k="${k}" class="${S.inst===k?'on':''}">${l}</button>`).join('')}</div>
   <div class="seg"><button data-act="fs" data-d="-2" aria-label="Letra más pequeña">A−</button><button data-act="fs" data-d="2" aria-label="Letra más grande">A+</button></div>
   <button data-act="lyr" class="${S.lyr?'on':''}">Solo letra</button>
   <button data-act="nota">${S.nota==='latin'?'Do Re Mi':'C D E'}</button></div>
   <div class="strip">${S.lyr?'':chords.map(ch=>`<button class="dg" data-act="chord" data-c="${esc(ch)}"><b>${esc(ch)}</b>${diagram(ch,S.inst,.62)}</button>`).join('')}</div>
   <div class="scroller" id="scroller"><div class="sheetb ${S.lyr?'lyronly':''}" style="--fs:${S.fs}px">${renderBody(s.body,semi,flats)}</div>
   ${nextSong?`<div class="endnext"><button class="pri" data-act="pnext">Siguiente: ${esc(nextSong.title)} ›</button></div>`:''}</div></div>`;
  const nsc=$('scroller');if(keep)nsc.scrollTop=frac*(nsc.scrollHeight-nsc.clientHeight);
  bindScroller(nsc);$('pKey').addEventListener('change',e=>{S.localKey[c.lk]=e.target.value;renderPlayer(true)});
  updateLive();
}
function openPlayer(p){S.player=p;S.paused=false;renderPlayer();requestWake()}
function closePlayer(){S.player=null;renderPlayer();releaseWake();render()}
async function requestWake(){try{if(navigator.wakeLock&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){wake=null}}
function releaseWake(){try{wake&&wake.release()}catch(e){}wake=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.player)requestWake()});

/* ---------- en vivo ---------- */
const isLeader=()=>S.leading&&S.live&&S.live.leader===tabId&&S.live.active;
function validLive(d){return d&&typeof d==='object'&&typeof d.serviceId==='string'&&Number.isInteger(d.idx)&&typeof d.t==='number'}
function writeLive(d){S.live=d;updateLive();if(db)queue('live',()=>db.doc('live/now').set(d))}
function startLead(serviceId,idx){S.leading=true;S.follow=true;writeLive({active:true,serviceId,idx,leader:tabId,scroll:0,t:Date.now()})}
function stopLead(){if(S.live)writeLive({...S.live,active:false,t:Date.now()});S.leading=false}
function onLive(d,src){
  if(!validLive(d))return;
  const prev=S.live;S.live=d;if(S.leading&&d.leader!==tabId)S.leading=false;
  if(d.active&&S.follow&&d.leader!==tabId){
    const same=S.player&&S.player.serviceId===d.serviceId&&S.player.idx===d.idx;
    if(!same){if(S.services.has(d.serviceId)){S.player={serviceId:d.serviceId,idx:d.idx};S.paused=false;renderPlayer();scrollTo(d.scroll||0)}}
    else if(typeof d.scroll==='number'&&!S.paused&&(!prev||prev.scroll!==d.scroll))scrollTo(d.scroll);
  }
  if(S.view==='svcs')render();else updateLive();
}
let progScroll=0;
function scrollTo(f){const sc=$('scroller');if(!sc||typeof f!=='number'||!isFinite(f))return;progScroll=Date.now();sc.scrollTop=Math.max(0,Math.min(1,f))*(sc.scrollHeight-sc.clientHeight)}
let emitT=0,dbT=null,scT=null,scBusy=false,scNext=null;
function sendScroll(f){const d={svc:S.live.serviceId,idx:S.live.idx,f,t:Date.now(),leader:tabId};if(scBusy){scNext=d;return}scBusy=true;setDoc(doc(fsdb,'live/scroll'),d).catch(()=>{}).finally(()=>{scBusy=false;if(scNext){const n=scNext;scNext=null;sendScroll(n.f)}})}
function bindScroller(sc){
  sc.addEventListener('scroll',()=>{if(!isLeader()||!S.player||S.player.serviceId!==S.live.serviceId)return;const f=sc.scrollTop/Math.max(1,sc.scrollHeight-sc.clientHeight);const now=Date.now();
    if(now-emitT>300){emitT=now;sendScroll(f)}else{clearTimeout(scT);scT=setTimeout(()=>sendScroll(f),320)}
    clearTimeout(dbT);dbT=setTimeout(()=>{if(isLeader())writeLive({...S.live,scroll:f,t:Date.now()})},1200)},{passive:true});
  const manual=()=>{if(!isLeader()&&S.live&&S.live.active&&S.follow&&!S.paused&&S.player&&S.player.serviceId===S.live.serviceId){S.paused=true;updateLive()}};
  sc.addEventListener('wheel',manual,{passive:true});sc.addEventListener('touchmove',manual,{passive:true});
}
function liveText(){const v=S.services.get(S.live.serviceId);const n=v?(v.items||[]).length:0;const s=v&&v.items&&v.items[S.live.idx]?S.songs.get(v.items[S.live.idx].songId):null;
  return`«${esc(v?v.name:'Servicio')}» · ${S.live.idx+1}/${n}${s?' · '+esc(s.title):''}`}
function updateLive(){
  const pe=$('peers');if(S.peers>1){pe.hidden=false;pe.textContent=S.peers+' dispositivos conectados'}else pe.hidden=true;
  const bar=$('livebar'),pl=$('plive');const on=S.live&&S.live.active;
  let h='';
  if(on&&isLeader())h=`<span class="dot"></span> Estás dirigiendo ${liveText()} <button data-act="stop-lead">Terminar</button>`;
  else if(on)h=`<span class="dot"></span> En vivo: ${liveText()} ${S.follow?'<button data-act="unfollow">Dejar de seguir</button>':'<button data-act="follow">Seguir al líder</button>'}`;
  bar.hidden=!on||!!S.player;bar.innerHTML=on?`<div class="in">${h}</div>`:'';
  if(pl){const c=S.player;let p='';if(c&&c.serviceId){if(on&&S.live.serviceId===c.serviceId)p=h;else if(canEdit())p=`<button data-act="lead-here">Dirigir en vivo desde aquí</button>`}else if(on)p=h;pl.innerHTML=p}
  let fn=document.querySelector('.follownote');
  if(S.paused&&S.player&&on&&!isLeader()){if(!fn){fn=document.createElement('div');fn.className='follownote';document.body.appendChild(fn)}fn.innerHTML='Desplazaste por tu cuenta <button data-act="resume">Volver a seguir</button>'}else if(fn)fn.remove();
}

/* ---------- diálogos ---------- */
function dialog(html){const d=document.createElement('div');d.className='scrim';d.innerHTML=`<div class="dlg" role="dialog" aria-modal="true">${html}</div>`;d.addEventListener('click',e=>{if(e.target===d)d.remove()});document.body.appendChild(d);return d}
function confirmBox(msg,yes,fn){const d=dialog(`<h3>${esc(msg)}</h3><div class="row"><button class="pri" data-x="y">${esc(yes)}</button><button data-x="n">Cancelar</button></div>`);d.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(!x)return;d.remove();if(x.dataset.x==='y')fn()})}
let chordVi=0;
function chordBox(ch){chordVi=0;const d=dialog('');const draw=()=>{const n=S.inst==='pi'||S.inst==='ba'?1:guitarVoicings(ch,S.inst==='el').length;
  const nm={pi:'Piano',ac:'Guitarra acústica',el:'Guitarra eléctrica',ba:'Bajo eléctrico'}[S.inst];
  const p=parseChord(ch);const extra=S.inst==='ba'?'<p class="note">R = nota del bajo. Los círculos vacíos son las otras notas del acorde.</p>':S.inst==='pi'&&p&&p.b!=null?'<p class="note">En dorado, la nota del bajo (mano izquierda).</p>':'';
  d.firstChild.innerHTML=`<div class="big"><h3>${esc(ch)}</h3><p class="note">${nm}${n>1?` · posición ${chordVi%n+1} de ${n}`:''}</p>${diagram(ch,S.inst,S.inst==='pi'?1.6:2,chordVi)}${extra}</div><div class="row">${n>1?'<button data-x="next">Otra posición</button>':''}<button class="pri" data-x="close">Cerrar</button></div>`};
  draw();d.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(!x)return;if(x.dataset.x==='next'){chordVi++;draw()}else d.remove()})}
function pickSong(fn){const d=dialog(`<h3>Agregar canción</h3><input id="pq" type="search" placeholder="Buscar" aria-label="Buscar"><div class="plist" id="pl"></div>`);
  const draw=()=>{const q=$('pq').value;$('pl').innerHTML=songsSorted().filter(s=>matches(s,q)).map(s=>`<button data-x="${esc(s.id)}"><span><b>${esc(s.title)}</b> <span class="note">${esc(s.artist||'')}</span></span><span class="key">${esc(keyLabel(teamKey(s)))}</span></button>`).join('')||'<p class="note">No hay canciones.</p>'};
  draw();$('pq').addEventListener('input',draw);$('pq').focus();d.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(x){fn(x.dataset.x);d.remove()}})}

/* ---------- escrituras ---------- */
function need(){if(!db)return false;if(!canEdit()){toast(S.user?'Tu correo aún no está autorizado como editor. Pídele al administrador que te agregue.':'Inicia sesión como editor para hacer cambios.');if(!S.user)loginBox();return false}return true}
function saveSong(){if(!need())return;const d={title:$('edTitle').value.trim(),artist:$('edArtist').value.trim(),key:$('edKey').value,bpm:$('edBpm').value.trim(),body:$('edBody').value,updatedAt:Date.now()};
  if(!d.title){toast('Escribe el título.');return}
  const id=S.editId||('s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));const old=S.songs.get(id);if(!old)d.createdAt=Date.now();else d.createdAt=old.createdAt||Date.now();
  S.songs.set(id,{id,...d});queue('songs/'+id,()=>db.doc('songs/'+id).set(d)).then(()=>{});toast('Canción guardada');S.view='lib';S.editId=null;render()}
function svcItems(){const v=S.services.get(S.svcId);return v?(v.items||[]).map(x=>({...x})):[]}
function svcPatch(patch){if(!need())return;const id=S.svcId,v=S.services.get(id);if(!v)return;S.services.set(id,{...v,...patch});queue('services/'+id,()=>db.doc('services/'+id).update(patch))}
function newSvc(){if(!need())return;const id='v'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);const d={name:'Servicio dominical',date:nextSunday(),notes:'',items:[],createdAt:Date.now()};S.services.set(id,{id,...d});queue('services/'+id,()=>db.doc('services/'+id).set(d));S.svcId=id;S.view='svc';render()}

/* ---------- eventos ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id,i=+b.dataset.i;
  if(a==='nav'){S.view=b.dataset.v;render();scrollTo0()}
  else if(a==='new-song'){S.editId=null;S.view='edit';render()}
  else if(a==='edit'){S.editId=id;S.view='edit';render();scrollTo0()}
  else if(a==='play'){if(S.cardKey[id])S.localKey['s:'+id]=S.cardKey[id];openPlayer({songId:id})}
  else if(a==='convert'){const t=$('edBody');t.value=convertAbove(t.value);setKeyFrom(convertAbove.key);toast('Listo: revisa que los acordes quedaron en su lugar.')}
  else if(a==='del-song')confirmBox('¿Eliminar esta canción del repertorio?','Eliminar',()=>{if(!need())return;const sid=S.editId;S.songs.delete(sid);queue('songs/'+sid,()=>db.doc('songs/'+sid).delete());S.view='lib';S.editId=null;render()});
  else if(a==='new-svc')newSvc();
  else if(a==='open-svc'){S.svcId=id;S.view='svc';render();scrollTo0()}
  else if(a==='del-svc')confirmBox('¿Eliminar este servicio?','Eliminar',()=>{if(!need())return;const sid=S.svcId;S.services.delete(sid);queue('services/'+sid,()=>db.doc('services/'+sid).delete());S.view='svcs';render()});
  else if(a==='add-item')pickSong(sid=>{const s=S.songs.get(sid);const it=svcItems();it.push({songId:sid,key:teamKey(s),who:''});svcPatch({items:it});render()});
  else if(a==='it-up'||a==='it-down'){const it=svcItems(),j=a==='it-up'?i-1:i+1;if(j<0||j>=it.length)return;[it[i],it[j]]=[it[j],it[i]];svcPatch({items:it});render()}
  else if(a==='it-del'){const it=svcItems();it.splice(i,1);svcPatch({items:it});render()}
  else if(a==='it-play')openPlayer({serviceId:S.svcId,idx:i});
  else if(a==='rehearse')openPlayer({serviceId:S.svcId,idx:0});
  else if(a==='lead'){openPlayer({serviceId:S.svcId,idx:0});startLead(S.svcId,0)}
  else if(a==='lead-here'){startLead(S.player.serviceId,S.player.idx)}
  else if(a==='stop-lead')stopLead();
  else if(a==='follow'){S.follow=true;S.paused=false;lsSet('follow','1');if(S.live&&S.live.active){S.player=null;onLive({...S.live},'db');render()}requestWake()}
  else if(a==='unfollow'){S.follow=false;lsSet('follow','0');updateLive()}
  else if(a==='resume'){S.paused=false;updateLive();if(S.live)scrollTo(S.live.scroll||0)}
  else if(a==='close-player')closePlayer();
  else if(a==='pprev'||a==='pnext'){const c=playerCtx();if(!c||!c.items)return;const j=S.player.idx+(a==='pnext'?1:-1);if(j<0||j>=c.items.length)return;S.player={...S.player,idx:j};S.paused=false;renderPlayer();if(isLeader()&&S.live.serviceId===S.player.serviceId)writeLive({...S.live,idx:j,scroll:0,t:Date.now()})}
  else if(a==='kset'){const c=playerCtx();if(!c)return;S.localKey[c.lk]=b.dataset.k;renderPlayer(true)}
  else if(a==='kstep'){const c=playerCtx();if(!c||!c.song)return;const cur=keyInfo(S.localKey[c.lk]||(c.it&&c.it.key)||c.song.key),list=cur.minor?KEYS_MIN:KEYS_MAJ;S.localKey[c.lk]=list[(cur.pc+ +b.dataset.d+12)%12];renderPlayer(true)}
  else if(a==='savekey'){const c=playerCtx();if(!c)return;if(!c.it){if(!need())return;const id=c.song.id,k=S.localKey[c.lk];queue('songs/'+id,()=>db.doc('songs/'+id).update({playKey:k}));S.songs.set(id,{...c.song,playKey:k});delete S.localKey[c.lk];renderPlayer(true);toast('Tono del equipo guardado');return}const it=(c.items||[]).map(x=>({...x}));it[S.player.idx].key=S.localKey[c.lk];const sv=S.svcId;S.svcId=S.player.serviceId;svcPatch({items:it});S.svcId=sv;delete S.localKey[c.lk];renderPlayer(true);toast('Tono guardado para todo el equipo')}
  else if(a==='inst'){S.inst=b.dataset.k;lsSet('inst',S.inst);renderPlayer(true)}
  else if(a==='fs'){S.fs=Math.max(14,Math.min(48,S.fs+ +b.dataset.d));lsSet('fs',S.fs);const sh=document.querySelector('.sheetb');if(sh)sh.style.setProperty('--fs',S.fs+'px')}
  else if(a==='lyr'){S.lyr=!S.lyr;lsSet('lyr',S.lyr?'1':'0');renderPlayer(true)}
  else if(a==='nota'){S.nota=S.nota==='latin'?'en':'latin';lsSet('nota',S.nota);renderPlayer(true)}
  else if(a==='chord'){chordBox(b.dataset.c)}
  else if(a==='acct'){S.user?accountBox():loginBox()}
  else if(a==='add-ed'){const i2=$('edMail');const m=i2.value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)){toast('Escribe un correo válido.');return}queue('editors',()=>setDoc(doc(fsdb,'editors',m),{addedBy:S.user.email,at:Date.now()}));i2.value=''}
  else if(a==='del-ed'){const m=b.dataset.m;confirmBox('¿Quitar a '+m+' del equipo de editores?','Quitar',()=>queue('editors',()=>deleteDoc(doc(fsdb,'editors',m))))}
  else if(a==='seed')importSeed();
});
document.addEventListener('click',e=>{const c=e.target.closest('.ch[data-c]');if(c&&!S.lyr)chordBox(c.dataset.c)});
document.addEventListener('change',e=>{const t=e.target;const a=t.dataset&&t.dataset.act;
  if(a==='card-key'){S.cardKey[t.dataset.id]=t.value;return}
  if(a==='it-key'||a==='it-who'){const it=svcItems();const i=+t.dataset.i;if(!it[i])return;it[i][a==='it-key'?'key':'who']=t.value;svcPatch({items:it})}
  else if(t.id==='svName')svcPatch({name:t.value.trim()||'Servicio'});else if(t.id==='svDate')svcPatch({date:t.value});else if(t.id==='svNotes')svcPatch({notes:t.value})});
document.addEventListener('keydown',e=>{if(!S.player||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;if(e.key==='ArrowRight'||e.key==='PageDown'&&e.shiftKey)document.querySelector('[data-act=pnext]')?.click();else if(e.key==='ArrowLeft')document.querySelector('[data-act=pprev]')?.click();else if(e.key==='Escape'&&!document.querySelector('.scrim'))closePlayer()});
function scrollTo0(){window.scrollTo(0,0)}

/* ---------- cuenta y equipo ---------- */
function viewTeam(){
  if(!isAdmin())return'<div class="empty">Solo el administrador ve esta sección.</div>';
  const list=[...S.editors].sort();
  return`<div class="hero"><div><h1>Equipo</h1><p>Las personas de esta lista pueden crear y editar canciones, planear servicios y dirigir en vivo. Todos los demás pueden ver y seguir al líder sin cuenta.</p></div></div>
  <div class="row" style="max-width:640px;margin-bottom:16px"><input id="edMail" type="email" placeholder="correo@ejemplo.com" aria-label="Correo del editor" style="flex:1"><button class="pri" data-act="add-ed">Agregar editor</button></div>
  <div class="svc" style="max-width:640px">${list.map(m=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div class="t"><b>${esc(m)}</b></div><div class="ctl"><button data-act="del-ed" data-m="${esc(m)}">Quitar</button></div></div>`).join('')||'<div class="empty">Todavía no hay editores. Agrega el correo de cada líder o músico que vaya a editar.</div>'}</div>
  <p class="note" style="max-width:640px">Cada editor toca «Entrar» y elige su cuenta de Google con ese mismo correo.</p>
  <div class="row" style="margin-top:20px"><button data-act="seed">Importar canciones de ejemplo</button></div>`}
function loginBox(){
  const d=dialog(`<h3>Entrar al equipo</h3><p class="note">Solo hace falta para editar o dirigir. Para ver las canciones y seguir al líder no necesitas cuenta.</p><div class="row"><button class="pri" data-x="g">Entrar con Google</button><button data-x="close">Cancelar</button></div>`);
  d.addEventListener('click',async e=>{const x=e.target.closest('[data-x]');if(!x)return;if(x.dataset.x==='close'){d.remove();return}
    const prov=new GoogleAuthProvider();prov.setCustomParameters({prompt:'select_account'});
    try{await signInWithPopup(auth,prov);d.remove();toast('Bienvenido')}catch(er){const c=er&&er.code||'';if(/popup-blocked|operation-not-supported|web-storage/.test(c)){signInWithRedirect(auth,prov)}else if(!/popup-closed|cancelled-popup/.test(c))toast(authMsg(er))}})}
function accountBox(){const u=S.user;const d=dialog(`<h3>${esc(u.displayName||u.email)}</h3><p class="note">${esc(u.email)}<br>${canEdit()?(isAdmin()?'Administrador: puedes editar y manejar el equipo.':'Editor: puedes editar y dirigir.'):'Tu correo no está en la lista de editores. Pídele al administrador que te agregue.'}</p><div class="row"><button data-x="out">Salir</button><button class="pri" data-x="close">Cerrar</button></div>`);
  d.addEventListener('click',async e=>{const x=e.target.closest('[data-x]');if(!x)return;if(x.dataset.x==='out'){await signOut(auth);d.remove()}else d.remove()})}
function authMsg(e){const c=e&&e.code||'';if(/unauthorized-domain/.test(c))return'Este dominio no está autorizado en Firebase (Authentication › Configuración › Dominios autorizados).';if(/network/.test(c))return'Sin conexión a internet.';if(/too-many-requests/.test(c))return'Demasiados intentos. Espera unos minutos.';return'No se pudo entrar: '+c}
async function importSeed(){if(!need())return;try{const r=await fetch('./seed.json');const data=await r.json();const b=writeBatch(fsdb);let n=0;
  for(const[id,d]of Object.entries(data.songs||{}))if(!S.songs.has(id)){b.set(doc(fsdb,'songs',id),d);n++}
  for(const[id,d]of Object.entries(data.services||{}))if(!S.services.has(id)){b.set(doc(fsdb,'services',id),d);n++}
  if(!n){toast('Las canciones de ejemplo ya están cargadas.');return}await b.commit();toast('Importadas: '+n)}catch(e){toast(errMsg(e))}}

/* ---------- arranque ---------- */
function start(){
  render();
  if(!firebaseConfig||!firebaseConfig.apiKey||/PEGA|TU_/.test(firebaseConfig.apiKey)){$('app').innerHTML='<div class="empty"><h2>Falta conectar Firebase</h2><p>Pega la configuración de tu proyecto en <code>firebase-config.js</code>.</p></div>';return}
  connect();
}
async function connect(){
  const slow=setTimeout(()=>{if(!S.songsReady){S.dbState='slow';if(!S.player&&S.view!=='edit')render()}},10000);
  const app=initializeApp(firebaseConfig);
  let mem=false;try{mem=sessionStorage.getItem('jw.mem')==='1'}catch(e){}
  try{fsdb=initializeFirestore(app,{localCache:mem?memoryLocalCache():persistentLocalCache({tabManager:persistentSingleTabManager({forceOwnership:true})})})}catch(e){fsdb=getFirestore(app)}
  if(!mem)setTimeout(()=>{if(!S.songsReady&&navigator.onLine){try{sessionStorage.setItem('jw.mem','1')}catch(e){}location.reload()}},9000);
  db={collection:p=>({onSnapshot:(n,e)=>onSnapshot(collection(fsdb,p),n,e)}),
      doc:p=>({set:d=>setDoc(doc(fsdb,p),d),update:d=>updateDoc(doc(fsdb,p),d),delete:()=>deleteDoc(doc(fsdb,p)),onSnapshot:(n,e)=>onSnapshot(doc(fsdb,p),s=>n({exists:s.exists(),data:()=>s.data(),metadata:s.metadata}),e)})};
  auth=getAuth(app);let unEd=null;
  getRedirectResult(auth).catch(er=>toast(authMsg(er)));
  onAuthStateChanged(auth,u=>{S.user=u||null;S.admin=false;if(u)getDoc(doc(fsdb,'admin/check')).then(()=>{S.admin=true;refresh()},()=>{});
    if(unEd){unEd();unEd=null}S.editors=new Set();
    if(u)unEd=onSnapshot(collection(fsdb,'editors'),sn=>{S.editors=new Set(sn.docs.map(d=>d.id.toLowerCase()));refresh()},()=>{});
    refresh()});
  const refresh=()=>{setNav();if(S.player)renderPlayer(true);else if(S.view!=='edit'){const f=document.activeElement&&document.activeElement.id;if((S.view==='svc'||S.view==='team')&&document.activeElement.tagName==='INPUT')return;render()}};
  db.collection('songs').onSnapshot(sn=>{S.songs=new Map(sn.docs.map(d=>[d.id,{id:d.id,...d.data()}]));if(!sn.metadata.fromCache){S.songsReady=true;S.dbState='ok';clearTimeout(slow)}refresh()},()=>{S.dbState='none';refresh()});
  db.collection('services').onSnapshot(sn=>{S.services=new Map(sn.docs.map(d=>[d.id,{id:d.id,...d.data()}]));if(!sn.metadata.fromCache)S.svcsReady=true;refresh();if(S.live&&S.live.active&&S.follow&&!S.player&&S.live.leader!==tabId)onLive({...S.live},'db')},()=>{});
  db.doc('live/now').onSnapshot(sn=>{if(sn.exists)onLive(sn.data(),'db')},()=>{});
  onSnapshot(doc(fsdb,'live/scroll'),sn=>{if(!sn.exists()||sn.metadata.hasPendingWrites)return;const d=sn.data();if(!d||typeof d.f!=='number'||d.leader===tabId)return;if(S.follow&&!S.paused&&S.player&&S.live&&S.live.active&&S.live.leader!==tabId&&d.svc===S.player.serviceId&&d.idx===S.player.idx)scrollTo(d.f)},()=>{});
}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
start();
