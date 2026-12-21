import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {initializeFirestore,getFirestore,persistentLocalCache,persistentSingleTabManager,memoryLocalCache,collection,doc,onSnapshot,setDoc,updateDoc,deleteDoc,writeBatch,getDoc} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signOut,signInAnonymously} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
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
function nn(pc,flats){pc=(pc%12+12)%12;return (flats?FL:SH)[pc]}
function dispChord(ch){if(S.nota!=='latin')return ch;return String(ch).replace(/(^|\/)([A-G])([#b]?)/g,(m,p,l,a)=>p+(a==='b'?LFL:LSH)[pcOf(l,a)])}
function keyLabel(k){const i=keyInfo(k);return dispChord(nn(i.pc,flatsFor(i.pc,i.minor))+(i.minor?'m':''))}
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
  const out=[];let open=false;const card=()=>{if(!open){out.push('<section class="scard">');open=true}};
  for(const raw of String(body||'').split(/\r?\n/)){
    const line=raw.replace(/\s+$/,'');if(!line.trim()){if(open)out.push('<div class="gap"></div>');continue}
    const sec=sectionName(line);if(sec){if(open)out.push('</section>');open=false;card();out.push(`<div><span class="sec">${esc(sec)}</span></div>`);continue}
    card();
    if(!/\[/.test(line)){out.push(`<div class="lyr">${esc(line)}</div>`);continue}
    const segs=parseLine(line),chordOnly=segs.every(s=>!s.t.trim());let h='';
    segs.forEach((s,si)=>{const c=s.c?tChord(s.c,semi,flats):'';const words=s.t.match(/\S+\s*|\s+/g)||[''];
      words.forEach((w,i)=>{const cc=i===0?c:'';const mid=cc&&w&&!/\s$/.test(w)&&i===words.length-1&&si<segs.length-1&&/^\S/.test(segs[si+1].t);h+=`<span class="sg"><span class="ch"${cc?` data-c="${esc(cc)}"`:''}>${cc?esc(dispChord(cc)):' '}</span><span class="tx${mid?' mid':''}">${w?esc(w):' '}</span></span>`})});
    out.push(`<div class="ln${chordOnly?' only':''}">${h}</div>`)}
  if(open)out.push('</section>');
  return out.join('').replace(/(<div class="gap"><\/div>)+<\/section>/g,'</section>');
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
  leading:false,paused:false,cardKey:{},keyFilter:'',oq:'',odraft:null,ck:{pc:7,minor:false},det:new Set(),playing:null,user:null,admin:false,member:null,members:new Map(),teamCode:'',lastStart:null,authReady:false,editors:new Set(),peers:0,dbState:'loading',songsReady:false,svcsReady:false};
let db=null,wake=null,auth=null,fsdb=null;
const myMail=()=>String(S.user&&S.user.email||'').toLowerCase();
const isAdmin=()=>!!(S.user&&S.admin);
const ROLES={lider:'Líder de alabanza',musico:'Músico',sonidista:'Sonidista',ver:'Congregación'};
const canEdit=()=>!!(S.user&&(S.admin||(S.member&&/^(musico|sonidista)$/.test(S.member.role))||S.editors.has(myMail())));
const myName=()=>S.member&&S.member.name||(S.admin&&S.user&&(S.user.displayName||'').split(' ')[0])||lsGet('name','');
const myRole=()=>S.admin?'lider':S.member?S.member.role:lsGet('role','');
const songsSorted=()=>[...S.songs.values()].sort((a,b)=>String(a.title||'').localeCompare(String(b.title||''),'es'));
const svcsSorted=()=>[...S.services.values()].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
function fmtDate(d){const m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return'Sin fecha';return new Date(+m[1],m[2]-1,+m[3]).toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
function nextSunday(){const d=new Date();d.setDate(d.getDate()+((7-d.getDay())%7||7));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const chains={};function queue(path,fn){chains[path]=(chains[path]||Promise.resolve()).then(fn).catch(e=>{toast(errMsg(e));throw e}).catch(()=>{});return chains[path]}

/* ---------- vistas ---------- */
const NAVS=['lib','svcs','online','circle','team'];
function setNav(){
  const ac=$('acct');if(ac)ac.textContent=myName()?myName()+(ROLES[myRole()]?' · '+ROLES[myRole()]:''):'Entrar';
  const tm=$('nav-team');if(tm)tm.hidden=!isAdmin();
  const cur=S.view==='edit'?'lib':S.view==='svc'?'svcs':S.view;
  NAVS.forEach(v=>{const b=$('nav-'+v);if(b)b.classList.toggle('on',v===cur)});
  const tl=$('themeLbl');if(tl)tl.textContent=document.documentElement.dataset.theme==='light'?'Modo noche':'Modo día';
}
function statusLine(){if(!db&&S.dbState==='none')return'<p class="status">Sin conexión con la base de datos: mostrando la copia guardada en este dispositivo.</p>';if(S.dbState==='slow')return'<p class="status">Conectando… lo que ves puede estar desactualizado.</p>';return''}
function render(){
  setNav();const app=$('app');
  if(S.view==='lib')app.innerHTML=viewLib();
  else if(S.view==='svcs')app.innerHTML=viewSvcs();
  else if(S.view==='svc')app.innerHTML=viewSvc();
  else if(S.view==='edit'){app.innerHTML=viewEdit();bindEdit()}
  else if(S.view==='team')app.innerHTML=viewTeam();
  else if(S.view==='online'){app.innerHTML=viewOnline();bindOnline()}
  else if(S.view==='circle'){app.innerHTML=viewCircle()}
  if(S.view==='svc'&&!canEdit())document.querySelectorAll('.fs0 input,.fs0 select,.fs0 button:not([data-act=it-play])').forEach(e=>{e.disabled=true;if(/del|add-item/.test(e.dataset.act||''))e.hidden=true});
  if(S.view==='lib'){const i=$('q');i.addEventListener('input',()=>{S.q=i.value;$('songGrid').innerHTML=songCards()})}
  renderPlayer(true);updateLive();
}
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const hay=s=>norm(s.title+' '+s.artist+' '+String(s.body||'').replace(/\[[^\]]*\]/g,''));
const matches=(s,q)=>{const w=norm(q).split(/\s+/).filter(Boolean);if(!w.length)return true;const h=hay(s);return w.every(x=>h.includes(x))};
const teamKey=s=>s.playKey||s.key;
const PAL=[['#ff6a3d','#5b1131'],['#2ed3b7','#123a5c'],['#ffc94d','#8a2d0c'],['#ff5d8f','#2a1450'],['#5ab8ff','#14284d'],['#f4a261','#264653'],['#ff8a5c','#1f3b4d'],['#e9c46a','#5b1131']];
function hue(s){let h=0;for(const c of String(s||''))h=(h*31+c.charCodeAt(0))>>>0;return PAL[h%PAL.length]}
const SOURCES=[
  ['Cifra Club','Acordes y letras','CC','#f26b21',q=>`https://www.cifraclub.com/?q=${encodeURIComponent(q)}`],
  ['LaCuerda','Acordes en español','LC','#1f78c8',q=>`https://acordes.lacuerda.net/busca.php?exp=${encodeURIComponent(q)}`],
  ['SongSelect','Con licencia CCLI','CCLI','#0f8f7a',q=>`https://songselect.ccli.com/search/results?search=${encodeURIComponent(q)}`],
  ['Google','Acordes en la web','G','#4b5563',q=>`https://www.google.com/search?q=${encodeURIComponent(q+' acordes')}`],
  ['YouTube','Escúchala','▶','#e11d48',q=>`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`]];
const srcLinks=q=>SOURCES.map(([n,d,ic,col,u])=>`<a class="src" href="${u(q)}" target="_blank" rel="noopener"><i style="background:${col}">${ic}</i><span><b>${n}</b><small>${d}</small></span></a>`).join('');
const ssLink=q=>SOURCES.slice(0,3).map(([n,,,,u])=>`<a href="${u(q)}" target="_blank" rel="noopener">${n}</a>`).join(' · ');
function songCards(){
  const q=S.q.trim();let list=songsSorted().filter(s=>matches(s,q));
  if(S.keyFilter)list=list.filter(s=>keyInfo(teamKey(s)).pc===keyInfo(S.keyFilter).pc&&keyInfo(teamKey(s)).minor===keyInfo(S.keyFilter).minor);
  if(!list.length){
    if(S.songs.size)return`<div class="empty"><h3>No está en el repertorio${q?` «${esc(q)}»`:''}</h3><p>Búscala en línea, copia la letra con acordes y pégala: se acomoda sola.</p><button class="pri" data-act="go-online"><svg><use href="#i-web"/></svg>Buscar «${esc(q||'canción')}» en línea</button></div>`;
    return`<div class="empty">${S.songsReady?`<h3>Tu repertorio está vacío</h3><p>Agrega la primera canción o búscala en línea.</p>${isAdmin()?'<button class="pri" data-act="seed">Importar himnos de ejemplo</button>':''}`:S.dbState==='none'?'No se pudo conectar con la base de datos. Revisa la conexión.':'Cargando el repertorio…'}</div>`}
  return list.map(s=>{const [c1,c2]=hue(s.title);const first=String(s.body||'').split(/\n/).map(l=>l.replace(/\[[^\]]*\]/g,'')).find(l=>l.trim()&&!sectionName(l))||'';
    return`<article class="cover"><button class="art" style="--c1:${c1};--c2:${c2}" data-act="play" data-id="${esc(s.id)}" aria-label="Abrir ${esc(s.title)}"><span class="playglyph"><svg><use href="#i-play"/></svg></span><span class="bigkey">${esc(keyLabel(teamKey(s)))}</span><h3>${esc(s.title||'Sin título')}</h3><span class="by">${esc(s.artist||'Artista desconocido')}</span></button>
    <div class="cbody"><div class="prev">${esc(first)}</div><div class="cacts"><label class="tono">Tocar en<select data-act="card-key" data-id="${esc(s.id)}" aria-label="Tono para tocar">${keyOptions(s.key,S.cardKey[s.id]||teamKey(s))}</select></label>${canEdit()?`<button class="ghost" data-act="edit" data-id="${esc(s.id)}" aria-label="Editar"><svg><use href="#i-edit"/></svg></button>`:''}</div></div></article>`}).join('');
}
function viewLib(){
  const keys=[...new Set(songsSorted().map(s=>keyLabel(teamKey(s))))];const ks=[...new Map(songsSorted().map(s=>[keyLabel(teamKey(s)),teamKey(s)])).entries()];
  return`<section class="hero"><div class="eyebrow">${S.songs.size} canciones · ${S.services.size} servicios</div><h1>Repertorio</h1><p>Abre una canción, elige el tono de quien canta y mira los acordes de tu instrumento. Si no la tienes, búscala en línea y agrégala en segundos.</p>
  <div class="row"><div class="searchbox"><svg><use href="#i-search"/></svg><input id="q" type="search" placeholder="Busca por título, artista o una frase de la letra" value="${esc(S.q)}" aria-label="Buscar"></div>${canEdit()?'<button class="pri" data-act="new-song"><svg><use href="#i-plus"/></svg>Nueva canción</button>':''}<button data-act="go-online"><svg><use href="#i-web"/></svg>Buscar en línea</button></div></section>
  ${statusLine()}${ks.length>1?`<div class="chips" role="group" aria-label="Filtrar por tono"><button data-act="kfilter" data-k="" class="${S.keyFilter?'':'on'}">Todos los tonos</button>${ks.sort((a,b)=>keyInfo(a[1]).pc-keyInfo(b[1]).pc).map(([l,k])=>`<button data-act="kfilter" data-k="${esc(k)}" class="${S.keyFilter&&keyLabel(S.keyFilter)===l?'on':''}">${esc(l)}</button>`).join('')}</div>`:''}
  <div class="grid" id="songGrid">${songCards()}</div>`}
function viewSvcs(){
  const list=svcsSorted();
  return`<section class="hero"><div class="eyebrow">Planeación</div><h1>Servicios</h1><p>Arma el orden de las canciones, el tono de cada voz y dirige en vivo: cuando cambias de canción o bajas la letra, todas las tabletas te siguen.</p>${canEdit()?'<div class="row"><button class="pri" data-act="new-svc"><svg><use href="#i-plus"/></svg>Nuevo servicio</button></div>':''}</section>${statusLine()}
  <div class="svcgrid">${list.length?list.map(v=>{const m=String(v.date||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);const dt=m?new Date(+m[1],m[2]-1,+m[3]):null;
   return`<button class="svccard" data-act="open-svc" data-id="${esc(v.id)}"><span class="cal"><b>${dt?dt.getDate():'–'}</b><span>${dt?dt.toLocaleDateString('es',{month:'short'}):''}</span></span><span><span class="note">${esc(fmtDate(v.date))}</span><h3>${esc(v.name||'Servicio')}</h3><span class="note">${(v.items||[]).length} canciones</span>${S.live?.active&&S.live.serviceId===v.id?' <span class="livetag"><span class="dot"></span>En vivo</span>':''}</span></button>`}).join(''):`<div class="empty">${S.svcsReady?'<h3>No hay servicios planeados</h3>Crea el primero.':'Cargando…'}</div>`}</div>`}
function keyOptions(orig,sel){const minor=keyInfo(orig).minor,list=minor?KEYS_MIN:KEYS_MAJ;const si=keyInfo(sel);return list.map(k=>{const i=keyInfo(k);return`<option value="${k}"${i.pc===si.pc?' selected':''}>${esc(keyLabel(k))}</option>`}).join('')}
function viewSvc(){
  const v=S.services.get(S.svcId);if(!v)return`<div class="empty">Este servicio ya no existe. <button data-act="nav" data-v="svcs">Volver</button></div>`;
  const items=v.items||[];
  return`<section class="hero"><button data-act="nav" data-v="svcs">‹ Servicios</button><h1 style="margin-top:16px">${esc(v.name||'Servicio')}</h1><p>${esc(fmtDate(v.date))} · ${items.length} canciones</p>
   <div class="row"><button data-act="rehearse" ${items.length?'':'disabled'}><svg><use href="#i-play"/></svg>Ensayar</button>${isAdmin()?`<button class="pri" data-act="lead" ${items.length?'':'disabled'}><span class="dot"></span>Dirigir en vivo</button>`:'<span class="note">Cuando el líder empiece en vivo, tu pantalla lo seguirá sola.</span>'}</div></section>
   <div class="fs0"><div class="panel form" style="margin-bottom:18px"><label class="w2">Nombre<input id="svName" value="${esc(v.name)}"></label><label>Fecha<input id="svDate" type="date" value="${esc(v.date)}"></label><label>Notas<input id="svNotes" value="${esc(v.notes||'')}" placeholder="Ej. Santa Cena"></label></div>
   <div class="setlist">${items.map((it,i)=>{const s=S.songs.get(it.songId);return`<div class="item"><div class="n">${i+1}</div><div class="t"><b>${esc(s?s.title:'Canción eliminada')}</b><span>${esc(s?s.artist:'')}${s?' · original '+esc(keyLabel(s.key)):''}</span></div>
     <div class="ctl"><select data-act="it-key" data-i="${i}" aria-label="Tono">${s?keyOptions(s.key,it.key||s.key):''}</select><input data-act="it-who" data-i="${i}" value="${esc(it.who||'')}" placeholder="Voz / quién dirige" aria-label="Quién canta"><button data-act="it-up" data-i="${i}" aria-label="Subir" ${i?'':'disabled'}>↑</button><button data-act="it-down" data-i="${i}" aria-label="Bajar" ${i<items.length-1?'':'disabled'}>↓</button><button class="pri" data-act="it-play" data-i="${i}" aria-label="Abrir"><svg><use href="#i-play"/></svg></button><button class="ghost" data-act="it-del" data-i="${i}" aria-label="Quitar">✕</button></div></div>`}).join('')||'<div class="empty">Agrega las canciones de este servicio.</div>'}</div>
   <div class="row" style="margin-top:14px"><button class="pri" data-act="add-item"><svg><use href="#i-plus"/></svg>Agregar canción</button><button class="ghost" data-act="del-svc" style="margin-inline-start:auto">Eliminar servicio</button></div></div>`}
function editorFields(d,pre){return`<label class="w2">Título<input id="${pre}Title" required value="${esc(d.title)}"></label><label class="w2">Artista<input id="${pre}Artist" value="${esc(d.artist)}"></label>
  <label>Tono original<select id="${pre}Key">${[...KEYS_MAJ,...KEYS_MIN].map(k=>`<option value="${k}"${k===d.key?' selected':''}>${esc(keyLabel(k))}</option>`).join('')}</select></label><label>BPM<input id="${pre}Bpm" inputmode="numeric" value="${esc(d.bpm||'')}"></label>`}
function viewEdit(){
  const s=S.editId?S.songs.get(S.editId):null,d=s||{title:'',artist:'',key:'G',bpm:'',body:''};
  return`<section class="hero"><button data-act="nav" data-v="lib">‹ Repertorio</button><h1 style="margin-top:16px">${s?'Editar canción':'Nueva canción'}</h1><p>Pega la canción con los acordes arriba de la letra y se acomoda sola.</p></section>
  <form class="panel form" id="edForm">${editorFields(d,'ed')}
  <div class="help w2">Acorde entre corchetes antes de la sílaba: <code>[G]Santo, [D]santo</code>. Secciones entre llaves: <code>{Coro}</code>.<div id="ssl" style="margin-top:6px"></div></div>
  <label class="w4">Letra y acordes<textarea id="edBody" spellcheck="false">${esc(d.body)}</textarea></label>
  <div class="row w4"><button type="button" data-act="convert">Convertir acordes de arriba</button><button type="submit" class="pri">Guardar</button><button type="button" class="ghost" data-act="nav" data-v="lib">Cancelar</button>${s?'<button type="button" class="ghost" data-act="del-song" style="margin-inline-start:auto">Eliminar</button>':''}</div></form>`}
function setKeyFrom(k,id){if(!k)return;const i=keyInfo(k);const list=i.minor?KEYS_MIN:KEYS_MAJ;const m=list.find(x=>keyInfo(x).pc===i.pc);const el=$(id||'edKey');if(m&&el)el.value=m}
function autoConvert(t,keyId,after){t.addEventListener('paste',()=>{setTimeout(()=>{const v=t.value;const lines=v.replace(/\t/g,'    ').split(/\r?\n/);if(lines.some(isChordLine)||/^\s*tom\s*:/im.test(v)){t.value=convertAbove(v);setKeyFrom(convertAbove.key,keyId);toast('Acordes acomodados automáticamente. Revisa que quedaron en su lugar.')}after&&after()},0)})}
function bindEdit(){$('edForm').addEventListener('submit',e=>{e.preventDefault();saveSong()});
  autoConvert($('edBody'),'edKey');
  const ti=$('edTitle'),ln=$('ssl');const upd=()=>{ln.innerHTML=ti.value.trim()?'Buscar acordes en '+ssLink(ti.value.trim()):''};ti.addEventListener('input',upd);upd()}

/* ---------- buscar en línea ---------- */
function viewOnline(){
  const q=S.oq||'';const d=S.odraft||{title:'',artist:'',key:'G',bpm:'',body:''};
  return`<section class="hero"><div class="eyebrow">Buscar en línea</div><h1>Trae cualquier canción</h1><p>Búscala en tu sitio de acordes favorito, copia la letra con acordes y pégala aquí. La app acomoda los acordes, toma el tono y la guarda para todo el equipo.</p>
   <div class="row"><div class="searchbox"><svg><use href="#i-search"/></svg><input id="oq" type="search" placeholder="Nombre de la canción o artista" value="${esc(q)}" aria-label="Canción a buscar"></div></div></section>
  <div class="steps">
   <div class="panel"><h2><span class="step-n">1</span>Búscala</h2><p class="note">Se abre en otra pestaña. Copia desde el título hasta el final de la letra.</p><div class="sources" id="srcs">${srcLinks(q||'alabanza')}</div>
    <div class="help" style="margin-top:14px"><b>Consejo:</b> en Cifra Club o LaCuerda mantén presionado el texto, elige «Seleccionar todo» o arrastra, y copia. No importa si se copian otras cosas: puedes borrarlas en la vista previa.</div></div>
   <div class="panel"><h2><span class="step-n">2</span>Pégala aquí</h2>
    <form class="form" id="onForm" style="margin-top:14px">${editorFields(d,'on')}
    <label class="w4">Letra con acordes<textarea id="onBody" spellcheck="false" placeholder="Pega aquí la canción copiada…" style="min-height:220px">${esc(d.body)}</textarea></label>
    <div class="row w4">${canEdit()?'<button class="pri" type="submit">Guardar en el repertorio</button>':'<span class="note">Para guardarla en el repertorio, entra con una cuenta de editor.</span>'}<button type="button" data-act="convert-on">Acomodar acordes</button><button type="button" class="ghost" data-act="clear-on">Borrar</button></div></form></div>
  </div>
  <div class="sec-title"><h2><span class="step-n">3</span>Vista previa</h2><span class="note">Así se verá en las tabletas</span></div>
  <div class="preview" id="onPrev"></div>`}
function bindOnline(){
  const q=$('oq');q.addEventListener('input',()=>{S.oq=q.value;$('srcs').innerHTML=srcLinks(q.value.trim()||'alabanza')});
  q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const a=document.querySelector('#srcs a');if(a)a.click()}});
  const t=$('onBody');const keep=()=>{S.odraft={title:$('onTitle').value,artist:$('onArtist').value,key:$('onKey').value,bpm:$('onBpm').value,body:t.value};prevOnline()};
  autoConvert(t,'onKey',()=>{guessTitle();keep()});
  ['onTitle','onArtist','onKey','onBpm','onBody'].forEach(id=>$(id).addEventListener('input',keep));$('onKey').addEventListener('change',keep);
  $('onForm').addEventListener('submit',e=>{e.preventDefault();saveOnline()});prevOnline()}
function guessTitle(){const ti=$('onTitle');if(ti.value.trim())return;const q=($('oq').value||'').trim();if(q)ti.value=q.replace(/\b\w/g,c=>c.toUpperCase())}
function prevOnline(){const p=$('onPrev');if(!p)return;const b=$('onBody').value;if(!b.trim()){p.innerHTML='<p class="note">Aquí aparecerá la canción con los acordes sobre la letra.</p>';return}const k=$('onKey').value,ki=keyInfo(k);p.innerHTML=`<div class="sheetb">${renderBody(b,0,flatsFor(ki.pc,ki.minor))}</div>`}
function saveOnline(){if(!need())return;const title=$('onTitle').value.trim();if(!title){toast('Escribe el título.');$('onTitle').focus();return}
  const body=$('onBody').value;if(!body.trim()){toast('Pega la letra con acordes.');return}
  const final=/\[[A-G]/.test(body)?body:convertAbove(body);
  const d={title,artist:$('onArtist').value.trim(),key:$('onKey').value,bpm:$('onBpm').value.trim(),body:final,createdAt:Date.now(),updatedAt:Date.now(),source:'web'};
  const id='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);S.songs.set(id,{id,...d});queue('songs/'+id,()=>db.doc('songs/'+id).set(d));
  S.odraft=null;S.oq='';toast('«'+title+'» ya está en el repertorio');openPlayer({songId:id})}

/* ---------- círculo armónico ---------- */
const FIFTHS=[0,7,2,9,4,11,6,1,8,3,10,5];
const DEG_MAJ=[['I',0,'maj','Tónica','t'],['ii',2,'m','Subdominante','s'],['iii',4,'m','Tónica','t'],['IV',5,'maj','Subdominante','s'],['V',7,'maj','Dominante','d'],['vi',9,'m','Tónica (relativa menor)','t'],['vii°',11,'dim','Dominante','d']];
const DEG_MIN=[['i',0,'m','Tónica','t'],['ii°',2,'dim','Subdominante','s'],['III',3,'maj','Tónica (relativa mayor)','t'],['iv',5,'m','Subdominante','s'],['v',7,'m','Dominante','d'],['V',7,'maj','Dominante (armónica)','d'],['VI',8,'maj','Subdominante','s'],['VII',10,'maj','Dominante','d']];
const PROG_MAJ=[['La más usada en adoración','I V vi IV'],['Clásica de himno','I IV V I'],['Balada','I vi IV V'],['Emotiva','vi IV I V'],['Alabanza alegre','I IV vi V'],['Gospel / jazz','ii V I'],['Puente que sube','IV V vi'],['Cierre con fuerza','IV V I']];
const PROG_MIN=[['Épica','i VI III VII'],['Clásica menor','i iv V i'],['Descendente','i VII VI V'],['Moderna','i VI VII i']];
const cname=(pc,q,fl)=>nn(pc,fl)+({maj:'',m:'m',dim:'dim'}[q]);
function degChords(){const k=S.ck,deg=k.minor?DEG_MIN:DEG_MAJ,fl=flatsFor(k.pc,k.minor);return deg.map(([rn,iv,q,fn,cl])=>({rn,ch:cname(k.pc+iv,q,fl),fn,cl}))}
function wheelSVG(){
  const k=S.ck,W=500,c=W/2,R1=238,R2=172,R3=112,R4=62;const fl=x=>flatsFor(x,false);
  const majPc=k.minor?(k.pc+3)%12:k.pc;const idx=FIFTHS.indexOf(majPc);
  const role=i=>{const d=(i-idx+12)%12;return d===0?'t':d===1?'d':d===11?'s':null};
  const arc=(r0,r1,a0,a1)=>{const p=(r,a)=>[c+r*Math.sin(a),c-r*Math.cos(a)];const [x0,y0]=p(r1,a0),[x1,y1]=p(r1,a1),[x2,y2]=p(r0,a1),[x3,y3]=p(r0,a0);return`M${x0} ${y0}A${r1} ${r1} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z`};
  const COL={t:'var(--acc)',s:'var(--gold)',d:'var(--teal)'};let s=`<svg class="wheel" viewBox="0 0 ${W} ${W}" role="img" aria-label="Círculo de quintas">`;
  s+=`<circle cx="${c}" cy="${c}" r="${R1+6}" fill="var(--surface)" stroke="var(--line)"/>`;
  FIFTHS.forEach((pc,i)=>{const a0=(i-.5)*Math.PI/6,a1=(i+.5)*Math.PI/6,am=i*Math.PI/6,r=role(i);
    const selMaj=!k.minor&&pc===k.pc,selMin=k.minor&&((pc+9)%12)===k.pc;
    s+=`<path class="seg" data-act="ckey" data-k="${pc}" data-m="0" d="${arc(R2,R1,a0+.01,a1-.01)}" fill="${r?COL[r]:'var(--surface2)'}" fill-opacity="${r?(selMaj?1:.8):1}" stroke="${selMaj?'var(--ink)':'none'}" stroke-width="3"/>`;
    s+=`<path class="seg" data-act="ckey" data-k="${(pc+9)%12}" data-m="1" d="${arc(R3,R2-4,a0+.012,a1-.012)}" fill="${r?COL[r]:'var(--raise)'}" fill-opacity="${r?(selMin?1:.5):1}" stroke="${selMin?'var(--ink)':'none'}" stroke-width="3"/>`;
    const tm=[c+(R1+R2)/2*Math.sin(am),c-(R1+R2)/2*Math.cos(am)],tn=[c+(R2+R3)/2*Math.sin(am),c-(R2+R3)/2*Math.cos(am)];
    s+=`<text x="${tm[0]}" y="${tm[1]+9}" text-anchor="middle" font-size="26" fill="${r?'#120a10':'var(--ink)'}" style="font-family:var(--disp);font-weight:800">${esc(nn(pc,fl(pc)))}</text>`;
    s+=`<text x="${tn[0]}" y="${tn[1]+6}" text-anchor="middle" font-size="17" fill="${r?'#120a10':'var(--mute)'}">${esc(nn((pc+9)%12,fl(pc))+'m')}</text>`;
    const sig=[0,1,2,3,4,5,6,-5,-4,-3,-2,-1][i];const tr=[c+(R1+16)*Math.sin(am),c-(R1+16)*Math.cos(am)];
  });
  const bdim=(majPc+11)%12;
  s+=`<circle cx="${c}" cy="${c}" r="${R4+44}" fill="var(--bg2)" stroke="var(--line)"/><text x="${c}" y="${c-22}" text-anchor="middle" font-size="14" fill="var(--mute)">Tono</text><text x="${c}" y="${c+18}" text-anchor="middle" font-size="38" fill="var(--ink)" style="font-family:var(--disp);font-weight:800">${esc(cname(k.pc,k.minor?'m':'maj',flatsFor(k.pc,k.minor)))}</text><text x="${c}" y="${c+44}" text-anchor="middle" font-size="13" fill="var(--mute)">${esc((k.minor?'relativo ':'relativo ')+cname(k.minor?(k.pc+3)%12:(k.pc+9)%12,k.minor?'maj':'m',flatsFor(k.pc,k.minor)))}</text>`;
  return s+'</svg>'}
function viewCircle(){
  const k=S.ck,fl=flatsFor(k.pc,k.minor),dc=degChords(),deg=Object.fromEntries((k.minor?DEG_MIN:DEG_MAJ).map(d=>[d[0],d]));
  const progs=(k.minor?PROG_MIN:PROG_MAJ).map(([n,p],pi)=>{const rns=p.split(' ');return`<div class="prog"><div class="pn"><b>${esc(n)}</b><small>${esc(p)}</small></div><div class="pc" id="pg${pi}">${rns.map(r=>{const d=deg[r];return`<span>${esc(cname(k.pc+d[1],d[2],fl))}<em>${esc(r)}</em></span>`}).join('')}</div><button class="playbtn" data-act="pplay" data-p="${pi}" aria-label="Escuchar progresión"><svg><use href="#i-${S.playing===pi?'stop':'play'}"/></svg></button></div>`}).join('');
  const det=[...Array(12)].map((_,pc)=>[pc,'maj']).concat([...Array(12)].map((_,pc)=>[pc,'m']));
  return`<section class="hero"><div class="eyebrow">Tocar de oído</div><h1>Círculo armónico</h1><p>Toca un tono en el círculo y verás los acordes que «viven» en él. Casi todas las canciones de alabanza usan solo estos acordes: aprende a escucharlos por su función y podrás seguir cualquier canción.</p></section>
  <div class="circle-wrap"><div class="panel">${wheelSVG()}<div class="legend"><span><i style="background:var(--acc)"></i>Tónica: reposo, «casa»</span><span><i style="background:var(--gold)"></i>Subdominante: se aleja</span><span><i style="background:var(--teal)"></i>Dominante: pide volver</span></div>
   <div class="row" style="margin-top:12px"><button data-act="cmode" class="${k.minor?'':'on'}">Mayor</button><button data-act="cmode" class="${k.minor?'on':''}">Menor</button><span class="note">Afuera mayores, adentro menores.</span></div></div>
   <div><h2>Acordes de ${esc(cname(k.pc,k.minor?'m':'maj',fl))}</h2><p class="note">Toca un acorde para oírlo y ver cómo se forma en tu instrumento. Los números (I, IV, V…) son iguales en todos los tonos: así se transporta de oído.</p>
    <div class="diat" id="diat">${dc.map((d,i)=>`<button class="deg ${d.cl}" data-act="cchord" data-c="${esc(d.ch)}" data-i="${i}"><span class="rn">${esc(d.rn)}</span><span class="cn">${esc(dispChord(d.ch))}</span><span class="fn">${esc(d.fn)}</span></button>`).join('')}</div></div></div>
  <div class="sec-title"><h2>Progresiones para practicar</h2><span class="note">Escúchalas y trata de reconocerlas en las canciones</span></div>
  <div class="progs">${progs}</div>
  <div class="sec-title"><h2>¿En qué tono está la canción?</h2><button class="ghost" data-act="dclear">Limpiar</button></div>
  <div class="panel"><p class="note" style="margin-top:0">Marca los acordes que escuchas o que ves en una cifra, y te digo en qué tono está.</p>
   <div class="detect">${det.map(([pc,q])=>{const n=cname(pc,q,flatsFor(pc,q==='m'));return`<button data-act="dtoggle" data-c="${pc}${q}" class="${S.det.has(pc+q)?'on':''}">${esc(dispChord(n))}</button>`}).join('')}</div>
   <div class="result">${detectResult()}</div></div>
  <div class="sec-title"><h2>Cómo sacar una canción de oído</h2></div>
  <div class="tips">${[['1. Encuentra la nota de casa','Canta la última nota del coro. Casi siempre es la tónica: ese es el tono.'],['2. Sigue el bajo','La nota más grave suele ser la raíz del acorde. Búscala en el bajo o en la mano izquierda del piano.'],['3. Piensa en números','Si la canción va I–V–vi–IV en un tono, irá igual en cualquier otro. Solo cambian los nombres.'],['4. Escucha la tensión','Cuando la música «pide» volver a casa, estás en el V (dominante). Cuando descansa, en el I.'],['5. Mayor o menor','Los acordes mayores suenan brillantes; los menores (ii, iii, vi) suenan más íntimos.'],['6. Practica con el círculo','Toca las progresiones de arriba y canta encima. Tu oído aprende a reconocerlas.']].map(([t,d])=>`<div class="tip"><b>${t}</b>${d}</div>`).join('')}</div>`}
function detectResult(){
  if(!S.det.size)return'<span class="note">Marca al menos dos acordes.</span>';
  const sel=[...S.det].map(x=>({pc:+x.match(/^\d+/)[0],q:x.replace(/^\d+/,'')}));const res=[];
  for(let pc=0;pc<12;pc++){const set=DEG_MAJ.map(d=>((pc+d[1])%12)+d[2]);const hit=sel.filter(s=>set.includes(s.pc+s.q)).length;const tonic=sel.some(s=>s.pc===pc&&s.q==='maj');const rel=sel.some(s=>s.pc===(pc+9)%12&&s.q==='m');res.push({pc,hit,score:hit*10+(tonic?3:0)+(rel?1:0)})}
  res.sort((a,b)=>b.score-a.score);const best=res.filter(r=>r.hit===sel.length).slice(0,3);const show=best.length?best:res.slice(0,2);
  return(best.length?'':'<span class="note" style="width:100%">Ningún tono tiene todos esos acordes. Los más cercanos:</span>')+show.map(r=>{const fl=flatsFor(r.pc,false);return`<button data-act="ckey" data-k="${r.pc}" data-m="0"><b>${esc(dispChord(cname(r.pc,'maj',fl)))}</b><small>o ${esc(dispChord(cname((r.pc+9)%12,'m',fl)))} · ${r.hit}/${sel.length} acordes</small></button>`}).join('')}

/* ---------- sonido ---------- */
let AC=null;
function ac(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C()}if(AC.state==='suspended')AC.resume();return AC}
function playChord(ch,dur=1.6,when=0){
  const a=ac();if(!a)return;const t=chordTones(ch);if(!t)return;const t0=a.currentTime+when+.02;
  const mid=n=>440*Math.pow(2,(n-69)/12);const root=48+t.r;const bass=36+((t.b??t.r));
  const notes=[bass,...t.iv.map(i=>root+i+(i>12?-12:0)).map(n=>n<52?n+12:n)];
  const master=a.createGain();master.gain.value=.0001;master.connect(a.destination);
  master.gain.exponentialRampToValueAtTime(.35,t0+.02);master.gain.exponentialRampToValueAtTime(.12,t0+.5);master.gain.exponentialRampToValueAtTime(.0001,t0+dur);
  notes.forEach((n,i)=>{const o=a.createOscillator(),g=a.createGain();o.type=i===0?'sine':'triangle';o.frequency.value=mid(n);g.gain.value=i===0?.5:.22;o.connect(g).connect(master);o.start(t0+i*.012);o.stop(t0+dur+.05)});
}
let progTimer=[];
function stopProg(){progTimer.forEach(clearTimeout);progTimer=[];S.playing=null;document.querySelectorAll('.pc span.now').forEach(e=>e.classList.remove('now'))}
function playProg(pi){
  if(S.playing===pi){stopProg();render();return}stopProg();S.playing=pi;render();
  const k=S.ck,fl=flatsFor(k.pc,k.minor),deg=Object.fromEntries((k.minor?DEG_MIN:DEG_MAJ).map(d=>[d[0],d]));const p=(k.minor?PROG_MIN:PROG_MAJ)[pi][1].split(' ');
  const step=1.25;const seq=[...p,...p];seq.forEach((r,j)=>{const d=deg[r];playChord(cname(k.pc+d[1],d[2],fl),step+.1,j*step);
    progTimer.push(setTimeout(()=>{const sp=document.querySelectorAll('#pg'+pi+' span');sp.forEach((e,x)=>e.classList.toggle('now',x===j%p.length))},j*step*1000))});
  progTimer.push(setTimeout(()=>{stopProg();if(S.view==='circle')render()},seq.length*step*1000+200))}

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
  const prevSong=c.items&&c.items[i-1]?S.songs.get(c.items[i-1].songId):null;
  const [pc1,pc2]=hue(s.title);L.innerHTML=`<div class="player"><div class="pbar" style="--c1:${pc1};--c2:${pc2}">
   <div class="ptop"><button class="pback" data-act="close-player" aria-label="Volver">‹</button><span class="pmeta">${c.items?`${i+1} de ${n}`:'Repertorio'}</span>
   <button class="kpill" data-act="kpick" aria-label="Cambiar tono">Tono ${esc(keyLabel(target))} ▾</button><button class="popt" data-act="popts" aria-label="Ajustes de lectura">Aa</button></div>
   <h2>${esc(s.title)}</h2><p>${esc(s.artist||'')}${c.it&&c.it.who?' · Voz: '+esc(c.it.who):''}${s.bpm?' · '+esc(s.bpm)+' BPM':''}</p>
   ${local?`<button class="pri savek" data-act="savekey">${c.it?'Guardar este tono en el servicio':'Guardar como tono del equipo'}</button>`:''}</div>
   <div class="scroller" id="scroller"><div class="sheetb ${S.lyr?'lyronly':''}" style="--fs:${S.fs}px">${renderBody(s.body,semi,flats)}</div>
   ${nextSong?`<div class="endnext"><button class="pri" data-act="pnext">Siguiente: ${esc(nextSong.title)} ›</button></div>`:''}</div>
   <div class="dock"><div class="plive" id="plive"></div>
   ${S.lyr||!chords.length?'':`<div class="dchords">${chords.map(ch=>`<button class="dc" data-act="chord" data-c="${esc(ch)}"><b>${esc(dispChord(ch))}</b><span class="dgm">${diagram(ch,S.inst,.62)}</span></button>`).join('')}</div>`}
   ${c.items?`<div class="dnav"><button data-act="pprev" ${i?'':'disabled'}>‹ ${prevSong?esc(prevSong.title):'Inicio'}</button><button data-act="pnext" ${i<n-1?'':'disabled'}>${nextSong?esc(nextSong.title):'Fin'} ›</button></div>`:''}</div></div>`;
  S._pc=c;S._orig=orig;S._ti=ti;refreshPop();
  const nsc=$('scroller');if(keep)nsc.scrollTop=frac*(nsc.scrollHeight-nsc.clientHeight);
  bindScroller(nsc);bindPinch(nsc);
  updateLive();
}
function keyPickHtml(){const orig=S._orig,ti=S._ti;if(!orig)return'';
  return`<h3>Tono</h3><div class="kgrid">${(orig.minor?KEYS_MIN:KEYS_MAJ).map(k=>{const kp=keyInfo(k).pc;return`<button data-act="kset" data-k="${k}" class="${kp===ti.pc?'on':''}" aria-pressed="${kp===ti.pc}">${esc(keyLabel(k))}${kp===orig.pc?'<small>original</small>':''}</button>`}).join('')}</div>
  <div class="row"><button data-act="kstep" data-d="-1">− Medio tono</button><button data-act="kstep" data-d="1">+ Medio tono</button><button class="pri" data-x="close">Listo</button></div>`}
function optsHtml(){const inst=[['pi','Piano'],['ac','Acústica'],['el','Eléctrica'],['ba','Bajo']];
  return`<h3>Lectura</h3><label class="note">Tamaño de letra</label><div class="row"><button data-act="fs" data-d="-2" aria-label="Letra más pequeña">A−</button><b class="fsv">${S.fs}</b><button data-act="fs" data-d="2" aria-label="Letra más grande">A+</button></div>
  <label class="note">Mi instrumento (diagramas)</label><div class="seg">${inst.map(([k,l])=>`<button data-act="inst" data-k="${k}" class="${S.inst===k?'on':''}">${l}</button>`).join('')}</div>
  <div class="row"><button data-act="lyr" class="${S.lyr?'on':''}">${S.lyr?'Mostrar acordes':'Solo letra'}</button><button data-act="nota">Notación: ${S.nota==='latin'?'Do Re Mi':'C D E'}</button></div>
  <p class="note">En el celular también puedes pellizcar la letra para agrandarla.</p><div class="row"><button class="pri" data-x="close">Listo</button></div>`}
function pop(kind){document.querySelectorAll('.scrim.pop').forEach(e=>e.remove());const d=dialog(kind==='k'?keyPickHtml():optsHtml());d.classList.add('pop','pop-'+kind);d.addEventListener('click',e=>{const x=e.target.closest('[data-x=close]');if(x)d.remove()});}
function refreshPop(){const k=document.querySelector('.scrim.pop-k .dlg'),o=document.querySelector('.scrim.pop-o .dlg');if(k)k.innerHTML=keyPickHtml();if(o)o.innerHTML=optsHtml()}
function bindPinch(sc){let d0=0,f0=0;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  sc.addEventListener('touchstart',e=>{if(e.touches.length===2){d0=dist(e.touches);f0=S.fs}},{passive:true});
  sc.addEventListener('touchmove',e=>{if(e.touches.length===2&&d0){e.preventDefault();S.fs=Math.round(Math.max(14,Math.min(48,f0*dist(e.touches)/d0)));const sh=document.querySelector('.sheetb');if(sh)sh.style.setProperty('--fs',S.fs+'px')}},{passive:false});
  sc.addEventListener('touchend',e=>{if(d0&&e.touches.length<2){d0=0;lsSet('fs',S.fs);refreshPop()}},{passive:true})}
function openPlayer(p){S.player=p;S.paused=false;renderPlayer();requestWake()}
function closePlayer(){S.player=null;renderPlayer();releaseWake();render()}
async function requestWake(){try{if(navigator.wakeLock&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}}catch(e){wake=null}}
function releaseWake(){try{wake&&wake.release()}catch(e){}wake=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.player)requestWake()});

/* ---------- en vivo ---------- */
const isLeader=()=>S.leading&&S.live&&S.live.leader===tabId&&S.live.active;
function validLive(d){return d&&typeof d==='object'&&typeof d.serviceId==='string'&&Number.isInteger(d.idx)&&typeof d.t==='number'}
function writeLive(d){S.live=d;updateLive();if(db)queue('live',()=>db.doc('live/now').set(d))}
function startLead(serviceId,idx){if(!isAdmin()){toast('Solo el líder de alabanza puede dirigir en vivo.');return}S.leading=true;S.follow=true;const now=Date.now();S.lastStart=now;writeLive({active:true,serviceId,idx,leader:tabId,leaderName:myName()||'El líder',start:now,scroll:0,t:now})}
function stopLead(){if(S.live)writeLive({...S.live,active:false,t:Date.now()});S.leading=false}
function onLive(d,src){
  if(!validLive(d))return;
  const prev=S.live;S.live=d;if(S.leading&&d.leader!==tabId)S.leading=false;
  if(d.active&&d.leader!==tabId&&d.start&&d.start!==S.lastStart){S.lastStart=d.start;S.follow=true;S.paused=false;lsSet('follow','1');S.player=null}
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
  else if(on)h=`<span class="dot"></span> ${S.live.leaderName?esc(S.live.leaderName)+' dirige ':'En vivo: '}${liveText()} ${S.follow?'<button data-act="unfollow">Dejar de seguir</button>':'<button data-act="follow">Seguir al líder</button>'}`;
  bar.hidden=!on||!!S.player;bar.innerHTML=on?`<div class="in">${h}</div>`:'';
  if(pl){const c=S.player;let p='';if(c&&c.serviceId){if(on&&S.live.serviceId===c.serviceId)p=h;else if(isAdmin())p=`<button data-act="lead-here">Dirigir en vivo desde aquí</button>`}else if(on)p=h;pl.innerHTML=p}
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
  d.firstChild.innerHTML=`<div class="big"><h3>${esc(dispChord(ch))}</h3><p class="note">${nm}${n>1?` · posición ${chordVi%n+1} de ${n}`:''}</p>${diagram(ch,S.inst,S.inst==='pi'?1.6:2,chordVi)}${extra}</div><div class="row" style="justify-content:center"><button data-x="snd"><svg><use href="#i-sound"/></svg>Escuchar</button>${n>1?'<button data-x="next">Otra posición</button>':''}<button class="pri" data-x="close">Cerrar</button></div>`};
  draw();d.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(!x)return;if(x.dataset.x==='next'){chordVi++;draw()}else if(x.dataset.x==='snd')playChord(ch);else d.remove()})}
function pickSong(fn){const d=dialog(`<h3>Agregar canción</h3><input id="pq" type="search" placeholder="Buscar" aria-label="Buscar"><div class="plist" id="pl"></div>`);
  const draw=()=>{const q=$('pq').value;$('pl').innerHTML=songsSorted().filter(s=>matches(s,q)).map(s=>`<button data-x="${esc(s.id)}"><span><b>${esc(s.title)}</b> <span class="note">${esc(s.artist||'')}</span></span><span class="key">${esc(keyLabel(teamKey(s)))}</span></button>`).join('')||'<p class="note">No hay canciones.</p>'};
  draw();$('pq').addEventListener('input',draw);$('pq').focus();d.addEventListener('click',e=>{const x=e.target.closest('[data-x]');if(x){fn(x.dataset.x);d.remove()}})}

/* ---------- escrituras ---------- */
function need(){if(!db)return false;if(!canEdit()){toast('Para agregar o cambiar, entra como músico o sonidista con la clave del equipo.');welcome();return false}return true}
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
  if(a==='nav'){stopProg();S.view=b.dataset.v;render();scrollTo0()}
  else if(a==='go-online'){stopProg();S.oq=S.q||S.oq;S.view='online';render();scrollTo0()}
  else if(a==='kfilter'){S.keyFilter=b.dataset.k;render()}
  else if(a==='theme'){const r=document.documentElement;const nx=r.dataset.theme==='light'?'dark':'light';r.dataset.theme=nx;lsSet('theme',nx);setNav()}
  else if(a==='ckey'){stopProg();S.ck={pc:+b.dataset.k,minor:b.dataset.m==='1'};S.view='circle';render()}
  else if(a==='cmode'){stopProg();const k=S.ck;S.ck=k.minor?{pc:(k.pc+3)%12,minor:false}:{pc:(k.pc+9)%12,minor:true};render()}
  else if(a==='cchord'){playChord(b.dataset.c);document.querySelectorAll('.deg.play').forEach(e=>e.classList.remove('play'));b.classList.add('play');chordBox(b.dataset.c)}
  else if(a==='pplay')playProg(+b.dataset.p);
  else if(a==='dtoggle'){const c=b.dataset.c;S.det.has(c)?S.det.delete(c):S.det.add(c);b.classList.toggle('on');document.querySelector('.result').innerHTML=detectResult()}
  else if(a==='dclear'){S.det.clear();render()}
  else if(a==='convert-on'){const t=$('onBody');t.value=convertAbove(t.value);setKeyFrom(convertAbove.key,'onKey');guessTitle();t.dispatchEvent(new Event('input'))}
  else if(a==='clear-on'){S.odraft=null;render()}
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
  else if(a==='close-player'){document.querySelectorAll('.scrim.pop').forEach(e=>e.remove());closePlayer()}
  else if(a==='kpick')pop('k');
  else if(a==='popts')pop('o');
  else if(a==='pprev'||a==='pnext'){const c=playerCtx();if(!c||!c.items)return;const j=S.player.idx+(a==='pnext'?1:-1);if(j<0||j>=c.items.length)return;S.player={...S.player,idx:j};S.paused=false;renderPlayer();if(isLeader()&&S.live.serviceId===S.player.serviceId)writeLive({...S.live,idx:j,scroll:0,t:Date.now()})}
  else if(a==='kset'){const c=playerCtx();if(!c)return;S.localKey[c.lk]=b.dataset.k;document.querySelectorAll('.scrim.pop-k').forEach(e=>e.remove());renderPlayer(true)}
  else if(a==='kstep'){const c=playerCtx();if(!c||!c.song)return;const cur=keyInfo(S.localKey[c.lk]||(c.it&&c.it.key)||c.song.key),list=cur.minor?KEYS_MIN:KEYS_MAJ;S.localKey[c.lk]=list[(cur.pc+ +b.dataset.d+12)%12];renderPlayer(true)}
  else if(a==='savekey'){const c=playerCtx();if(!c)return;if(!c.it){if(!need())return;const id=c.song.id,k=S.localKey[c.lk];queue('songs/'+id,()=>db.doc('songs/'+id).update({playKey:k}));S.songs.set(id,{...c.song,playKey:k});delete S.localKey[c.lk];renderPlayer(true);toast('Tono del equipo guardado');return}const it=(c.items||[]).map(x=>({...x}));it[S.player.idx].key=S.localKey[c.lk];const sv=S.svcId;S.svcId=S.player.serviceId;svcPatch({items:it});S.svcId=sv;delete S.localKey[c.lk];renderPlayer(true);toast('Tono guardado para todo el equipo')}
  else if(a==='inst'){S.inst=b.dataset.k;lsSet('inst',S.inst);renderPlayer(true)}
  else if(a==='fs'){S.fs=Math.max(14,Math.min(48,S.fs+ +b.dataset.d));lsSet('fs',S.fs);const sh=document.querySelector('.sheetb');if(sh)sh.style.setProperty('--fs',S.fs+'px');refreshPop()}
  else if(a==='lyr'){S.lyr=!S.lyr;lsSet('lyr',S.lyr?'1':'0');renderPlayer(true)}
  else if(a==='nota'){S.nota=S.nota==='latin'?'en':'latin';lsSet('nota',S.nota);renderPlayer(true);if(!S.player)render()}
  else if(a==='chord'){chordBox(b.dataset.c)}
  else if(a==='acct'){(S.member||S.admin)?accountBox():welcome()}
  else if(a==='set-code'){const v=$('tmCode').value.trim();if(v.length<4){toast('Usa al menos 4 letras o números.');return}queue('config',()=>setDoc(doc(fsdb,'config','team'),{code:v,at:Date.now()})).then(()=>{S.teamCode=v;toast('Clave guardada. Compártela con tu equipo.')})}
  else if(a==='del-mem'){const u=b.dataset.u,m=S.members.get(u);confirmBox('¿Quitar a '+(m?m.name:'esta persona')+' del equipo?','Quitar',()=>queue('members',()=>deleteDoc(doc(fsdb,'members',u))))}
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
  if(!isAdmin())return'<div class="empty">Solo el líder de alabanza ve esta sección.</div>';
  const list=[...S.members.entries()].sort((x,y)=>String(x[1].name).localeCompare(String(y[1].name),'es'));
  const legacy=[...S.editors].sort();
  return`<section class="hero"><div class="eyebrow">Líder de alabanza</div><h1>Equipo</h1><p>Músicos y sonidistas entran con su nombre, su cargo y la clave del equipo. Pueden agregar canciones y armar servicios. Solo tú diriges en vivo: cuando empiezas, todas las pantallas te siguen.</p></section>
  <div class="svc" style="max-width:640px;margin-bottom:18px"><div class="item" style="grid-template-columns:minmax(0,1fr) auto;align-items:end"><label class="t"><b>Clave del equipo</b><br><span class="note">Compártela solo con tu equipo. Si la cambias, los que ya entraron siguen dentro.</span><input id="tmCode" value="${esc(S.teamCode)}" placeholder="Ej. jireh2027" aria-label="Clave del equipo" style="margin-top:8px;width:100%"></label><div class="ctl"><button class="pri" data-act="set-code">Guardar clave</button></div></div></div>
  <h3 style="margin:0 0 10px">Miembros</h3>
  <div class="svc" style="max-width:640px">${list.map(([u,m])=>`<div class="item" style="grid-template-columns:minmax(0,1fr) auto"><div class="t"><b>${esc(m.name)}</b> <span class="note">${esc(ROLES[m.role]||m.role)}</span></div><div class="ctl">${m.role==='lider'?'':`<button data-act="del-mem" data-u="${esc(u)}">Quitar</button>`}</div></div>`).join('')||'<div class="empty">Todavía nadie ha entrado al equipo.</div>'}</div>
  ${legacy.length?`<p class="note" style="max-width:640px">Editores por correo (sistema anterior): ${legacy.map(esc).join(', ')}</p>`:''}
  <div class="row" style="margin-top:20px"><button data-act="seed">Importar canciones de ejemplo</button></div>`}
function googleIn(){const prov=new GoogleAuthProvider();prov.setCustomParameters({prompt:'select_account'});
  return signInWithPopup(auth,prov).catch(er=>{const c=er&&er.code||'';if(/popup-blocked|operation-not-supported|web-storage/.test(c)){lsSet('pending','lider');signInWithRedirect(auth,prov);return null}if(!/popup-closed|cancelled-popup/.test(c))toast(authMsg(er));return null})}
async function checkAdmin(){try{await getDoc(doc(fsdb,'admin/check'));return true}catch(e){return false}}
async function becomeLeader(name){const ok=await checkAdmin();if(!ok){toast('Esa cuenta de Google no es la del líder de alabanza.');await signOut(auth);return false}
  S.admin=true;const n=name||(S.user.displayName||'').split(' ')[0]||'Líder';lsSet('name',n);lsSet('role','lider');lsSet('entered','1');
  await setDoc(doc(fsdb,'members',S.user.uid),{name:n,role:'lider',at:Date.now()}).catch(()=>{});return true}
function welcome(){
  if(document.querySelector('.welcome'))return;
  const d=dialog(`<div class="welcome"><div class="eyebrow">Bienvenido a</div><h3>Jireh Worship</h3><p class="note">Dinos quién eres para mostrarte lo que te toca.</p>
  <label>Tu nombre<input id="wName" maxlength="40" autocomplete="name" value="${esc(lsGet('name',''))}" placeholder="Ej. Ana"></label>
  <label>Cargo en la iglesia<select id="wRole"><option value="musico">Músico</option><option value="sonidista">Sonidista</option><option value="lider">Líder de alabanza</option><option value="ver">Solo quiero ver (congregación)</option></select></label>
  <label id="wCodeL">Clave del equipo<input id="wCode" autocomplete="off" placeholder="Te la da el líder de alabanza"></label>
  <p class="note" id="wHint"></p>
  <div class="row"><button class="pri" data-x="go">Entrar</button>${lsGet('entered','')?'<button data-x="close">Cancelar</button>':''}</div></div>`);
  const r=$('wRole');const pr=lsGet('role','');if(ROLES[pr])r.value=pr;
  const upd=()=>{const v=r.value;$('wCodeL').hidden=!/^(musico|sonidista)$/.test(v);$('wHint').textContent=v==='lider'?'Para proteger la app, el líder confirma con su cuenta de Google.':v==='ver'?'Podrás ver canciones y servicios, y seguir al líder en vivo.':'Podrás agregar canciones y armar servicios.'};
  r.addEventListener('change',upd);upd();
  d.addEventListener('click',async e=>{const x=e.target.closest('[data-x]');if(!x)return;if(x.dataset.x==='close'){d.remove();return}
    const name=$('wName').value.trim().replace(/\s+/g,' ').slice(0,40),role=r.value;
    if(!name){toast('Escribe tu nombre.');$('wName').focus();return}
    x.disabled=true;try{
      if(role==='ver'){if(S.user)await signOut(auth);lsSet('name',name);lsSet('role','ver');lsSet('entered','1');d.remove();setNav();toast('Hola, '+name);return}
      if(role==='lider'){lsSet('name',name);if(!S.user||S.user.isAnonymous){if(S.user)await signOut(auth);const u=await googleIn();if(!u)return}if(await becomeLeader(name)){d.remove();toast('Bienvenido, '+name);render()}return}
      const code=$('wCode').value.trim();if(!code){toast('Escribe la clave del equipo.');$('wCode').focus();return}
      if(S.user&&!S.user.isAnonymous)await signOut(auth);
      if(!S.user)await signInAnonymously(auth);
      await setDoc(doc(fsdb,'members',auth.currentUser.uid),{name,role,code,at:Date.now()});
      S.member={name,role};lsSet('name',name);lsSet('role',role);lsSet('entered','1');d.remove();toast('Bienvenido, '+name);render()
    }catch(er){const c=er&&er.code||'';toast(/permission/.test(c)?'La clave no es correcta. Pídesela al líder de alabanza.':/admin-restricted|operation-not-allowed/.test(c)?'Falta activar el acceso de invitados en Firebase.':authMsg(er))}finally{x.disabled=false}})}
function accountBox(){const d=dialog(`<h3>${esc(myName()||'Equipo')}</h3><p class="note">${esc(ROLES[myRole()]||'')}<br>${isAdmin()?'Administras la app y diriges en vivo.':canEdit()?'Puedes agregar canciones y armar servicios. Cuando el líder dirige, tu pantalla lo sigue.':'Puedes ver y seguir al líder.'}</p><div class="row"><button data-x="out">Cambiar de persona</button><button class="pri" data-x="close">Cerrar</button></div>`);
  d.addEventListener('click',async e=>{const x=e.target.closest('[data-x]');if(!x)return;d.remove();if(x.dataset.x==='out'){if(S.member&&S.user)await deleteDoc(doc(fsdb,'members',S.user.uid)).catch(()=>{});await signOut(auth);S.member=null;S.admin=false;lsSet('entered','');lsSet('role','');setNav();if(S.view==='team')S.view='lib';render();welcome()}})}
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
  getRedirectResult(auth).then(r=>{if(r&&r.user&&lsGet('pending','')==='lider'){lsSet('pending','');becomeLeader(lsGet('name','')).then(()=>refresh())}}).catch(er=>toast(authMsg(er)));
  let unMe=null,unMs=null;
  onAuthStateChanged(auth,u=>{S.user=u||null;S.admin=false;S.member=null;S.members=new Map();
    [unEd,unMe,unMs].forEach(f=>f&&f());unEd=unMe=unMs=null;S.editors=new Set();
    if(u&&!u.isAnonymous){checkAdmin().then(ok=>{if(!ok)return;S.admin=true;refresh();
      unMs=onSnapshot(collection(fsdb,'members'),sn=>{S.members=new Map(sn.docs.map(d=>[d.id,d.data()]));if(S.view==='team')refresh()},()=>{});
      getDoc(doc(fsdb,'config','team')).then(c=>{S.teamCode=c.exists()&&c.data().code||'';if(S.view==='team')refresh()},()=>{})});
      unEd=onSnapshot(collection(fsdb,'editors'),sn=>{S.editors=new Set(sn.docs.map(d=>d.id.toLowerCase()));refresh()},()=>{})}
    if(u)unMe=onSnapshot(doc(fsdb,'members',u.uid),sn=>{S.member=sn.exists()?sn.data():null;if(S.member){lsSet('name',S.member.name);lsSet('role',S.member.role)}refresh()},()=>{});
    if(!S.authReady){S.authReady=true;if(!lsGet('entered','')&&!u)setTimeout(()=>{if(!S.member&&!S.admin)welcome()},400)}
    refresh()});
  const refresh=()=>{setNav();if(S.player)renderPlayer(true);else if(S.view!=='edit'){const f=document.activeElement&&document.activeElement.id;if((S.view==='svc'||S.view==='team')&&document.activeElement.tagName==='INPUT')return;render()}};
  db.collection('songs').onSnapshot(sn=>{S.songs=new Map(sn.docs.map(d=>[d.id,{id:d.id,...d.data()}]));if(!sn.metadata.fromCache){S.songsReady=true;S.dbState='ok';clearTimeout(slow)}refresh()},()=>{S.dbState='none';refresh()});
  db.collection('services').onSnapshot(sn=>{S.services=new Map(sn.docs.map(d=>[d.id,{id:d.id,...d.data()}]));if(!sn.metadata.fromCache)S.svcsReady=true;refresh();if(S.live&&S.live.active&&S.follow&&!S.player&&S.live.leader!==tabId)onLive({...S.live},'db')},()=>{});
  db.doc('live/now').onSnapshot(sn=>{if(sn.exists)onLive(sn.data(),'db')},()=>{});
  onSnapshot(doc(fsdb,'live/scroll'),sn=>{if(!sn.exists()||sn.metadata.hasPendingWrites)return;const d=sn.data();if(!d||typeof d.f!=='number'||d.leader===tabId)return;if(S.follow&&!S.paused&&S.player&&S.live&&S.live.active&&S.live.leader!==tabId&&d.svc===S.player.serviceId&&d.idx===S.player.idx)scrollTo(d.f)},()=>{});
}
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
start();
