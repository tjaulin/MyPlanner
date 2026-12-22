/* MyPlanner : planner personnel (vanilla JS, sans build)
   Données : navigateur (localStorage) et sauvegardes .json, ou compte Claude si la page tourne dans claude.ai. */
{
'use strict';

/* ---------- Outils ---------- */
const $=s=>document.querySelector(s);
const view=$('#view'),main=$('#main');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fromYmd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x};
const wd=d=>(d.getDay()+6)%7; // 0 = lundi
const monday=d=>addDays(d,-wd(d));
const today=()=>ymd(new Date());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clone=o=>JSON.parse(JSON.stringify(o));
const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
const isYmd=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const isHm=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const num=v=>v==null||v===''?null:(Number.isFinite(+v)?+v:null);
const str=(v,n=200)=>typeof v==='string'?v.trim().slice(0,n):'';
const arr=v=>Array.isArray(v)?v:[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,+v||0));
const fmtN=n=>String(n).replace('.',',');
const tog=(o,k)=>{if(o[k])delete o[k];else o[k]=true};
const lsGet=k=>{try{return localStorage.getItem(k)}catch{return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const DAYS=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
const D3=['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
const D1=['L','M','M','J','V','S','D'];
const MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MSHORT=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const fmtDay=k=>{const d=fromYmd(k);return `${d.getDate()} ${MSHORT[d.getMonth()]}`};
const fmtTs=ts=>{const d=new Date(ts||0);return `${d.getDate()} ${MSHORT[d.getMonth()]} · ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const fmtH=h=>{const m=Math.round(h*60);return `${Math.floor(m/60)}:${pad(m%60)}`};
const fmtL=l=>fmtN(Math.round(l*100)/100)+' L';
const daysSince=s=>isYmd(s)?Math.max(0,Math.round((fromYmd(today())-fromYmd(s))/864e5)):0;
const coarse=matchMedia('(pointer: coarse)').matches;
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const H0=6,H1=23;

/* ---------- Icônes ---------- */
const IC={
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  cal:'<rect x="3" y="4.5" width="18" height="17" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
  note:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  chat:'<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  drop:'<path d="M12 2.7c3.3 4 6 7.2 6 10.8a6 6 0 0 1-12 0c0-3.6 2.7-6.8 6-10.8z"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  book:'<path d="M2 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H2z"/><path d="M22 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z"/>',
  pill:'<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7z"/><path d="m8.5 8.5 7 7"/>',
  heart:'<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/>',
  sparkle:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 17v4M17 19h4"/>',
  mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  chevL:'<path d="m15 18-6-6 6-6"/>',
  chevR:'<path d="m9 18 6-6-6-6"/>',
  trend:'<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
  leaf:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6"/>',
  flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.4.3 1.6 1.3 2.6 2.5 2.9z"/>',
  send:'<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  edit:'<path d="M4 20h4L19.3 8.7a2.3 2.3 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  star:'<path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01"/>',
  wallet:'<rect x="2" y="6" width="20" height="14" rx="3"/><path d="M2 10h20M16 15h2"/>',
  briefcase:'<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
  home:'<path d="M3 10.5 12 3l9 7.5V21H3z"/><path d="M9 21v-6h6v6"/>',
  dumbbell:'<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  users:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.1a4 4 0 0 1 0 7.8M22 21a7 7 0 0 0-5-6.7"/>',
  copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  later:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  palette:'<circle cx="13.5" cy="6.5" r="1.5"/><circle cx="17.5" cy="10.5" r="1.5"/><circle cx="8.5" cy="7.5" r="1.5"/><circle cx="6.5" cy="12.5" r="1.5"/><path d="M12 2a10 10 0 0 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A5.6 5.6 0 0 0 22 10c0-4.4-4.5-8-10-8z"/>',
  type:'<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
  layout:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  download:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload:'<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/>'
};
const ic=(n,s=20)=>`<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||''}</svg>`;

/* ---------- Référentiels ---------- */
const AREAS=[
  {k:'corps',n:'Corps',s:'Corps',ic:'dumbbell'},
  {k:'esprit',n:'Esprit',s:'Esprit',ic:'smile'},
  {k:'argent',n:'Argent',s:'Argent',ic:'wallet'},
  {k:'famille',n:'Famille & maison',s:'Famille',ic:'home'},
  {k:'travail',n:'Travail',s:'Travail',ic:'briefcase'},
  {k:'evolution',n:'Évolution',s:'Évolution',ic:'leaf'}];
/* domaines retirés à la demande : leurs anciens objectifs sont reclassés */
const GONE={amour:'famille',amis:'esprit'};
const AREA=Object.fromEntries(AREAS.map(a=>[a.k,a]));
const CATS=[{k:'perso',n:'Perso',c:'#ffffff'},{k:'travail',n:'Travail',c:'#dcc4ff'},{k:'sport',n:'Sport',c:'#ffc6a8'},{k:'sante',n:'Santé',c:'#b4ecff'},{k:'famille',n:'Famille',c:'#ffe9a6'}];
/* Catégories de l'agenda : settings.cats = [{k, n, c}] (si absent : CATS ci-dessus), modifiables dans Ma semaine.
   Un événement a une catégorie (cat) ou aucune (cat ''). Sans catégorie, il peut avoir sa propre couleur (color, '#rrggbb'). */
const NOCOL='#ffffff'; /* événement sans catégorie ni couleur */
const HUES=[[0,'Rouge'],[22,'Orange'],[45,'Jaune'],[75,'Citron'],[130,'Vert'],[165,'Menthe'],[190,'Turquoise'],[212,'Ciel'],[235,'Bleu'],[262,'Lavande'],[290,'Violet'],[325,'Rose']];
const isCol=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
/* teinte (0 à 359) -> couleur pastel, lisible avec le texte foncé des événements */
const hueHex=h=>{const S_=.9,L=.8,a=S_*Math.min(L,1-L),f=n=>{const k=(n+h/30)%12;return L-a*Math.max(-1,Math.min(k-3,9-k,1))};return toHex([f(0),f(8),f(4)].map(v=>v*255))};
const hueOf=c=>{const r=hex(c);if(!r)return 0;const [R,G,B]=r.map(v=>v/255),mx=Math.max(R,G,B),d=mx-Math.min(R,G,B);if(!d)return 0;const h=mx===R?((G-B)/d+6)%6:mx===G?(B-R)/d+2:(R-G)/d+4;return Math.round(h*60)%360};
function catsList(){const v=(S.meta.settings||{}).cats;return Array.isArray(v)?v.filter(c=>c&&typeof c.k==='string'&&typeof c.n==='string'&&isCol(c.c)):CATS}
const catOf=k=>k?catsList().find(c=>c.k===k)||null:null;
const evc=x=>{const c=catOf(x&&x.cat);return c?c.c:x&&isCol(x.color)?x.color:NOCOL};
const catPill=x=>{const c=catOf(x.cat);return c?`<span class="cpill"><i class="cat" style="--c:${c.c}"></i>${esc(c.n)}</span>`:''};
const MILES=[1,3,7,14,30,90,180,365];
const MOODS=[['energy','Énergie'],['focus','Concentration'],['stress','Stress']];
const COACHES=[
  {k:'sommeil',n:'Coach sommeil',ic:'moon',role:'coach sommeil',d:'Heures de sommeil, routine du soir, réveil.',q:['Comment était mon sommeil cette semaine ?','Une routine pour bien dormir ce soir']},
  {k:'alim',n:'Coach eau & alimentation',ic:'drop',role:'coach hydratation et alimentation',d:'Hydratation, repas, compléments.',q:['Est-ce que je bois assez ?','Trois idées de repas riches en protéines']},
  {k:'calme',n:'Coach esprit calme',ic:'smile',role:'coach bien-être mental (énergie, stress, écrans)',d:'Énergie, stress, écrans, concentration.',q:['Comment baisser mon stress cette semaine ?','Un exercice de 5 minutes pour me recentrer']},
  {k:'cap',n:'Coach 2027',ic:'target',role:'coach objectifs 2027',d:'Objectifs, habitudes, roue de vie.',q:['Où en suis-je de mes objectifs ?','Sur quoi me concentrer cette semaine ?']}];
const COACH=Object.fromEntries(COACHES.map(c=>[c.k,c]));
const TEMPLATE={goals:[
  {title:'Pilates ou renfo 3 fois par semaine',area:'corps',daily:false},
  {title:'8 000 pas',area:'corps',daily:true},
  {title:'Des protéines à chaque repas',area:'corps',daily:true},
  {title:'Au lit avant 23 h',area:'corps',daily:true},
  {title:'Pas de téléphone 30 min avant de dormir',area:'esprit',daily:true},
  {title:'Journal 5 minutes',area:'esprit',daily:true},
  {title:'Un jour sans réseaux sociaux par semaine',area:'esprit',daily:false},
  {title:'Épargner 10 % de ce qui rentre',area:'argent',daily:false},
  {title:'Apprendre quelque chose de nouveau',area:'evolution',daily:false}],
  counters:['Sans sucre ajouté','Sans scroller le soir'],supps:['Vitamine D','Magnésium','Oméga-3'],water:8};
/* Cartes du Dashboard (page Aujourd'hui) qu’on peut masquer */
const MODS=[['score','Score du jour et médailles'],['nudge','Rappel de sauvegarde'],['day','Ma journée'],['tasks','Tâches rapides'],['dump','Raconte-moi ta journée'],['mood','Mon esprit aujourd’hui'],['water','Eau'],['sleep','Sommeil'],['read','Lecture'],['supps','Médicaments'],['counters','Jours sans'],['sky','Comment je me sens ce matin'],['steps','Nombre de pas'],['rings','Mes anneaux du jour'],['bday','Anniversaires']];
/* Les cartes d'habitudes (une par domaine + « Cette semaine ») ont chacune leur clé : h-corps, h-esprit… h-semaine */
const hKey=g=>g.daily?'h-'+g.area:'h-semaine';
/* Fréquence d'un objectif : chaque jour (carte de son domaine), par semaine ou par mois (carte « Cette semaine »).
   « daily » reste enregistré pour que les anciennes sauvegardes se lisent toujours ; « freq » distingue semaine et mois. */
const FREQS=[['jour','Chaque jour'],['semaine','Par semaine'],['mois','Par mois']];
const gFreq=g=>g.daily?'jour':g.freq==='mois'?'mois':'semaine';
const freqPatch=f=>f==='jour'?{daily:true,freq:'jour'}:{daily:false,freq:f==='mois'?'mois':'semaine'};
const freqName=g=>FREQS.find(f=>f[0]===gFreq(g))[1];
const OLD_AMOUR='Appeler quelqu’un que j’aime'; /* objectif retiré du modèle */

/* ---------- Thèmes ---------- */
const THEMES=[
  {k:'magenta',n:'Magenta',c:['#b8147a','#ff63b1','#5c0840']},
  {k:'lavande',n:'Lavande',c:['#6d44c9','#a97cff','#24104f']},
  {k:'ocean',n:'Océan',c:['#0e6aa0','#33b6e8','#062544']},
  {k:'corail',n:'Corail',c:['#d8553d','#ff8a6a','#6e1a2a']},
  {k:'foret',n:'Forêt',c:['#22704f','#48b07c','#0b2e22']},
  {k:'nuit',n:'Nuit',c:['#2b2547','#5b4a9a','#0c0a17']},
  {k:'pastel',n:'Pastel',c:['#f5c2d8','#fde7f0','#e49cbd']},
  {k:'sable',n:'Sable',c:['#ead8c0','#f8eee0','#cfae88']},
  /* Univers : chaque thème règle aussi les polices, les formes et le décor (motif de fond, emblème, style des cartes) */
  {k:'pokemon',n:'Pokémon',c:['#e3221b','#ffd700','#2a3f9e'],st:{font:'Nunito',hfont:'Luckiest Guy',num:'pixel',radius:22,glass:20,deco:'poke'}},
  {k:'pikachu',n:'Pikachu',c:['#f9d423','#fff6b0','#e08a00'],st:{font:'Fredoka',hfont:'Luckiest Guy',num:'title',radius:28,glass:34,deco:'zap',text:'dark'}},
  {k:'gryffondor',n:'Gryffondor',c:['#8a0f12','#e3b23c','#2b0406'],st:{font:'Fraunces',hfont:'Cinzel',num:'title',radius:14,glass:16,deco:'magic'}},
  {k:'serpentard',n:'Serpentard',c:['#1b5e3a','#cfd8d3','#04140b'],st:{font:'Fraunces',hfont:'Cinzel',num:'title',radius:14,glass:16,deco:'magic'}},
  {k:'serdaigle',n:'Serdaigle',c:['#1d3a8a','#cfa86b','#060d2a'],st:{font:'Fraunces',hfont:'Cinzel',num:'title',radius:14,glass:16,deco:'magic'}},
  {k:'poufsouffle',n:'Poufsouffle',c:['#4a3b1c','#f2c64d','#120d05'],st:{font:'Fraunces',hfont:'Cinzel',num:'title',radius:14,glass:16,deco:'magic'}},
  {k:'animalcrossing',n:'Animal Crossing',c:['#8fd8b3','#fff8dc','#3f9e74'],st:{font:'Fredoka',hfont:'Fredoka',num:'text',radius:32,glass:58,deco:'leaf',text:'dark'}},
  {k:'marvel',n:'Marvel',c:['#d6141c','#ff6a3d','#1a0507'],st:{font:'DM Sans',hfont:'Bangers',num:'title',radius:8,glass:18,deco:'comic'}},
  {k:'spiderman',n:'Spider-Man',c:['#c8102e','#ff5a6a','#0c2d6b'],st:{font:'DM Sans',hfont:'Bangers',num:'title',radius:8,glass:18,deco:'web'}},
  {k:'sith',n:'Star Wars · Sith',c:['#1c0a10','#ff2a2a','#000000'],st:{font:'DM Sans',hfont:'Orbitron',num:'title',radius:12,glass:10,deco:'stars',text:'light'}},
  {k:'jedi',n:'Star Wars · Jedi',c:['#0c1a33','#3fb8ff','#01040c'],st:{font:'DM Sans',hfont:'Orbitron',num:'title',radius:12,glass:10,deco:'stars',text:'light'}},
  {k:'zelda',n:'Zelda',c:['#1f6b45','#ebc85e','#0a2617'],st:{font:'Nunito',hfont:'Cinzel',num:'title',radius:14,glass:18,deco:'tri'}},
  {k:'minecraft',n:'Minecraft',c:['#5b9a3c','#a3dc6e','#4a3020'],st:{font:'DM Sans',hfont:'Silkscreen',num:'pixel',radius:6,glass:18,deco:'pixel'}},
  {k:'mario',n:'Super Mario',c:['#4b8ef5','#ffffff','#c81e14'],st:{font:'Nunito',hfont:'Luckiest Guy',num:'pixel',radius:20,glass:22,deco:'mario',text:'light'}},
  {k:'dragonball',n:'Dragon Ball',c:['#f27a12','#ffd84a','#1b3c8c'],st:{font:'Nunito',hfont:'Luckiest Guy',num:'title',radius:18,glass:20,deco:'dball',text:'light'}},
  {k:'naruto',n:'Naruto',c:['#f26b1d','#ffc04d','#1d2340'],st:{font:'Nunito',hfont:'Shojumaru',num:'title',radius:16,glass:20,deco:'konoha',text:'light'}},
  {k:'onepiece',n:'One Piece',c:['#c9302c','#ffd166','#0f3d6e'],st:{font:'Nunito',hfont:'Pirata One',num:'title',radius:18,glass:22,deco:'pirate',text:'light'}},
  {k:'mha',n:'My Hero Academia',c:['#1f8a5b','#ffd23f','#0b2a1f'],st:{font:'DM Sans',hfont:'Bangers',num:'title',radius:10,glass:18,deco:'plusultra',text:'light'}},
  {k:'demonslayer',n:'Demon Slayer',c:['#1f6b52','#f08aa8','#0d1512'],st:{font:'Quicksand',hfont:'Shojumaru',num:'title',radius:12,glass:16,deco:'ichimatsu',text:'light'}},
  {k:'ghibli',n:'Ghibli',c:['#6f9e6a','#eef6cf','#2f4f45'],st:{font:'Quicksand',hfont:'Fraunces',num:'text',radius:28,glass:30,deco:'cloud'}},
  {k:'barbie',n:'Barbie',c:['#e0218a','#ff9dd2','#86094f'],st:{font:'Outfit',hfont:'Pacifico',num:'text',radius:30,glass:24,deco:'hearts'}},
  {k:'hellokitty',n:'Hello Kitty',c:['#ffb7cc','#fff4f7','#ec5f8b'],st:{font:'Fredoka',hfont:'Fredoka',num:'text',radius:32,glass:50,deco:'bows',text:'dark'}},
  {k:'stitch',n:'Stitch',c:['#2f6bd8','#9fd3ff','#152a6b'],st:{font:'Nunito',hfont:'Luckiest Guy',num:'title',radius:26,glass:22,deco:'tropic'}},
  {k:'reinedesneiges',n:'La Reine des neiges',c:['#4f9ad8','#eaf7ff','#1c3f7a'],st:{font:'Quicksand',hfont:'Cinzel',num:'text',radius:24,glass:26,deco:'snow',text:'light'}},
  {k:'jurassic',n:'Jurassic Park',c:['#3d6b35','#f2b134','#16230f'],st:{font:'DM Sans',hfont:'Bungee',num:'title',radius:14,glass:20,deco:'jungle',text:'light'}},
  {k:'captain',n:'Captain America',c:['#1f4596','#e2343b','#0a1736'],st:{font:'DM Sans',hfont:'Black Ops One',num:'title',radius:10,glass:18,deco:'stripes',text:'light'}},
  {k:'batman',n:'Batman',c:['#30333f','#ffd23f','#07080b'],st:{font:'DM Sans',hfont:'Bangers',num:'title',radius:10,glass:14,deco:'gotham',text:'light'}},
  {k:'toystory',n:'Toy Story',c:['#3b8fe0','#ffffff','#1c4e9a'],st:{font:'Nunito',hfont:'Luckiest Guy',num:'title',radius:22,glass:22,deco:'toys',text:'light'}},
  {k:'roilion',n:'Le Roi lion',c:['#e07b1a','#ffd27a','#5a2410'],st:{font:'Nunito',hfont:'Cinzel',num:'title',radius:18,glass:20,deco:'savane',text:'light'}},
  {k:'minions',n:'Les Minions',c:['#2f6db5','#ffd93b','#15345c'],st:{font:'Fredoka',hfont:'Luckiest Guy',num:'title',radius:24,glass:22,deco:'banane',text:'light'}},
  {k:'shrek',n:'Shrek',c:['#6f8f2a','#d9e36b','#26300f'],st:{font:'Nunito',hfont:'Chewy',num:'title',radius:20,glass:20,deco:'marais',text:'light'}},
  {k:'sonic',n:'Sonic',c:['#1f5fd6','#ffd23f','#0b1f5e'],st:{font:'DM Sans',hfont:'Bungee',num:'title',radius:16,glass:20,deco:'anneaux',text:'light'}},
  {k:'simpson',n:'Les Simpson',c:['#3d9be0','#ffd90f','#1d4f8c'],st:{font:'Nunito',hfont:'Luckiest Guy',num:'title',radius:22,glass:22,deco:'donut',text:'light'}},
  {k:'bobeponge',n:'Bob l’éponge',c:['#1f9fd8','#ffe14d','#0b4a78'],st:{font:'Fredoka',hfont:'Chewy',num:'title',radius:26,glass:22,deco:'bikini',text:'light'}},
  {k:'schtroumpfs',n:'Les Schtroumpfs',c:['#2e8ad6','#ffffff','#174f96'],st:{font:'Fredoka',hfont:'Chewy',num:'title',radius:26,glass:24,deco:'champi',text:'light'}},
  {k:'mickey',n:'Mickey et ses amis',c:['#d32029','#ffd23f','#131313'],st:{font:'Nunito',hfont:'Luckiest Guy',num:'title',radius:24,glass:20,deco:'mickey',text:'light'}},
  {k:'vaiana',n:'Vaiana',c:['#0f8fa0','#ffb36b','#0a3d5c'],st:{font:'Nunito',hfont:'Pacifico',num:'title',radius:24,glass:22,deco:'tefiti',text:'light'}},
  {k:'assassin',n:'Assassin’s Creed',c:['#8a1c1c','#e8e0cf','#121212'],st:{font:'DM Sans',hfont:'Cinzel',num:'title',radius:10,glass:16,deco:'assassin',text:'light'}},
  {k:'ratatouille',n:'Ratatouille',c:['#2a5470','#ffcf7a','#101d2e'],st:{font:'Nunito',hfont:'Lobster',num:'title',radius:20,glass:20,deco:'bistro',text:'light'}}];
/* Catégories des Univers, dans l'ordre d'affichage (un Univers oublié ici va dans « Autres ») */
const UNI_CATS=[
  {k:'anime',n:'Animés',L:['dragonball','naruto','onepiece','mha','demonslayer','ghibli']},
  {k:'jeux',n:'Jeux vidéo',L:['pokemon','pikachu','mario','sonic','zelda','minecraft','animalcrossing','assassin']},
  {k:'heros',n:'Super-héros',L:['marvel','spiderman','captain','batman']},
  {k:'films',n:'Films et sagas',L:['gryffondor','serpentard','serdaigle','poufsouffle','sith','jedi','jurassic']},
  {k:'disney',n:'Disney et Pixar',L:['mickey','reinedesneiges','vaiana','stitch','roilion','toystory','ratatouille']},
  {k:'dessins',n:'Dessins animés',L:['minions','shrek','simpson','bobeponge','schtroumpfs']},
  {k:'mignon',n:'Mignon',L:['hellokitty','barbie']}];
function uniCats(){
  const all=THEMES.filter(x=>x.st),out=UNI_CATS.map(c=>({k:c.k,n:c.n,L:c.L.map(k=>all.find(x=>x.k===k)).filter(Boolean)})),seen=new Set(out.flatMap(c=>c.L.map(x=>x.k)));
  const rest=all.filter(x=>!seen.has(x.k));if(rest.length)out.push({k:'autres',n:'Autres',L:rest});
  return out.filter(c=>c.L.length);
}
/* t : police réservée aux titres ; one : une seule graisse ; ls : espacement des lettres des titres */
const FONTS=[
  {k:'Outfit',n:'Outfit (ronde)',css:'Outfit:wght@400;500;600;700'},
  {k:'Nunito',n:'Nunito (douce)',css:'Nunito:wght@400;500;600;700'},
  {k:'DM Sans',n:'DM Sans (sobre)',css:'DM+Sans:wght@400;500;600;700'},
  {k:'Quicksand',n:'Quicksand (légère)',css:'Quicksand:wght@400;500;600;700'},
  {k:'Fraunces',n:'Fraunces (élégante)',css:'Fraunces:wght@400;500;600;700'},
  {k:'Fredoka',n:'Fredoka (bulle)',css:'Fredoka:wght@400;500;600;700'},
  {k:'system',n:'Police de l’appareil',css:null},
  {k:'Luckiest Guy',n:'Luckiest Guy (dessin animé)',css:'Luckiest+Guy',t:1,one:1,ls:'.03em',lg:17},
  {k:'Bangers',n:'Bangers (BD)',css:'Bangers',t:1,one:1,ls:'.05em'},
  {k:'Cinzel',n:'Cinzel (gravée)',css:'Cinzel:wght@500;600;700',t:1,ls:'.02em',lg:16,hk:.92},
  {k:'Orbitron',n:'Orbitron (spatiale)',css:'Orbitron:wght@500;600;700',t:1,ls:'.05em',lg:14,hk:.86},
  {k:'Silkscreen',n:'Silkscreen (pixel)',css:'Silkscreen:wght@400;700',t:1,lg:13,hk:.7},
  {k:'Pacifico',n:'Pacifico (manuscrite)',css:'Pacifico',t:1,one:1},
  {k:'Shojumaru',n:'Shojumaru (manga)',css:'Shojumaru',t:1,one:1,ls:'.02em',lg:15,hk:.88},
  {k:'Pirata One',n:'Pirata One (pirate)',css:'Pirata+One',t:1,one:1,ls:'.02em'},
  {k:'Bungee',n:'Bungee (blocs)',css:'Bungee',t:1,one:1,ls:'.02em',lg:14,hk:.84},
  {k:'Black Ops One',n:'Black Ops One (pochoir)',css:'Black+Ops+One',t:1,one:1,ls:'.03em',lg:15,hk:.9},
  {k:'Chewy',n:'Chewy (rigolote)',css:'Chewy',t:1,one:1,ls:'.02em'},
  {k:'Lobster',n:'Lobster (bistrot)',css:'Lobster',t:1,one:1,ls:'.01em'}];
const NUMS=[{k:'doto',n:'Points lumineux'},{k:'text',n:'Comme le texte'},{k:'title',n:'Comme les titres'},{k:'mono',n:'Machine à écrire'},{k:'pixel',n:'Pixels'}];

/* Décors : motif répété en fond (p, tuile de s px, opacité o), emblème en bas à droite (w), style des cartes (skin) et des grands titres (hx).
   Dessins originaux en SVG, posés en masque : ils prennent la couleur du texte (ou c2), donc s'accordent à toutes les couleurs. */
const f1=v=>+v.toFixed(1);
const star5=(x,y,r)=>[...Array(10)].map((_,i)=>{const a=Math.PI/5*i-Math.PI/2,q=i%2?r*.42:r;return (i?'L':'M')+f1(x+q*Math.cos(a))+' '+f1(y+q*Math.sin(a))}).join('')+'Z';
const spark4=(x,y,r)=>{const q=r*.16;return `M${x} ${y-r}Q${f1(x+q)} ${f1(y-q)} ${x+r} ${y}Q${f1(x+q)} ${f1(y+q)} ${x} ${y+r}Q${f1(x-q)} ${f1(y+q)} ${x-r} ${y}Q${f1(x-q)} ${f1(y-q)} ${x} ${y-r}Z`};
const heart=(x,y,s)=>`M${x} ${f1(y+s*.9)}C${f1(x-s*1.5)} ${f1(y-s*.1)} ${f1(x-s*.8)} ${f1(y-s*1.2)} ${x} ${f1(y-s*.4)}C${f1(x+s*.8)} ${f1(y-s*1.2)} ${f1(x+s*1.5)} ${f1(y-s*.1)} ${x} ${f1(y+s*.9)}Z`;
const bolt=(x,y,k)=>'M'+[[34,2],[10,34],[27,34],[20,58],[50,22],[33,22],[40,2]].map(([a,b])=>f1(x+a*k)+' '+f1(y+b*k)).join('L')+'Z';
const bow=(x,y,s)=>`M${x} ${y}C${f1(x-s*.35)} ${f1(y-s*.95)} ${f1(x-s*1.35)} ${f1(y-s*.85)} ${f1(x-s*1.2)} ${y}C${f1(x-s*1.35)} ${f1(y+s*.85)} ${f1(x-s*.35)} ${f1(y+s*.95)} ${x} ${y}ZM${x} ${y}C${f1(x+s*.35)} ${f1(y-s*.95)} ${f1(x+s*1.35)} ${f1(y-s*.85)} ${f1(x+s*1.2)} ${y}C${f1(x+s*1.35)} ${f1(y+s*.85)} ${f1(x+s*.35)} ${f1(y+s*.95)} ${x} ${y}Z`;
const tri3=(x,y,a)=>{const h=f1(a*.866);return `M${x} ${y}l${a/2} ${h}h${-a}zM${f1(x-a/2)} ${f1(y+a*.866)}l${a/2} ${h}h${-a}zM${f1(x+a/2)} ${f1(y+a*.866)}l${a/2} ${h}h${-a}z`};
const flake=(x,y,r)=>[...Array(6)].map((_,i)=>{const a=Math.PI/3*i,c=Math.cos(a),s=Math.sin(a),P=(d,o)=>f1(x+d*c-o*s)+' '+f1(y+d*s+o*c);return `M${x} ${y}L${P(r,0)}M${P(r*.55,0)}L${P(r*.8,r*.22)}M${P(r*.55,0)}L${P(r*.8,-r*.22)}M${P(r*.3,0)}L${P(r*.45,r*.14)}M${P(r*.3,0)}L${P(r*.45,-r*.14)}`}).join('');
const cloud=(x,y,s)=>`<circle cx="${f1(x-s*.8)}" cy="${y}" r="${f1(s*.55)}"/><circle cx="${x}" cy="${f1(y-s*.35)}" r="${f1(s*.75)}"/><circle cx="${f1(x+s*.85)}" cy="${f1(y+s*.05)}" r="${f1(s*.5)}"/><rect x="${f1(x-s*1.35)}" y="${y}" width="${f1(s*2.7)}" height="${f1(s*.55)}" rx="${f1(s*.27)}"/>`;
const coin=(x,y,k)=>`<path fill-rule="evenodd" d="M${f1(x-6*k)} ${y}a${f1(6*k)} ${f1(9*k)} 0 1 0 ${f1(12*k)} 0a${f1(6*k)} ${f1(9*k)} 0 1 0 ${f1(-12*k)} 0zM${f1(x-1.6*k)} ${f1(y-5*k)}h${f1(3.2*k)}v${f1(10*k)}h${f1(-3.2*k)}z"/>`;
const flower=(x,y,s,w)=>`<g fill="none" stroke="#000" stroke-width="${w}">${[...Array(5)].map((_,i)=>`<ellipse cx="${x}" cy="${f1(y-s*.55)}" rx="${f1(s*.36)}" ry="${f1(s*.55)}" transform="rotate(${i*72} ${x} ${y})"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="${f1(s*.18)}"/>`;
const leafP=(x,y,s,rot)=>`<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0-10C6-7 7 3 0 10C-7 3-6-7 0-10Z"/>`;
const rnd=seed=>()=>(seed=(seed*16807)%2147483647)/2147483647;
function starfield(){const r=rnd(7);let o='';for(let i=0;i<26;i++)o+=`<circle cx="${f1(r()*220)}" cy="${f1(r()*220)}" r="${f1(.5+r()*1.3)}"/>`;return o+`<path d="${spark4(60,150,5)}${spark4(180,40,4)}"/>`}
function pixels(){const r=rnd(11);let o='';for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=r();if(v>.45)o+=`<rect x="${x}" y="${y}" width="1" height="1" fill-opacity="${f1(.25+(v-.45)*1.3)}"/>`}return o}
function web(){
  const n=7,A=i=>Math.PI+Math.PI/2*i/(n-1),P=(r,a)=>f1(200+r*Math.cos(a))+' '+f1(200+r*Math.sin(a));let d='';
  for(let i=0;i<n;i++)d+=`M200 200L${P(290,A(i))}`;
  for(const r of [38,72,108,146,186,228])for(let i=0;i<n-1;i++)d+=`M${P(r,A(i))}Q${P(r*.84,(A(i)+A(i+1))/2)} ${P(r,A(i+1))}`;
  return `<path d="${d}" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"/>`;
}
/* animés : spirale (r = a·θ), shuriken à 4 branches, ancre */
const spiral=(x,y,r,turns)=>{const N=Math.round(turns*28);let d='';for(let i=0;i<=N;i++){const a=i/N*turns*2*Math.PI,q=r*i/N;d+=(i?'L':'M')+f1(x+q*Math.cos(a))+' '+f1(y+q*Math.sin(a))}return d};
const shuri=(x,y,r,rot)=>'M'+[...Array(8)].map((_,i)=>{const a=Math.PI/4*i+rot,q=i%2?r*.3:r;return f1(x+q*Math.cos(a))+' '+f1(y+q*Math.sin(a))}).join('L')+'Z';
const anchor=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"><circle cy="-11" r="3"/><path d="M0-8V11M-6-3H6M-10 4q2 9 10 9q8 0 10-9"/></g>`;
/* franchises : empreinte de dinosaure, fougère, chauve-souris, étoile de shérif, acacia, banane, massette, donut, fleur du ciel de Bikini Bottom, maison champignon, tête de souris */
const FOOT='M0 11C-6 11-8 5-6.5 1L-15-14L-4-4.5L0-20L4-4.5L15-14L6.5 1C8 5 6 11 0 11Z';
const foot=(x,y,s,rot)=>`<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="${FOOT}"/>`;
const fern=(x,y,s,rot)=>`<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" d="M0 20V-20${[...Array(5)].map((_,i)=>{const q=14-i*8,l=8-i*1.3;return `M0 ${q}l${f1(-l)} ${f1(-l*.8)}M0 ${q}l${f1(l)} ${f1(-l*.8)}`}).join('')}"/>`;
const BAT='M0-2L1.5-6L2.6-2.4Q6-3.5 9-6Q14-8 20-5Q16-3 15 1Q12-1 9 1Q7-1 4 2Q2 2 0 6Q-2 2-4 2Q-7-1-9 1Q-12-1-15 1Q-16-3-20-5Q-14-8-9-6Q-6-3.5-2.6-2.4L-1.5-6Z';
const bat=(x,y,s,rot)=>`<path transform="translate(${x} ${y}) rotate(${rot||0}) scale(${s})" d="${BAT}"/>`;
const sheriff=(x,y,r)=>{let d='M';for(let i=0;i<12;i++){const a=Math.PI/6*i-Math.PI/2,q=i%2?r*.55:r;d+=(i?'L':'')+f1(x+q*Math.cos(a))+' '+f1(y+q*Math.sin(a))}return `<path d="${d}Z"/>`+[...Array(6)].map((_,i)=>{const a=Math.PI/3*i-Math.PI/2;return `<circle cx="${f1(x+r*1.06*Math.cos(a))}" cy="${f1(y+r*1.06*Math.sin(a))}" r="${f1(r*.15)}"/>`}).join('')};
const acacia=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-.5 0V-9L-6-15M.5-9L6-14M0-5L4-8" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="-3" cy="-16.5" rx="9" ry="2.6"/><ellipse cx="5" cy="-15.5" rx="6" ry="2.2"/></g>`;
const birds=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" d="M0 0q3-3 6 0q3-3 6 0M10 8q2.4-2.4 4.8 0q2.4-2.4 4.8 0"/>`;
const banana=(x,y,s,rot)=>`<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0-12C11-6 11 6 0 12C5 5 5-5 0-12ZM-1-12l1-3 1.6.6-.8 2.6Z"/>`;
const goggle=(x,y,r)=>`<path d="M${f1(x-r*2.2)} ${y}H${f1(x+r*2.2)}" stroke="#000" stroke-width="${f1(r*.45)}"/><circle cx="${x}" cy="${y}" r="${r}" fill-opacity=".35" stroke="#000" stroke-width="${f1(r*.3)}"/><circle cx="${x}" cy="${y}" r="${f1(r*.32)}"/>`;
const reeds=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-24M-7 0V-18M7 0V-20M0 0Q-9-8-11-17M0 0Q9-6 12-14" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round"/><rect x="-2.4" y="-33" width="4.8" height="11" rx="2.4"/><rect x="-9.2" y="-26" width="4.4" height="9" rx="2.2"/><rect x="4.8" y="-29" width="4.4" height="10" rx="2.2"/></g>`;
const donut=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path fill-rule="evenodd" fill-opacity=".4" d="M-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0zM-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z"/><path fill-rule="evenodd" fill-opacity=".5" d="M-11.5-1q2-9 11.5-10q10 0 11.5 9q-1 3-3 4q1 4-2 6q-3-1-5 1.5q-3 2-6 0q-3 1-5-1q-3 0-3-4q-2-2 .5-5.5zM-6.5 0a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0z"/><path d="M-8-5l2.6-1.2M4-8l2.4 1.4M7 3l1 2.4M-4 7l2.6.4M-9 3l.4 2.6M1-9.5h2.6" stroke="#000" stroke-width="1.5" stroke-linecap="round"/></g>`;
const skyfl=(x,y,r)=>{const v=i=>{const a=Math.PI/3*(i+.5);return f1(x+r*Math.cos(a))+' '+f1(y+r*Math.sin(a))};let d='M'+v(0);for(let i=1;i<=6;i++)d+=`A${f1(r*.62)} ${f1(r*.62)} 0 1 1 ${v(i)}`;const h=f1(r*.4);return d+`ZM${f1(x-r*.4)} ${y}a${h} ${h} 0 1 0 ${f1(r*.8)} 0a${h} ${h} 0 1 0 ${f1(-r*.8)} 0Z`};
const shroom=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16 0C-16-14-8-20 0-20S16-14 16 0Z"/><path d="M-9 0h18l-2 18h-14z" fill-opacity=".55"/><rect x="-3" y="8" width="6" height="10" rx="3"/></g>`;
const mouse=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle r="10"/><circle cx="-10.5" cy="-10" r="6.5"/><circle cx="10.5" cy="-10" r="6.5"/></g>`;
/* Assassin’s Creed : insigne (dessin simplifié) et plume */
const INSIG='M0-32C-12-22-22-2-27 30L-12 18C-9 2-5-10 0-16C5-10 9 2 12 18L27 30C22-2 12-22 0-32ZM0 0L-7 17L0 32L7 17Z';
const insig=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="${INSIG}"/>`;
const feather=(x,y,s,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0-16C7-9 6 5 0 12C-6 5-7-9 0-16Z" fill-opacity=".6"/><path d="M0-14V20" stroke="#000" stroke-width="1.4" stroke-linecap="round"/></g>`;
/* Ratatouille : toque, part de fromage, fouet, tour Eiffel */
const toque=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-7" cy="-8" r="7"/><circle cx="7" cy="-8" r="7"/><circle cy="-12" r="8"/><rect x="-9" y="0" width="18" height="10" rx="1.5"/></g>`;
const cheese=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" fill-rule="evenodd" d="M-14 8H14V-8ZM5.5 2a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0ZM9.5-3a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM.4 5a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0Z"/>`;
const whisk=(x,y,s,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="none" stroke="#000" stroke-linecap="round"><path d="M0 4V19" stroke-width="3.2"/><path d="M0 4C-7-4-6-16 0-18C6-16 7-4 0 4M0 4C-3-4-3-15 0-18C3-15 3-4 0 4" stroke-width="1.4"/></g>`;
const eiffel=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-.8-22H.8L1.8-9H3.2V-7.5H2.2L4 3H6.5V4.6H4.6L10 18H6.2Q0 8-6.2 18H-10L-4.6 4.6H-6.5V3H-4L-2.2-7.5H-3.2V-9H-1.8Z"/>`;
function burst(x,y,r1,r2,n){return 'M'+[...Array(n*2)].map((_,i)=>{const a=Math.PI/n*i,q=i%2?r2:r1*(i%4?1:.86);return f1(x+q*Math.cos(a))+' '+f1(y+q*Math.sin(a))}).join('L')+'Z'}
const DECOS={
  poke:{n:'Poké Balls',s:140,o:.11,hx:'outline',
    p:()=>`<g fill="none" stroke="#000" stroke-width="3"><g transform="translate(36 36) rotate(-20)"><circle r="17"/><path d="M-17 0h11M6 0h11"/><circle r="5.5"/></g><g transform="translate(104 100) rotate(25)"><circle r="11"/><path d="M-11 0h7M4 0h7"/><circle r="3.6"/></g></g><g transform="translate(36 36) rotate(-20)"><path d="M-17 0a17 17 0 0 1 34 0h-11a6 6 0 0 0-12 0z" fill-opacity=".5"/></g><circle cx="98" cy="30" r="2.5"/><circle cx="28" cy="108" r="2"/>`,
    w:()=>`<path d="M14 100a86 86 0 0 1 172 0h-48a38 38 0 0 0-76 0z" fill-opacity=".35"/><circle cx="100" cy="100" r="86" fill="none" stroke="#000" stroke-width="10"/><path d="M14 100h52M134 100h52" stroke="#000" stroke-width="10"/><circle cx="100" cy="100" r="25" fill="none" stroke="#000" stroke-width="9"/><circle cx="100" cy="100" r="10" fill-opacity=".5"/>`},
  zap:{n:'Éclairs',s:120,o:.12,
    p:()=>`<path d="${bolt(8,6,.55)}"/><path transform="rotate(18 90 80)" d="${bolt(76,60,.42)}"/><circle cx="96" cy="22" r="3"/><circle cx="24" cy="96" r="2.4"/>`,
    w:()=>`<path d="${bolt(22,6,3.2)}" fill-opacity=".4" stroke="#000" stroke-width="7" stroke-linejoin="round"/>`},
  magic:{n:'Magie',s:160,o:.16,c:'c2',skin:'gold',hx:'gold',
    p:()=>`<path d="${spark4(30,30,10)}${spark4(136,106,5)}${star5(112,48,6)}"/><path d="M70 107A13 13 0 1 0 70 125A10 10 0 1 1 70 107Z"/><circle cx="140" cy="140" r="1.6"/><circle cx="92" cy="152" r="1.3"/><circle cx="14" cy="88" r="1.5"/><circle cx="64" cy="64" r="1.2"/>`,
    w:()=>`<path d="M24 170V112h14v58zM20 112l11-26 11 26zM50 170V82h20v88zM46 82l14-34 14 34zM88 170V52h24v118zM84 52l16-40 16 40zM130 170V70h20v100zM126 70l14-36 14 36zM162 170V108h14v62zM158 108l11-26 11 26zM24 170v-42h152v42z"/><path d="M38 128h12v-6h6v6h12v-6h6v6h14M112 128h18M150 128h12" stroke="#000" stroke-width="3" fill="none"/><path d="M10 176q90-18 180 0v14H10z"/><path d="M54 30A13 13 0 1 0 54 48A10 10 0 1 1 54 30Z" fill-opacity=".8"/><path d="${spark4(150,24,8)}${spark4(178,52,5)}${spark4(18,60,5)}"/>`},
  leaf:{n:'Feuilles',s:130,o:.12,skin:'stitch',
    p:()=>`<g transform="translate(34 40)"><path d="M0 14V-2" stroke="#000" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M0-2C-3-12-13-13-16-6C-12 0-4 0 0-2Z"/><path d="M0-2C4-14 16-15 19-7C15 0 5 1 0-2Z"/></g>${leafP(100,98,1.1,35)}<circle cx="100" cy="30" r="2.4"/><circle cx="30" cy="104" r="2"/>`,
    w:()=>`<defs><mask id="m"><rect x="-120" y="-120" width="240" height="240" fill="#fff"/><path d="M0 70V-60M0 34L-26 8M0 34L26 8M0 0L-24-24M0 0L24-24M0-32L-15-48M0-32L15-48" stroke="#000" stroke-width="5" stroke-linecap="round"/></mask></defs><g transform="translate(104 98) rotate(-32)"><path d="M0-82C48-56 58 26 0 82C-58 26-48-56 0-82Z" mask="url(#m)"/><path d="M0 80V102" stroke="#000" stroke-width="7" stroke-linecap="round"/></g>`},
  comic:{n:'Trame BD',s:22,o:.12,skin:'comic',hx:'comic',
    p:()=>`<circle cx="5.5" cy="5.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>`,
    w:()=>`<path d="${burst(100,100,96,58,14)}" fill-opacity=".35" stroke="#000" stroke-width="5" stroke-linejoin="round"/><path d="${burst(100,100,66,44,12)}" fill-opacity=".35"/><text x="100" y="117" transform="rotate(-10 100 100)" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-weight="900" font-size="46">POW!</text>`},
  web:{n:'Toile',s:22,o:.1,skin:'comic',hx:'comic',wp:'c',wo:.2,
    p:()=>`<circle cx="5.5" cy="5.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>`,
    w:web},
  stars:{n:'Étoiles',s:220,o:.55,skin:'saber',hx:'saber',
    p:starfield,
    w:()=>`<circle cx="100" cy="100" r="86" fill-opacity=".22"/><circle cx="100" cy="100" r="86" fill="none" stroke="#000" stroke-width="5"/><path d="M15 108Q100 122 185 108" fill="none" stroke="#000" stroke-width="6"/><circle cx="66" cy="62" r="20" fill-opacity=".5" stroke="#000" stroke-width="4"/><circle cx="66" cy="62" r="5"/>`},
  tri:{n:'Triangles sacrés',s:120,o:.14,c:'c2',skin:'gold',hx:'gold',
    p:()=>`<path d="${tri3(32,18,14)}"/><path d="M92 70l6 7v14l-6 7-6-7V77z"/><circle cx="96" cy="26" r="2"/><circle cx="24" cy="96" r="1.6"/>`,
    w:()=>`<path d="${tri3(100,14,86)}" fill-opacity=".4" stroke="#000" stroke-width="5" stroke-linejoin="round"/>`},
  pixel:{n:'Pixels',s:64,o:.14,skin:'pixel',hx:'pixel',vb:'0 0 8 8',
    p:pixels,
    w:()=>['.XX...XX.','XXXX.XXXX','XXXXXXXXX','XXXXXXXXX','.XXXXXXX.','..XXXXX..','...XXX...','....X....'].map((row,y)=>[...row].map((c,x)=>c==='X'?`<rect x="${x*20+10}" y="${y*20+20}" width="20.5" height="20.5"/>`:'').join('')).join('')},
  mario:{n:'Nuages et pièces',s:200,o:.14,hx:'outline',
    p:()=>`${cloud(56,46,18)}${cloud(150,150,11)}${coin(150,52,1.2)}${coin(44,140,1)}`,
    w:()=>`<rect x="22" y="22" width="156" height="156" rx="18" fill-opacity=".35"/><rect x="22" y="22" width="156" height="156" rx="18" fill="none" stroke="#000" stroke-width="8"/><circle cx="42" cy="42" r="7"/><circle cx="158" cy="42" r="7"/><circle cx="42" cy="158" r="7"/><circle cx="158" cy="158" r="7"/><text x="100" y="142" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="118">?</text>`},
  dball:{n:'Boules à étoiles',s:150,o:.14,hx:'outline',
    p:()=>`<circle cx="40" cy="40" r="14" fill-opacity=".5"/><path d="${star5(40,40,7)}"/><circle cx="112" cy="106" r="9" fill-opacity=".5"/><path d="${star5(108,104,3.6)}${star5(116,109,3.6)}${spark4(118,30,5)}${spark4(30,122,4)}"/>`,
    w:()=>`<circle cx="100" cy="100" r="86" fill-opacity=".35"/><circle cx="100" cy="100" r="86" fill="none" stroke="#000" stroke-width="6"/><path d="${star5(100,66,19)}${star5(66,100,19)}${star5(134,100,19)}${star5(100,134,19)}"/>`},
  cloud:{n:'Nuages',s:220,o:.13,skin:'stitch',
    p:()=>`${cloud(62,60,22)}${cloud(168,150,13)}<circle cx="150" cy="40" r="2.2"/><circle cx="40" cy="160" r="2.6"/><circle cx="100" cy="200" r="1.8"/>`,
    w:()=>`<defs><mask id="m"><rect x="-120" y="-120" width="240" height="240" fill="#fff"/><path d="M0 70V-60M0 34L-26 8M0 34L26 8M0 0L-24-24M0 0L24-24M0-32L-15-48M0-32L15-48" stroke="#000" stroke-width="5" stroke-linecap="round"/></mask></defs><g transform="translate(104 98) rotate(-32)"><path d="M0-82C48-56 58 26 0 82C-58 26-48-56 0-82Z" mask="url(#m)"/><path d="M0 80V102" stroke="#000" stroke-width="7" stroke-linecap="round"/></g>`},
  hearts:{n:'Cœurs',s:120,o:.13,hx:'glam',
    p:()=>`<path d="${heart(30,34,10)}${heart(92,92,7)}${spark4(96,28,6)}${spark4(28,96,4)}"/>`,
    w:()=>`<path d="${heart(100,104,62)}" fill-opacity=".3" stroke="#000" stroke-width="7" stroke-linejoin="round"/><path d="${spark4(160,40,14)}${spark4(36,44,8)}"/>`},
  bows:{n:'Nœuds',s:130,o:.13,skin:'stitch',
    p:()=>`<path d="${bow(36,36,14)}${bow(100,100,9)}${heart(66,70,4)}"/><circle cx="36" cy="36" r="4"/><circle cx="100" cy="30" r="2.6"/><circle cx="30" cy="100" r="2.6"/>`,
    w:()=>`<path d="${bow(100,100,74)}" fill-opacity=".35" stroke="#000" stroke-width="7" stroke-linejoin="round"/><circle cx="100" cy="100" r="20"/>`},
  tropic:{n:'Fleurs des îles',s:160,o:.13,
    p:()=>`${flower(42,42,17,2.4)}${flower(122,116,11,2)}<path d="M18 128q10-8 20 0t20 0M100 34q8-6 16 0t16 0" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"/>`,
    w:()=>`${flower(100,100,78,7)}<path d="M100 100l38-46" stroke="#000" stroke-width="5" stroke-linecap="round"/><circle cx="140" cy="51" r="7"/><circle cx="128" cy="44" r="5"/><circle cx="147" cy="62" r="5"/>`},
  konoha:{n:'Spirales et shurikens',s:150,o:.12,hx:'outline',
    p:()=>`<path d="${spiral(40,42,17,2.6)}" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/><path fill-rule="evenodd" d="${shuri(112,106,13,.3)}M115 106a3 3 0 1 0-6 0a3 3 0 1 0 6 0z"/>${leafP(118,30,1,30)}${leafP(30,118,.8,-40)}`,
    w:()=>`<path d="M162 104C168 62 150 30 126 12C130 32 122 44 100 47" fill-opacity=".45" stroke="#000" stroke-width="7" stroke-linejoin="round"/><path d="${spiral(100,104,62,3)}" fill="none" stroke="#000" stroke-width="11" stroke-linecap="round"/>`},
  pirate:{n:'Vagues et ancres',s:170,o:.13,hx:'outline',
    p:()=>`<path d="M14 54q10-8 20 0t20 0t20 0M96 140q10-8 20 0t20 0t20 0" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"/>${anchor(126,48,1.1)}${anchor(40,124,.8)}<path d="${spark4(150,100,6)}${spark4(80,90,3.5)}"/>`,
    w:()=>`<path d="M46 126C46 68 66 46 100 46S154 68 154 126" fill-opacity=".35" stroke="#000" stroke-width="6"/><ellipse cx="100" cy="128" rx="92" ry="24" fill-opacity=".35" stroke="#000" stroke-width="6"/><path d="M48 110Q100 126 152 110" fill="none" stroke="#000" stroke-width="13"/>`},
  plusultra:{n:'Trame héros',s:22,o:.1,skin:'comic',hx:'comic',
    p:()=>`<circle cx="5.5" cy="5.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>`,
    w:()=>`<path d="${burst(100,100,96,60,16)}" fill-opacity=".35" stroke="#000" stroke-width="5" stroke-linejoin="round"/><g transform="rotate(-8 100 100)" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-weight="900" font-size="34"><text x="100" y="96">PLUS</text><text x="100" y="132">ULTRA!</text></g>`},
  ichimatsu:{n:'Damier',s:56,o:.05,skin:'gold',hx:'gold',
    p:()=>`<rect width="24" height="24"/><rect x="24" y="24" width="24" height="24"/>`,
    w:()=>`<circle cx="100" cy="100" r="44" fill-opacity=".35" stroke="#000" stroke-width="6"/>${[...Array(12)].map((_,i)=>{const a=Math.PI/6*i,c=Math.cos(a),s=Math.sin(a);return `<path d="M${f1(100+58*c)} ${f1(100+58*s)}L${f1(100+92*c)} ${f1(100+92*s)}" stroke="#000" stroke-width="9" stroke-linecap="round"/>`}).join('')}`},
  jungle:{n:'Fougères et empreintes',s:170,o:.13,hx:'outline',
    p:()=>`${fern(42,58,1.5,-18)}${fern(132,130,1.05,24)}${foot(126,44,.9,24)}${foot(144,64,.9,24)}${foot(40,132,.75,-34)}`,
    w:()=>`<path transform="translate(100 108) scale(5.4)" d="${FOOT}" fill-opacity=".4" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/>`},
  stripes:{n:'Étoiles et bandes',s:130,o:.12,hx:'outline',
    p:()=>`<path d="${star5(32,30,11)}${star5(98,96,7)}"/><path d="M58 22h48M66 34h40M12 88h48M18 100h40" stroke="#000" stroke-width="5" stroke-linecap="round"/>`,
    w:()=>`<circle cx="100" cy="100" r="90" fill-opacity=".3" stroke="#000" stroke-width="6"/><circle cx="100" cy="100" r="66" fill="none" stroke="#000" stroke-width="14"/><circle cx="100" cy="100" r="42" fill-opacity=".45"/><path d="${star5(100,103,36)}"/>`},
  gotham:{n:'Chauves-souris',s:160,o:.13,hx:'outline',
    p:()=>`${bat(44,40,1.3,-8)}${bat(120,112,.85,10)}<circle cx="128" cy="34" r="2"/><circle cx="36" cy="120" r="1.6"/><circle cx="90" cy="72" r="1.3"/><path d="M146 52A12 12 0 1 1 134 36A9 9 0 1 0 146 52Z"/>`,
    w:()=>`<ellipse cx="100" cy="100" rx="94" ry="64" fill-opacity=".35" stroke="#000" stroke-width="7"/><path transform="translate(100 102) scale(4)" d="${BAT}"/>`},
  toys:{n:'Nuages et étoiles de shérif',s:200,o:.13,hx:'outline',
    p:()=>`${cloud(58,52,20)}${cloud(156,150,12)}${sheriff(152,48,11)}${sheriff(48,150,7)}`,
    w:()=>`<g fill-opacity=".38" stroke="#000" stroke-width="6" stroke-linejoin="round">${sheriff(100,104,80)}</g><circle cx="100" cy="104" r="30" fill="none" stroke="#000" stroke-width="6"/>`},
  savane:{n:'Savane',s:180,o:.14,skin:'gold',hx:'outline',
    p:()=>`${acacia(52,78,2.2)}${acacia(146,160,1.4)}${birds(118,36,1.2)}${birds(26,130,.9)}<circle cx="150" cy="96" r="2"/>`,
    w:()=>`<circle cx="100" cy="96" r="70" fill-opacity=".3" stroke="#000" stroke-width="6"/><path d="M8 186L44 150L96 140L128 112L170 104L194 112V194H8Z" fill-opacity=".55"/><path d="M128 112L170 104" stroke="#000" stroke-width="6" stroke-linecap="round"/>`},
  banane:{n:'Lunettes et bananes',s:150,o:.13,hx:'outline',
    p:()=>`${goggle(40,40,11)}${goggle(110,112,7)}${banana(118,36,1.1,30)}${banana(34,114,.85,-20)}`,
    w:()=>`<path d="M0 100H200" stroke="#000" stroke-width="26"/><circle cx="100" cy="100" r="72" fill-opacity=".35"/><circle cx="100" cy="100" r="72" fill="none" stroke="#000" stroke-width="20"/><circle cx="100" cy="100" r="40" fill="none" stroke="#000" stroke-width="6"/><circle cx="100" cy="100" r="16"/>`},
  marais:{n:'Marais',s:160,o:.13,hx:'outline',
    p:()=>`${reeds(44,86,1.6)}${reeds(128,150,1)}<circle cx="120" cy="48" r="6" fill="none" stroke="#000" stroke-width="2.2"/><circle cx="132" cy="34" r="3.6" fill="none" stroke="#000" stroke-width="2"/><circle cx="110" cy="30" r="2.2"/>`,
    w:()=>`<path d="M100 24C104 44 150 64 160 112C170 160 132 186 100 186S30 160 40 112C50 64 96 44 100 24Z" fill-opacity=".35" stroke="#000" stroke-width="7" stroke-linejoin="round"/><path d="M100 44C112 74 136 94 133 132C131 160 116 178 100 184M100 44C88 74 64 94 67 132C69 160 84 178 100 184M100 44V184" fill="none" stroke="#000" stroke-width="4"/><path d="M100 24L92 6M100 24L108 8M88 186l-7 9M100 187v11M112 186l7 9" stroke="#000" stroke-width="5" stroke-linecap="round"/>`},
  anneaux:{n:'Anneaux',s:140,o:.13,hx:'outline',
    p:()=>`<ellipse cx="36" cy="38" rx="11" ry="13" fill="none" stroke="#000" stroke-width="4.5"/><ellipse cx="104" cy="102" rx="7" ry="8.5" fill="none" stroke="#000" stroke-width="3.4"/><path d="M66 36h30M74 48h22M14 98h28M20 110h20" stroke="#000" stroke-width="3" stroke-linecap="round"/>`,
    w:()=>`<ellipse cx="100" cy="100" rx="70" ry="82" fill="none" stroke="#000" stroke-width="24"/><ellipse cx="100" cy="100" rx="48" ry="60" fill-opacity=".25"/>`},
  donut:{n:'Donuts et nuages',s:200,o:.13,hx:'outline',
    p:()=>`${cloud(60,50,20)}${cloud(166,40,10)}${donut(150,140,1.4)}${donut(48,156,.9)}`,
    w:()=>`<g stroke="#000" stroke-width=".9">${donut(100,100,6.4)}</g>`},
  bikini:{n:'Fleurs de Bikini Bottom',s:160,o:.13,hx:'outline',
    p:()=>`<path fill-rule="evenodd" d="${skyfl(42,42,14)}${skyfl(120,112,9)}"/><g fill="none" stroke="#000" stroke-width="2"><circle cx="114" cy="34" r="5"/><circle cx="126" cy="46" r="3"/><circle cx="34" cy="122" r="4"/></g>`,
    w:()=>`<path fill-rule="evenodd" d="${skyfl(100,100,54)}" fill-opacity=".35" stroke="#000" stroke-width="6"/>`},
  champi:{n:'Champignons',s:170,o:.13,hx:'outline',
    p:()=>`${shroom(46,56,1.5)}${shroom(132,132,.95)}${flower(132,40,8,1.6)}${flower(40,138,6,1.4)}`,
    w:()=>`<g transform="translate(100 108) scale(4.6)"><path d="M-16 0C-16-14-8-20 0-20S16-14 16 0Z" fill-opacity=".4" stroke="#000" stroke-width="1.3"/><circle cx="-7" cy="-9" r="2.4"/><circle cx="5" cy="-13" r="2"/><circle cx="9" cy="-5" r="1.8"/><path d="M-9 0h18l-2 18h-14z" fill-opacity=".25" stroke="#000" stroke-width="1.3"/><rect x="-3" y="8" width="6" height="10" rx="3"/></g>`},
  mickey:{n:'Têtes de souris et pois',s:120,o:.13,hx:'outline',
    p:()=>`${mouse(32,40,1.1)}${mouse(92,98,.75)}<circle cx="92" cy="28" r="3.4"/><circle cx="26" cy="98" r="3.4"/><circle cx="60" cy="70" r="2.4"/>`,
    w:()=>{const M=mouse(100,118,5.6);return `<defs><mask id="m"><rect width="200" height="200" fill="#fff"/><g fill="#000">${M}</g></mask></defs><g opacity=".38">${M}</g><g mask="url(#m)" stroke="#000" stroke-width="2.2">${M}</g>`}},
  tefiti:{n:'Vagues et spirales',s:170,o:.13,hx:'outline',
    p:()=>`<path d="M14 150q10-8 20 0t20 0t20 0M100 60q10-8 20 0t20 0t20 0" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"/><path d="${spiral(44,52,16,2.4)}${spiral(128,124,11,2.2)}" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round"/>${flower(140,28,8,1.6)}`,
    w:()=>`<path d="M100 18C150 18 184 56 180 104C176 152 140 184 100 184S22 156 20 104C18 56 50 18 100 18Z" fill-opacity=".32" stroke="#000" stroke-width="6"/><path d="${spiral(100,102,64,3)}" fill="none" stroke="#000" stroke-width="10" stroke-linecap="round"/>`},
  assassin:{n:'Insignes et plumes',s:170,o:.12,hx:'outline',
    p:()=>`${insig(46,50,.75)}${insig(130,128,.5)}${feather(128,42,1.2,35)}${feather(40,130,.9,-30)}`,
    w:()=>`<path transform="translate(100 104) scale(2.7)" d="${INSIG}" fill-opacity=".4" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/>`},
  bistro:{n:'Cuisine de Paris',s:170,o:.13,hx:'outline',
    p:()=>`${toque(44,56,1.5)}${cheese(128,130,1.2)}${whisk(132,48,1.05,28)}${eiffel(40,134,1.15)}<circle cx="96" cy="94" r="2"/><circle cx="150" cy="96" r="1.6"/>`,
    w:()=>{const T=toque(100,116,5.2);return `<defs><mask id="t"><rect width="200" height="200" fill="#fff"/><g fill="#000">${T}</g></mask></defs><g opacity=".38">${T}</g><g mask="url(#t)" stroke="#000" stroke-width="2.4">${T}</g><path d="M76 124V160M100 124V160M124 124V160" stroke="#000" stroke-width="5" stroke-linecap="round"/>`}},
  snow:{n:'Flocons',s:140,o:.15,hx:'ice',
    p:()=>`<path d="${flake(35,35,14)}${flake(105,100,9)}" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round"/><circle cx="100" cy="26" r="1.8"/><circle cx="30" cy="110" r="1.8"/><circle cx="70" cy="70" r="1.4"/>`,
    w:()=>`<path d="${flake(100,100,88)}" fill="none" stroke="#000" stroke-width="8" stroke-linecap="round"/><circle cx="100" cy="100" r="12"/>`}};
/* Style des cartes (theme.skin) et des grands titres (theme.hx) : réglables dans Moi → Apparence.
   Pas encore choisis (anciens thèmes) : ceux que propose le décor. */
const SKINS=[['none','Simple'],['comic','BD (bord + ombre)'],['gold','Filet doré'],['stitch','Pointillés'],['pixel','Blocs en relief'],['saber','Lueur colorée']];
const HXS=[['none','Simple'],['outline','Contour épais'],['comic','BD (majuscules)'],['gold','Doré lumineux'],['saber','Néon'],['pixel','Ombre décalée'],['glam','Glam'],['ice','Givré']];
const decoSt=(deco,k)=>{const d=DECOS[deco];return d&&d[k]||'none'};
const skinOf=t=>SKINS.some(x=>x[0]===t.skin)?t.skin:decoSt(t.deco,'skin');
const hxOf=t=>HXS.some(x=>x[0]===t.hx)?t.hx:decoSt(t.deco,'hx');
const svgUrl=(vb,body)=>`url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`)}')`;
let decoReady=false;
function decoVars(){ /* les dessins sont posés une fois pour toutes en variables CSS : --p-poke, --w-poke… */
  if(decoReady)return;decoReady=true;
  const st=document.documentElement.style;
  for(const [k,d] of Object.entries(DECOS)){
    st.setProperty('--p-'+k,svgUrl(d.vb||`0 0 ${d.s} ${d.s}`,d.p()));
    if(d.w)st.setProperty('--w-'+k,svgUrl('0 0 200 200',d.w()));
  }
}
const textLight=(c1,c3,text)=>{const mid=mix(c1,c3,.45),dark=mix(c3,[18,8,16],.8);return text==='light'||(text!=='dark'&&contrast([255,255,255],mid)>=contrast(dark,mid))};
const TDEF={preset:'magenta',c1:'#b8147a',c2:'#ff63b1',c3:'#5c0840',text:'auto',tc:'#ffffff',tsh:0,blur:0,glass:24,radius:26,font:'Outfit',hfont:'',num:'doto',deco:'',zoom:100};
const ST0={text:'auto',glass:24,radius:26,font:'Outfit',hfont:'',num:'doto',deco:''}; /* style par défaut, remis en quittant un thème Univers */
const hex=h=>{h=String(h||'').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return /^[0-9a-f]{6}$/i.test(h)?[n>>16&255,n>>8&255,n&255]:null};
const toHex=a=>'#'+a.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const contrast=(a,b)=>{const x=lum(a)+.05,y=lum(b)+.05;return x>y?x/y:y/x};
const loadedFonts=new Set(['Outfit','Doto']);
function loadFont(name,css){
  if(!css||loadedFonts.has(name))return;loadedFonts.add(name);
  const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+css+'&display=swap';document.head.appendChild(l);
}
function applyTheme(t){
  const st=document.documentElement.style;
  const c1=hex(t.c1)||hex(TDEF.c1),c2=hex(t.c2)||hex(TDEF.c2),c3=hex(t.c3)||hex(TDEF.c3);
  const dark=mix(c3,[18,8,16],.8),own=t.text==='custom'&&hex(t.tc);
  const light=own?lum(own)>.36:textLight(c1,c3,t.text);
  const fg=own||(light?[255,255,255]:dark);
  /* ombre sous le texte (0 à 100) : foncée sous un texte clair, claire sous un texte foncé */
  const sh=clamp(t.tsh,0,100)/100;
  if(sh>0){const c=light?'0,0,0':'255,255,255';st.setProperty('--tshadow',`0 1px ${f1(1+sh*2)}px rgba(${c},${(sh*.85).toFixed(2)}),0 0 ${Math.round(4+sh*10)}px rgba(${c},${(sh*.6).toFixed(2)})`)}else st.removeProperty('--tshadow');
  st.setProperty('--c1',toHex(c1));st.setProperty('--c2',toHex(c2));st.setProperty('--c3',toHex(c3));
  st.setProperty('--cm',toHex(mix(c1,c3,.5)));st.setProperty('--cg',toHex(mix(c1,c2,.35)));
  st.setProperty('--fg',fg.map(Math.round).join(','));
  st.setProperty('--lq1',light?'#fff':'var(--c2)');st.setProperty('--lq2',light?'var(--c2)':'var(--c3)'); /* eau du verre */
  st.setProperty('--onfg',light?toHex(mix(c1,c3,.45)):'#ffffff');
  st.setProperty('--field',light?`rgba(${c3.join(',')},.34)`:'rgba(255,255,255,.55)');
  st.setProperty('--ga',(clamp(t.glass,5,70)/100).toFixed(2));
  st.setProperty('--r',clamp(t.radius,6,36)+'px');
  const f=FONTS.find(x=>x.k===t.font&&!x.t)||FONTS[0],sys='system-ui,-apple-system,"Segoe UI",sans-serif';
  loadFont(f.k,f.css);
  st.setProperty('--font',(f.css?`"${f.k}",`:'')+sys);
  const h=t.hfont&&FONTS.find(x=>x.k===t.hfont);
  if(h){loadFont(h.k,h.css);st.setProperty('--hfont',(h.css?`"${h.k}",`:'')+sys);st.setProperty('--hw',h.one?'400':'700')}
  else{st.setProperty('--hfont','var(--font)');st.setProperty('--hw','600')}
  if(h&&h.ls)st.setProperty('--hls',h.ls);else st.removeProperty('--hls');
  st.setProperty('--h1k',String(h&&h.hk||1));st.setProperty('--lgs',(h&&h.lg||19)+'px'); /* polices larges : titres un peu plus petits */
  if(t.num==='text'){st.setProperty('--numfont','var(--font)');st.setProperty('--numw','600')}
  else if(t.num==='title'){st.setProperty('--numfont','var(--hfont)');st.setProperty('--numw','var(--hw)')}
  else if(t.num==='mono'){loadFont('Space Mono','Space+Mono:wght@700');st.setProperty('--numfont','"Space Mono",ui-monospace,Menlo,monospace');st.setProperty('--numw','700')}
  else if(t.num==='pixel'){loadFont('Silkscreen','Silkscreen:wght@400;700');st.setProperty('--numfont','Silkscreen,ui-monospace,Menlo,monospace');st.setProperty('--numw','400')}
  else{st.setProperty('--numfont','Doto,ui-monospace,Menlo,monospace');st.setProperty('--numw','900')}
  /* Décor du thème : motif, emblème et style des cartes */
  const d=DECOS[t.deco],b=document.body.dataset;
  if(d){
    decoVars();
    b.deco=t.deco;st.setProperty('--pat',`var(--p-${t.deco})`);st.setProperty('--pats',d.s+'px');st.setProperty('--pato',String(d.o));
    st.setProperty('--dc',d.c==='c2'?'var(--c2)':'rgb(var(--fg))');
    if(d.w){b.wm=d.wp||'r';st.setProperty('--wm',`var(--w-${t.deco})`);st.setProperty('--wmo',String(d.wo||.13))}else delete b.wm;
  }else{delete b.deco;delete b.wm}
  const sk=skinOf(t),hx=hxOf(t);
  if(sk!=='none')b.skin=sk;else delete b.skin;
  if(hx!=='none')b.hx=hx;else delete b.hx;
  const bl=clamp(t.blur,0,24);st.setProperty('--blur',bl+'px');document.body.classList.toggle('frost',bl>0); /* flou derrière les cartes */
  document.body.classList.toggle('night',lum(mix(c1,c3,.5))<.035); /* fond très sombre : halo clair autour des personnages */
  const bi=document.getElementById('bgimg');if(bi&&bi.style.backgroundImage)bi.style.opacity=String(clamp(num(t.bgo)??60,10,100)/100);
  st.colorScheme=light?'dark':'light';
  view.style.zoom=String(clamp(t.zoom,80,130)/100);
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=toHex(c1);
}

/* ---------- État ---------- */
const COLS=['meta','goals','events','tasks','notes','counters','days','books','people','media'];
const S=Object.fromEntries(COLS.map(c=>[c,{}]));
const DEF={name:'',water:6,glass:250,wunit:'verre',sip:35,sips:50,sleepMin:7,sleepMax:9,pages:20,booksGoal:12,goodPct:70,supps:[],dayView:'liste',wheel:{},setup:false,appName:'MyPlanner',tagline:'Mon 2027',hidden:[],theme:{},stepsGoal:10000,aiEng:'',vEng:'auto',voiceFab:true,neon:true,bdPick:''};
function cfg(){
  const x={...DEF,...(S.meta.settings||{})};
  x.supps=arr(x.supps).filter(v=>typeof v==='string');
  x.hidden=arr(x.hidden).filter(v=>typeof v==='string');
  if(x.hidden.includes('habits'))x.hidden=[...x.hidden.filter(k=>k!=='habits'),...AREAS.map(a=>'h-'+a.k),'h-semaine']; /* ancien réglage global */
  if(!x.wheel||typeof x.wheel!=='object')x.wheel={};
  if(!x.theme||typeof x.theme!=='object')x.theme={};
  for(const k of ['water','glass','sip','sips','sleepMin','sleepMax','pages','booksGoal']){const v=num(x[k]);x[k]=v!=null&&v>0?v:DEF[k]}
  {const g=num(x.goodPct);x.goodPct=g!=null&&g>=10&&g<=100?Math.round(g):DEF.goodPct} /* score (%) à partir duquel une journée est réussie */
  if(x.wunit!=='gorgee')x.wunit='verre';
  if(x.dayView!=='agenda')x.dayView='liste';
  {const v=num(x.stepsGoal);x.stepsGoal=v!=null&&v>=500&&v<=100000?Math.round(v):DEF.stepsGoal} /* objectif de pas par jour */
  x.aiEng=typeof x.aiEng==='string'?x.aiEng.slice(0,20):'';x.vEng=x.vEng==='local'?'local':'auto';x.voiceFab=x.voiceFab!==false;x.neon=x.neon!==false;x.bdPick=typeof x.bdPick==='string'?x.bdPick.slice(0,120):'';
  x.imgGone=arr(x.imgGone).filter(v=>typeof v==='string'&&v.startsWith('f:')).slice(-600); /* images fournies avec l'app retirées de la bibliothèque */
  x.appName=str(x.appName,40)||DEF.appName;x.tagline=typeof x.tagline==='string'?x.tagline.slice(0,40):DEF.tagline;
  return x;
}
const theme=()=>({...TDEF,...cfg().theme});
const vis=k=>!cfg().hidden.includes(k);
const U={uni:'',rcMonth:null,rcSel:null,rcAnim:true,dashGo:null,view:'aujourdhui',week:0,gtab:'objectifs',mtab:'profil',coach:'sommeil',chats:{},drafts:{},filters:[],open:{},ghost:null,sel:null,taskId:null,dash:null,catK:null,evDur:60,bk:null,goalId:null,goalFreq:'jour',wlv:null,pour:null,pourN:1,stkEdit:false,stkSel:null,lib:null,imgF:'tout',imgSel:null,imgCur:null,imgAdd:false,isr:null,isSel:null,isBusy:false,isAdd:null,later:null,next:null,tname:null,bdF:'tous',pr:null,mt:'film',mf:'tous',ms:'recent',mg:'',md:null,ringK:null,bdDD:false};
let DB=null,BASE='',mode='loading',slow=false,dbErr=false,AI=null,DICT=null;
let busy=false,thinking=false,rec=false,live='',okFn=null,pendingImport=null;
const ready=new Set(),dirty=new Set(),Q={};
const LS='myplanner-v1',LS_EXPORT='myplanner-lastexport',LS_SNOOZE='myplanner-snooze',LS_PASS='myplanner-ai-pass',LS_CHATS='myplanner-chats';
let SRV=null; /* serveur MyPlanner (server.js) détecté : {ai, img (recherche d'images), imgPass (recherche protégée par APP_PASSWORD)} */

const list=c=>Object.entries(S[c]).map(([id,x])=>({...x,id}));
const goalsList=()=>list('goals').map(g=>GONE[g.area]?{...g,area:GONE[g.area]}:g).sort((a,b)=>(a.order??0)-(b.order??0)||(a.created||0)-(b.created||0));
const countersList=()=>list('counters').sort((a,b)=>(a.created||0)-(b.created||0));
const day=k=>S.days[k]||{date:k};
/* Le Dashboard montre aujourd'hui par défaut, mais on peut choisir un autre jour pour corriger ou compléter (U.dash) */
const dk=()=>U.dash&&isYmd(U.dash)&&U.dash!==today()?U.dash:today();
const dayLong=k=>{const d=fromYmd(k);return `${cap(DAYS[wd(d)])} ${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():''}`};
const relDay=k=>{const n=Math.round((fromYmd(k)-fromYmd(today()))/864e5);return n===0?'aujourd’hui':n===-1?'hier':n===-2?'avant-hier':n===1?'demain':n===2?'après-demain':n<0?`il y a ${-n} jours`:`dans ${n} jours`};
const weekKeys=k=>{const m=monday(k?fromYmd(k):new Date());return [...Array(7)].map((_,i)=>ymd(addDays(m,i)))};

/* ---------- Stockage ---------- */
const canWrite=()=>mode==='cloud'||mode==='local';
let forked=null; /* rempli par autoKeep quand un changement sur un thème de base vient de créer un thème perso */
let sysW=0; /* > 0 pendant les écritures faites par l'app (démarrage, import) : elles ne créent pas de thème perso */
function put(col,id,v,quiet){
  if(!canWrite()){toast('Encore un instant, ton planner se charge…');return false}
  const set=col==='meta'&&id==='settings',st0=set?S.meta.settings:null;
  if(set)thSnap();
  if(v===undefined)delete S[col][id];else S[col][id]=v;
  if(set&&v)autoKeep(st0);
  if(forked&&forked.full){forked=null;S.meta.settings=st0;paint();toast('Tu as déjà 40 thèmes perso : supprimes-en un pour pouvoir modifier ce thème.');return false}
  if(mode==='local')saveLocal();else{dirty.add(col+'/'+id);flush(col,id)}
  if(!quiet)paint();
  if(forked){const f=forked;forked=null;toast(`« ${tName(f.from)} » est un thème de base, il ne change pas : ton changement est dans « ${f.name} », ton nouveau thème perso.`,()=>{const b={...thBack};delete b[f.id];thBack=b;thSave();putSet({theme:f.prev.theme,tsaved:f.prev.tsaved})})}
  return true;
}
function upDay(k,f){const D=clone(day(k));D.date=k;f(D);return put('days',k,D)}
function putSet(patch){return put('meta','settings',{...(S.meta.settings||{}),...patch})}
function putTheme(patch){const s=S.meta.settings||{};return putSet({theme:{...(s.theme&&typeof s.theme==='object'?s.theme:{}),...patch}})}

let lsT;
function saveLocal(){
  clearTimeout(lsT);
  lsT=setTimeout(()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch{toast('Impossible d’enregistrer : la mémoire du navigateur est pleine ou bloquée.')}},250);
}
addEventListener('pagehide',()=>{if(mode==='local'){clearTimeout(lsT);try{localStorage.setItem(LS,JSON.stringify(S))}catch{}}});
function migrate(){
  const s=S.meta.settings||{};
  const m=+s.mig||0;if(m>=4||!canWrite())return;
  const n={...s,mig:4};
  if(m<1)for(const [id,g] of Object.entries(S.goals))if(g&&g.area==='amour'&&g.title===OLD_AMOUR)put('goals',id,undefined,true);
  if(m<2){
    for(const [id,g] of Object.entries(S.goals))if(g&&GONE[g.area])put('goals',id,{...g,area:GONE[g.area]},true);
    const w={...(s.wheel&&typeof s.wheel==='object'?s.wheel:{})};for(const k in GONE)delete w[k];n.wheel=w;
  }
  /* les personnages des thèmes Univers étaient des émojis : on met les images à la place (ceux ajoutés à la main restent) */
  const th=s.theme&&typeof s.theme==='object'?s.theme:null;
  if(th&&STK[th.preset]){
    const L=arr(th.stk),old=L.filter(v=>v&&v.d);
    if(th.stk===undefined||(old.length&&old.every(v=>String(v.src).startsWith('e:'))))n.theme={...th,stk:[...stkDefaults(th.preset),...L.filter(v=>v&&!v.d)]};
  }
  /* les couleurs modifiées à la main (ancien thème « perso ») deviennent un thème perso enregistré */
  const t4=n.theme&&typeof n.theme==='object'?n.theme:null;
  if(m<4&&t4&&t4.preset==='perso'){const id='c-'+uid();n.tsaved={...(n.tsaved&&typeof n.tsaved==='object'?n.tsaved:{}),[id]:{t:pickT({...TDEF,...t4}),name:'Mon thème',base:'magenta',created:Date.now()}};n.theme={...t4,preset:id}}
  put('meta','settings',n,true);
}
function goLocal(){
  mode='local';let found=false;
  try{const d=JSON.parse(localStorage.getItem(LS)||'null');if(d){found=true;for(const c of COLS)S[c]=d[c]&&typeof d[c]==='object'&&!Array.isArray(d[c])?d[c]:{}}}catch{}
  try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch{}
  sysW++;try{migrate()}finally{sysW--}
  themeFix();status();paint();
  imgReady=imgBoot(found);
}
const ref=(c,id)=>c==='meta'?DB.doc(BASE+'/'+id):DB.doc(BASE+'/lists').collection(c).doc(id);
let active=0;const waiting=[];
async function slot(){if(active>=4)await new Promise(r=>waiting.push(r));active++}
function release(){active--;const n=waiting.shift();if(n)n()}
async function flush(c,id){
  const k=c+'/'+id,q=Q[k]||(Q[k]={});
  if(q.busy){q.again=true;return}
  q.busy=true;
  await new Promise(r=>setTimeout(r,350));
  do{
    q.again=false;
    const v=S[c][id];
    await slot();
    try{if(v===undefined)await ref(c,id).delete();else await ref(c,id).set(clone(v))}
    catch(e){fail(e)}
    finally{release()}
  }while(q.again);
  q.busy=false;dirty.delete(k);
}
function fail(e){
  const c=e&&e.code;
  toast(c==='quota_exceeded'?'Stockage plein : supprime quelques vieilles notes ou tâches.':c==='revoked'||c==='not_granted'?'Tes données ne sont plus accessibles sur cette page.':'Enregistrement impossible pour le moment, réessaie.');
}
function sub(c,q){
  q.onSnapshot(snap=>{
    const nx={};
    if(c==='meta'){if(snap.exists)nx.settings=clone(snap.data())}
    else for(const d of snap.docs)nx[d.id]=clone(d.data());
    for(const k of dirty){const i=k.indexOf('/');if(k.slice(0,i)!==c)continue;const id=k.slice(i+1);if(S[c][id]===undefined)delete nx[id];else nx[id]=S[c][id]}
    S[c]=nx;
    if(!snap.metadata.fromCache)ready.add(c);
    if(mode==='loading'&&ready.size===COLS.length){mode='cloud';sysW++;try{migrate()}finally{sysW--}themeFix()}
    status();remote();
  },()=>{dbErr=true;status();paint()});
}
function status(){
  const el=$('#stat');if(!el)return;
  el.querySelector('span').textContent=dbErr&&mode==='loading'?'Données inaccessibles':mode==='cloud'?'Synchronisé sur ton compte':mode==='local'?'Enregistré sur cet appareil':slow?'Connexion lente…':'Chargement…';
  el.className='stat'+(mode==='cloud'||mode==='local'?' ok':'');
}
/* Dans claude.ai, la page reçoit window.claude (base de données, Claude, dictée).
   Partout ailleurs (fichier local, hébergement perso), tout tourne dans le navigateur. */
async function boot(){
  const use=n=>window.claude&&window.claude.use?Promise.resolve(window.claude.use(n)).catch(()=>null):Promise.resolve(null);
  if(!(window.claude&&window.claude.use)){goLocal();connectServer();return}
  use('sample').then(s=>{if(s){AI=s;paint()}});
  use('dictation').then(d=>{if(d){DICT=d;initDict();paint()}});
  setTimeout(()=>{if(mode==='loading'){slow=true;status();paint()}},10000);
  const [db,user]=await Promise.all([use('db'),use('user')]);
  const id=user?await user.id():null;
  if(!db||!id){goLocal();return}
  DB=db;BASE='data/users/'+id;
  try{
    sub('meta',DB.doc(BASE+'/settings'));
    const L=DB.doc(BASE+'/lists');
    for(const c of COLS.slice(1))sub(c,c==='days'?L.collection('days').orderBy('date','desc').limit(200):L.collection(c));
  }catch{goLocal()}
}

/* ---------- Assistant Claude via ton serveur (server.js) ----------
   Quand l'app est servie par server.js, la clé API reste sur le serveur ;
   l'app envoie seulement le mot de passe choisi dans APP_PASSWORD. */
async function connectServer(){
  if(location.protocol==='file:')return;
  try{
    const r=await fetch('api/status',{cache:'no-store'});
    const j=r.ok?await r.json():null;
    if(!j||j.app!=='myplanner')return;
    SRV={ai:!!j.ai,img:!!j.img,imgPass:!!j.imgPass,engine:typeof j.engine==='string'?j.engine:'',engines:arr(j.engines).filter(e=>e&&typeof e.k==='string'&&typeof e.n==='string').map(e=>({k:str(e.k,20),n:str(e.n,60),s:str(e.s||e.n,30),free:!!e.free}))};
    if(SRV.ai&&lsGet(LS_PASS))AI=serverAI();
    paint();
  }catch{}
}
async function srvFetch(path,body){
  const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json','x-app-password':lsGet(LS_PASS)||''},body:JSON.stringify(body)});
  if(r.ok)return r;
  let j=null;try{j=await r.json()}catch{}
  const e=new Error(j&&j.message||'Erreur '+r.status);
  e.code=r.status===401?'unauthorized':r.status===429&&j&&j.error==='rate_limited'?'rate_limited':j&&j.error||'error';
  throw e;
}
function serverAI(){
  /* même forme que l'assistant de claude.ai : ai(messages,{onText}) et ai.json(prompt) */
  const ai=async(msgs,o={})=>{
    const r=await srvFetch('api/chat',{messages:msgs,provider:cfg().aiEng||undefined});
    const rd=r.body.getReader(),dec=new TextDecoder();let text='';
    for(;;){const {done,value}=await rd.read();if(done)break;text+=dec.decode(value,{stream:true});if(o.onText)o.onText({text})}
    text+=dec.decode();
    return {text};
  };
  ai.json=async(prompt,o={})=>(await (await srvFetch('api/json',{kind:o.kind,prompt,provider:cfg().aiEng||undefined})).json()).data;
  /* coachs : toute la conversation ; la réponse arrive avec les actions demandées ({reply, actions}) */
  ai.coach=async msgs=>(await (await srvFetch('api/json',{kind:'coach',messages:msgs,provider:cfg().aiEng||undefined})).json()).data;
  ai.server=true;
  return ai;
}
const aiJson=(prompt,kind)=>AI.server?AI.json(prompt,{kind}):AI.json(prompt,{modelTier:'default'});
/* Message à afficher pour une erreur de l'assistant ; coupe l'assistant si le mot de passe n'est plus bon */
function aiErr(e){
  const c=e&&e.code;
  if(c==='not_granted')AI=null;
  if(c==='unauthorized'){try{localStorage.removeItem(LS_PASS)}catch{}AI=null;paint();return 'Le mot de passe de l’assistant n’est plus bon : entre-le à nouveau dans Moi.'}
  if(c==='rate_limited'&&!(AI&&AI.server&&e.message))return `${cap(aiName())} est très sollicité : réessaie dans une minute.`;
  return e&&e.message&&AI&&AI.server?e.message:`${cap(aiName())} n’a pas pu répondre. Réessaie.`;
}
function aiCard(){
  if(AI)return `<p style="margin:0">${AI.server?`Connecté à ton serveur : les coachs, « Raconte-moi ta journée », l’assistant vocal et la création d’objectifs utilisent ${esc(aiName())}.`:'Connecté à ton compte Claude.'}</p>${aiEngines()}${AI.server?'<div class="bar"><button class="btn ghost sm" data-act="ailogout">Déconnecter cet appareil</button></div>':''}`;
  if(SRV&&SRV.ai)return `<p class="muted" style="margin-top:0">Entre le mot de passe choisi sur ton serveur (APP_PASSWORD) pour activer l’assistant IA sur cet appareil.</p><form data-form="aipass" class="add" style="margin:0"><input type="password" id="aip" autocomplete="current-password" placeholder="Mot de passe de l’assistant" aria-label="Mot de passe de l’assistant"><button class="btn">Connecter</button></form>`;
  if(SRV)return '<p class="muted" style="margin:0">Le serveur MyPlanner tourne, mais l’assistant y est désactivé : règle APP_PASSWORD et une clé d’IA (Gemini est gratuit, voir LISEZMOI.md) sur le serveur, puis redémarre-le.</p>';
  return '<p class="muted" style="margin:0">Pour utiliser une IA (coachs, rangement automatique, assistant vocal, création d’objectifs), il faut lancer MyPlanner avec son serveur et une clé d’IA (Gemini est gratuit) : voir le fichier LISEZMOI.md. Sans IA, l’assistant vocal comprend déjà les demandes simples.</p>';
}

/* ---------- Sauvegardes (export / import) ---------- */
function backup(){return {app:'MyPlanner',version:1,exportedAt:new Date().toISOString(),data:clone(S)}}
/* sauvegarde complète : les images rangées sur l'appareil (IndexedDB) y sont recopiées, pour pouvoir les retrouver ailleurs */
async function backupFull(){
  const b=backup(),m=b.data.meta;
  try{await imgReady}catch{}
  for(const id of Object.keys(m)){
    const a=m[id];if(!id.startsWith('img-')||!a||a.store!=='idb')continue;
    let blob=null;try{blob=await idbDo(false,st=>{const r=st.get(id);return ()=>r.result})}catch{}
    if(blob instanceof Blob){const {store,bytes,...rest}=a;m[id]={...rest,data:await blobData(blob)}}else delete m[id];
  }
  return b;
}
async function exportFile(){
  const name=`myplanner-sauvegarde-${today()}.json`,text=JSON.stringify(await backupFull(),null,2);
  const saved=msg=>{lsSet(LS_EXPORT,String(Date.now()));paint();toast(msg)};
  /* Sur tablette et téléphone, le menu Partager permet « Enregistrer dans Fichiers » (plus fiable que le téléchargement sur iPad) */
  try{
    const file=new File([text],name,{type:'application/json'});
    if(coarse&&navigator.canShare&&navigator.canShare({files:[file]})){
      await navigator.share({files:[file],title:name});
      saved('Sauvegarde enregistrée.');return;
    }
  }catch(e){if(e&&e.name==='AbortError')return} /* partage refusé (ex. : préparer les images a pris trop de temps) : on télécharge */
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
  saved('Sauvegarde téléchargée.');
}
function parseBackup(text){
  const j=JSON.parse(text);
  const d=j&&typeof j==='object'&&j.data&&typeof j.data==='object'?j.data:j;
  if(!d||typeof d!=='object'||Array.isArray(d))throw new Error('format');
  const out={};let n=0;
  for(const c of COLS){
    out[c]={};const v=d[c];
    if(!v||typeof v!=='object'||Array.isArray(v))continue;
    for(const [id,x] of Object.entries(v))if(x&&typeof x==='object'&&!Array.isArray(x)&&/^[\w.~:@+-]{1,120}$/.test(id)&&id!=='.'&&id!=='..'){out[c][id]=x;n++}
  }
  if(!n)throw new Error('vide');
  return {data:out,at:j&&typeof j.exportedAt==='string'?j.exportedAt:null};
}
function backupSummary(d){
  const parts=[['goals','objectif','objectifs'],['events','événement','événements'],['tasks','tâche','tâches'],['notes','note','notes'],['counters','compteur','compteurs'],['books','livre','livres'],['people','anniversaire','anniversaires'],['media','film, série ou jeu','films, séries et jeux'],['days','journée suivie','journées suivies']]
    .map(([k,a,b])=>{const n=Object.keys(d[k]).length;return n?`${n} ${n>1?b:a}`:''}).filter(Boolean);
  if(d.meta.settings)parts.push('tes réglages et ton apparence');
  const nt=d.meta.settings&&d.meta.settings.tsaved&&typeof d.meta.settings.tsaved==='object'?Object.keys(d.meta.settings.tsaved).filter(isCustom).length:0;if(nt)parts.push(`${nt} thème${nt>1?'s':''} perso`);
  const ni=Object.keys(d.meta).filter(k=>k.startsWith('img-')).length;if(ni)parts.push(`${ni} image${ni>1?'s':''}`);
  return parts.join(', ')||'aucune donnée';
}
function replaceAll(src){
  for(const c of COLS){
    for(const id of Object.keys(S[c]))if(!(id in src[c]))put(c,id,undefined,true);
    for(const [id,x] of Object.entries(src[c]))put(c,id,clone(x),true);
  }
}
function doImport(replace){
  const p=pendingImport;pendingImport=null;close();
  if(!p)return;
  if(!canWrite()){toast('Encore un instant, ton planner se charge…');return}
  const before=clone(S);
  sysW++;try{
  if(replace)replaceAll(p.data);
  else for(const c of COLS)for(const [id,x] of Object.entries(p.data[c])){
    const cur=S[c][id],both=cur&&typeof cur==='object'&&c==='meta'&&id==='settings'; /* réglages : on complète au lieu d'écraser */
    put(c,id,both?{...cur,...clone(x),theme:{...(cur.theme||{}),...(x.theme||{})},tsaved:{...(cur.tsaved||{}),...(x.tsaved||{})}}:clone(x),true);
  }
  }finally{sysW--}
  thForget(); /* « Annuler les changements » repart de ce qui vient d'être importé */
  themeFix();
  paint();
  imgMigrate().then(paint,()=>{}); /* les images de la sauvegarde vont dans la bibliothèque de l'appareil */
  toast(replace?'Sauvegarde importée : ton planner a été remplacé.':'Sauvegarde fusionnée avec ton planner.',()=>{sysW++;try{replaceAll(before)}finally{sysW--}paint()});
}
function nudge(){
  if(mode!=='local')return '';
  const n=Object.keys(S.goals).length+Object.keys(S.events).length+Object.keys(S.tasks).length+Object.keys(S.notes).length;
  if(n<3)return '';
  const now=Date.now(),last=+lsGet(LS_EXPORT)||0,snz=+lsGet(LS_SNOOZE)||0;
  if(now<snz||now-last<14*864e5)return '';
  return `<div class="banner">${ic('info')}<span>${last?`Ta dernière sauvegarde date de ${Math.floor((now-last)/864e5)} jours.`:'Ton planner n’est enregistré que dans ce navigateur.'} Télécharge une sauvegarde pour ne rien perdre.</span><button class="btn sm" data-act="export">${ic('download',18)} Sauvegarder</button><button class="btn ghost sm" data-act="snooze">Plus tard</button></div>`;
}

/* ---------- Rendu ---------- */
let rq=0,pend=false,DG=null; /* DG : rendez-vous en cours de glisser-déposer */
function paint(){if(DG&&DG.on){DG.pend=true;return}if(rq)return;rq=requestAnimationFrame(()=>{rq=0;render()})}
function remote(){
  const a=document.activeElement;
  if(a&&view.contains(a)&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)){pend=true;return}
  paint();
}
const VIEWS={aujourdhui:vToday,semaine:vWeek,notes:vNotes,coachs:vCoach,objectifs:vGoals,moi:vMe,livres:vBooks,images:vImages,recap:vRecap,anniversaires:vBirthdays,loisirs:vMedia};
function render(){
  const s=cfg();queueMicrotask(drawSaveBar);
  applyTheme(theme());
  $('#appname').textContent=s.appName;$('#tagline').textContent=s.tagline;document.title=s.appName;
  const a=document.activeElement,fid=a&&a.id&&view.contains(a)?a.id:null;
  let sel=null;try{if(fid&&a.selectionStart!=null)sel=[a.selectionStart,a.selectionEnd]}catch{}
  view.innerHTML=(mode==='loading'?banner():'')+(VIEWS[U.view]||vToday)();
  document.body.dataset.neon=s.neon?'1':'0';masonLayout();
  titleIco();rcPlace();
  const nv=U.view==='images'?'moi':U.view==='livres'||U.view==='recap'?'aujourdhui':U.view; /* pages hors menu : on allume leur page parente */
  document.querySelectorAll('#nav a').forEach(x=>{if(x.getAttribute('href')==='#'+nv)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});
  if(fid){const e=document.getElementById(fid);if(e&&e!==document.activeElement){e.focus({preventScroll:true});if(sel)try{e.setSelectionRange(sel[0],sel[1])}catch{}}}
  const ms=$('#msgs');if(ms)ms.scrollTop=ms.scrollHeight;
  fillGlass();drawStickers();vfabSync();
}
const banner=()=>`<p class="banner">${dbErr?'Impossible de joindre tes données pour le moment. Réessaie un peu plus tard.':slow?'La connexion à tes données est plus lente que prévu… Tu pourras modifier ton planner dès qu’elles seront chargées.':'Chargement de ton planner…'}</p>`;
const micBtn=t=>DICT?`<button type="button" class="ib${rec&&dictT===t?' rec':''}" data-act="mic" data-t="${t}" aria-label="${rec&&dictT===t?'Arrêter la dictée':'Dicter'}">${ic('mic')}</button>`:'';
const coachPill=k=>AI?`<a class="pill" href="#coachs" data-act="coach" data-k="${k}"><i class="orb"></i>Coach IA</a>`:'';

/* ----- Score du jour -----
   La moyenne de ce qui est affiché sur le Dashboard : habitudes du jour, médicaments, eau, lecture, tâches rapides du jour,
   pas (jusqu'à l'objectif) et météo du matin (la noter suffit : 100 %, quelle que soit la météo ; rien de noté 0 %).
   Les tâches d'un jour : celles datées de ce jour (faites ou non), et celles sans date : pas faites, elles comptent pour
   aujourd'hui (elles sont dans la liste du jour) ; cochées, pour le jour où elles l'ont été. Chaque partie pèse autant :
   avec 5 parties et 2 tâches, une tâche vaut 10 %. */
const dayTasks=k=>{const t=today();return list('tasks').filter(x=>x.date?x.date===k:x.done?x.doneOn===k:k===t)};
const goodV=()=>cfg().goodPct/100; /* journée réussie : médailles du Dashboard, étoiles du récap */
function scoreParts(k){
  const s=cfg(),D=day(k),P=[];
  const dg=goalsList().filter(g=>g.daily&&AREA[g.area]&&vis(hKey(g)));
  if(dg.length){const n=dg.filter(g=>D.checks&&D.checks[g.id]).length;P.push({n:'Habitudes',v:n/dg.length,t:`${n} sur ${dg.length}`})}
  if(vis('supps')&&s.supps.length){const n=s.supps.filter(x=>D.supps&&D.supps[x]).length;P.push({n:'Médicaments',v:n/s.supps.length,t:`${n} sur ${s.supps.length}`})}
  if(vis('water')){const u=waterU();P.push({n:'Eau',v:Math.min(1,waterMl(D)/u.goalMl),t:`${waterN(D,u)} sur ${u.goal} ${u.many}`})}
  if(vis('read')){const p=+D.pages||0;P.push({n:'Lecture',v:Math.min(1,p/Math.max(1,s.pages)),t:`${p} sur ${s.pages} pages`})}
  if(vis('tasks')){const L=dayTasks(k);if(L.length){const n=L.filter(x=>x.done).length;P.push({n:'Tâches rapides',v:n/L.length,t:`${n} sur ${L.length}`})}}
  if(vis('steps')){const n=Math.max(0,+D.steps||0);P.push({n:'Pas',v:Math.min(1,n/s.stepsGoal),t:`${fmtInt(n)} sur ${fmtInt(s.stepsGoal)}`})}
  if(vis('sky')){const v=Math.round(+D.sky||0),ok=v>=1&&v<=5;P.push({n:'Météo du matin',v:ok?1:0,t:ok?`${SKY[v].n} · notée`:'pas encore notée'})} /* noter son humeur suffit : 100 % */
  return P;
}
function score(k){const P=scoreParts(k);return P.length?P.reduce((a,p)=>a+p.v,0)/P.length:0}
function ring(v){
  const c=2*Math.PI*26;
  return `<div class="ring"><svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="scg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4fd8"/><stop offset=".55" stop-color="#b46bff"/><stop offset="1" stop-color="#2ee6ff"/></linearGradient></defs><circle class="bg" cx="32" cy="32" r="26"/><circle class="fg" cx="32" cy="32" r="26" stroke-dasharray="${(v*c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/></svg><div><span class="dot">${Math.round(v*100)}%</span><small>Score du jour</small></div></div>`;
}
function medals(){
  const k0=dk(),m=monday(fromYmd(k0)),t=today(),cur=ymd(m)===ymd(monday(new Date()));let n=0;
  const gv=goodV(),dots=[...Array(7)].map((_,i)=>{const k=ymd(addDays(m,i)),f=k<=t&&score(k)>=gv;if(f)n++;return `<i class="md${f?' on':''}${k===k0?' tdy':''}" title="${DAYS[i]}">${D1[i]}</i>`}).join('');
  return `<div class="medals"><div class="mdr">${dots}</div><small>${n} journée${n>1?'s':''} réussie${n>1?'s':''} ${cur?'cette semaine':'cette semaine-là'}</small></div>`;
}

/* ----- Vue : Dashboard (route #aujourdhui) ----- */
function vToday(){
  const s=cfg(),d=new Date();
  const empty=!s.setup&&!Object.keys(S.goals).length&&!Object.keys(S.counters).length;
  /* « Ma journée » s'affiche en liste (par défaut) ou en agenda, au choix dans Moi → Apparence.
     L'agenda est haut : dans ce cas les tâches passent dans la colonne de droite pour équilibrer */
  const ag=agendaOn(),tasks=vis('tasks')?cardTasks():'';
  const left=[vis('day')?(ag?cardAgenda():cardDay()):'',ag?'':tasks].join(''),right=[ag?tasks:'',vis('sky')?cardSky():'',vis('dump')?cardDump():'',vis('mood')?cardMood():''].join('');
  const top=left&&right?`<section class="top"><div class="stack">${left}</div><div class="stack">${right}</div></section>`:left||right?`<section class="top one"><div class="stack">${left||right}</div></section>`:'';
  const k=dk(),t=today();
  const nav=`<div class="dnav"><button class="ib sm" data-act="dash" data-n="-1" aria-label="Jour précédent">${ic('chevL',20)}</button><button class="dpick" data-act="dashpick" aria-label="Choisir une autre date">${esc(dayLong(k))}${k!==t?` <em>${esc(relDay(k))}</em>`:''}</button><input type="date" id="dash-d" class="dhide" data-chg="dash" value="${k}" tabindex="-1" aria-hidden="true"><button class="ib sm" data-act="dash" data-n="1" aria-label="Jour suivant">${ic('chevR',20)}</button>${k!==t?'<button class="btn ghost sm" data-act="dash" data-n="0">Aujourd’hui</button>':''}</div>`;
  return `<header class="vh"><div>${nav}<h1>${s.name?'Bonjour '+esc(s.name):'Dashboard'}</h1></div>${vis('score')?`<a class="vh-r rlink" href="#recap" data-act="recapgo" title="Voir mon récap du mois">${ring(score(k))}${medals()}<span class="pill">Récap ${ic('chevR',14)}</span></a>`:''}</header>
  ${k!==t?`<div class="banner dashb">${ic('info')}<span>Tu modifies <b>${esc(dayLong(k))}</b> (${esc(relDay(k))}) : l’eau, le sommeil, la lecture, les médicaments, ton esprit, tes habitudes, tes tâches rapides et les rendez-vous cochés comptent pour ce jour-là.</span></div>`:''}
  ${vis('nudge')?nudge():''}
  ${empty&&mode!=='loading'?heroCard():''}
  ${top}
  <section class="mason">${vis('rings')?cardRings():''}${vis('water')?cardWater():''}${vis('steps')?cardSteps():''}${vis('sleep')?cardSleep():''}${vis('read')?cardRead():''}${vis('bday')?cardBday():''}${vis('supps')?cardSupps():''}${vis('counters')?cardCounters():''}${habitCards()}</section>`;
}
function heroCard(){
  if(AI)return `<article class="card hero"><div><h2>Ton 2027 commence ici</h2><p>Dis à ${esc(aiName())} tout ce que tu veux pour l’année : sport, sommeil, argent, proches, lecture… Il en fait tes objectifs, tes habitudes du jour et tes compteurs.</p></div>${setupForm(true)}</article>`;
  return `<article class="card hero"><div><h2>Ton 2027 commence ici</h2><p>Pars du modèle (${TEMPLATE.goals.length} objectifs, 2 compteurs « jours sans » et 3 médicaments, tous modifiables) ou crée tes propres objectifs.</p></div><div class="bar"><button class="btn" data-act="tpl">${ic('sparkle',18)} Partir du modèle</button><a class="btn ghost" href="#objectifs">Créer mes objectifs</a><button class="btn ghost" data-act="skipsetup">Commencer vide</button></div></article>`;
}
function cardDay(){
  const t=dk(),evs=eventsOn(t),D=day(t),done=D.done||{},bd=bdaysOn(t).map(p=>bdRow(p,t)).join(''); /* anniversaires du jour en tête */
  const groups=[['Toute la journée',-1,0],['Matin',0,12],['Après-midi',12,18],['Soir',18,24]];
  const body=bd+(evs.length?groups.map(([n,a,b])=>{
    const g=evs.filter(e=>a<0?e.allDay:!e.allDay&&+e.time.slice(0,2)>=a&&+e.time.slice(0,2)<b);
    if(!g.length)return '';
    return `<h4>${n}</h4>`+g.map(e=>`<button class="row${done[e.id]?' done':''}" data-act="evdone" data-id="${esc(e.id)}"><span class="ck${done[e.id]?' on':''}">${ic('check',14)}</span>${e.allDay?'':`<span class="tm dot">${esc(e.time)}</span>`}<span class="tt">${esc(e.title)}</span>${catPill(e)}</button>`).join('');
  }).join(''):bd?'':`<p class="muted" style="margin:0">Rien de prévu ${t===today()?'aujourd’hui':'ce jour-là'}. Ajoute un rendez-vous dans <a href="#semaine">Ma semaine</a>.</p>`);
  return `<article class="card c-day"><div class="ch"><h3>${ic('sun')} Ma journée</h3><a class="pill" href="#semaine">Ma semaine ${ic('chevR',14)}</a></div>${body}</article>`;
}
const agendaOn=()=>vis('day')&&cfg().dayView==='agenda';
/* « Ma journée » en mode agenda : la journée en colonne, comme dans Ma semaine. La plage d'heures s'élargit toute seule
   pour montrer chaque événement du jour (8 h – 20 h au minimum). Toucher une heure crée un rendez-vous (heure pile ou et demie). */
function cardAgenda(){
  const t=dk(),done=day(t).done||{},now=new Date(),nm=t===today()?now.getHours()*60+now.getMinutes():-1; /* ligne « maintenant » : seulement aujourd'hui */
  const all=eventsOn(t),tk=list('tasks').filter(x=>!x.done&&x.date===t),g=U.ghost&&U.ghost.k===t?U.ghost:null;
  const evs=lay(all.filter(x=>!x.allDay).map(x=>{const [hh,mm]=x.time.split(':').map(Number),s=hh*60+mm;return {...x,s,e:s+Math.max(15,+x.dur||60)}}));
  const pts=evs.map(x=>[x.s,x.e]);
  if(g&&!g.allDay&&isHm(g.time)){const [hh,mm]=g.time.split(':').map(Number);pts.push([hh*60+mm,hh*60+mm+Math.max(15,+g.dur||60)])}
  if(nm>=H0*60&&nm<H1*60)pts.push([nm,nm+30]);
  let a=8,b=20;for(const [s,e] of pts){a=Math.min(a,Math.floor(s/60));b=Math.max(b,Math.ceil(e/60))}
  a=Math.max(0,a);b=Math.min(24,Math.max(b,a+1));
  const blocks=evs.map(x=>`<button class="ev${x.e-x.s<=60?' one':''}${done[x.id]?' done':''}${U.sel===x.id?' sel':''}" data-act="evedit" data-id="${esc(x.id)}" data-d="${t}" style="${vbox(x.s,x.e,a,b)};left:calc(${(x.lane/x.n*100).toFixed(2)}% + 2px);width:calc(${(100/x.n).toFixed(2)}% - 4px);--c:${evc(x)}"><b>${esc(x.title)}</b><span>${x.time} – ${hmOf(x.e)}${arr(x.days).length?' · chaque sem.':''}</span></button>`).join('');
  const ad=[
    ...bdaysOn(t).map(p=>bdChip(p,t)),
    ...(g&&g.allDay?[`<span class="ade ghost" style="--c:${evc(g)}">${esc(g.title||'(Sans titre)')}</span>`]:[]),
    ...all.filter(x=>x.allDay).map(x=>`<button class="ade${done[x.id]?' done':''}${U.sel===x.id?' sel':''}" data-act="evedit" data-id="${esc(x.id)}" data-d="${t}" style="--c:${evc(x)}" title="${esc(x.title)}">${esc(x.title)}</button>`),
    ...tk.map(x=>`<span class="adt" data-act="tedit" data-id="${esc(x.id)}" title="Tâche : ${esc(x.title)} (touche pour la modifier)">${esc(x.title)}</span>`)].join('');
  const n=all.length; /* la ligne « maintenant » vient avant les blocs pour passer dessous */
  return `<article class="card agc c-day"><div class="ch"><h3>${ic('sun')} Ma journée</h3><div class="chr"><span class="muted sm">${n?n+' événement'+(n>1?'s':''):'Rien de prévu'}</span><button class="ib sm" data-act="evtoday" aria-label="Ajouter un événement ${dk()===today()?'aujourd’hui':'ce jour-là'}">${ic('plus',20)}</button></div></div>
  <div class="agad"><span class="agl">Journée</span><div class="agi" data-act="slotday" data-d="${t}">${ad||'<span class="agh">+ Toute la journée</span>'}</div></div>
  <div class="agg" style="--n:${b-a}"><div class="hc">${[...Array(b-a)].map((_,i)=>`<span>${pad(a+i)}</span>`).join('')}</div><div class="db" data-act="slot" data-d="${t}" data-h0="${a}" data-h1="${b}">${nm>=a*60&&nm<b*60?`<i class="now" style="top:calc(${((nm-a*60)/60).toFixed(3)} * var(--rh))"></i>`:''}${blocks}${ghostBlock(t,a,b)}</div></div>
  ${n?'':'<p class="muted sm agtip">Touche une heure pour ajouter un rendez-vous.</p>'}</article>`;
}
function cardDump(){
  return `<form data-form="dump" class="card dump c-dump"><div class="ch"><h3>${ic('sparkle')} Raconte-moi ta journée</h3>${AI?`<span class="pill"><i class="orb"></i>${esc(aiName())} range tout</span>`:''}</div>
  <textarea id="dump" data-draft="dump" rows="4" placeholder="Ex : dentiste mardi 16h, acheter des fleurs, j’ai bu 3 verres d’eau, idée : offrir un livre à Léa">${esc(U.drafts.dump||'')}</textarea>
  <div class="bar">${micBtn('dump')}<button class="btn" ${busy?'disabled':''}>${busy?'Je range…':'Ranger'}</button><span class="muted sm">${AI?'Tâches, rendez-vous, notes, eau, sommeil…':'Sépare les éléments par des virgules ou des retours à la ligne.'}</span></div>
  ${!DICT&&coarse?'<p class="hint">Astuce : touche le micro du clavier pour dicter.</p>':''}${dk()!==today()?'<p class="hint">Ce que tu ranges ici compte pour aujourd’hui, pas pour le jour affiché.</p>':''}</form>`;
}
function cardMood(){
  const k=dk(),D=day(k),past=[...Array(7)].map((_,i)=>ymd(addDays(fromYmd(k),i-6))),fl=feelList();
  return `<article class="card c-mood"><div class="ch"><h3>${ic('smile')} ${k===today()?'Mon esprit aujourd’hui':'Mon esprit ce jour-là'}</h3><div class="chr">${coachPill('calme')}<button class="ib sm" data-act="feelmgr" aria-label="Gérer mes ressentis" title="Gérer mes ressentis">${ic('gear',20)}</button></div></div>${fl.length?'':'<p class="muted">Ajoute ce que tu veux suivre chaque jour, de 1 à 5.</p>'}${fl.map(({k,n:n0})=>{const n=esc(n0);return `<div class="mood"><span class="ml" title="${n}">${n}</span><div class="dots" role="group" aria-label="${n}">${[1,2,3,4,5].map(v=>`<button class="mdot${(+D[k]||0)>=v?' on':''}" data-act="mood" data-k="${esc(k)}" data-v="${v}" aria-label="${n} : ${v} sur 5"></button>`).join('')}</div><div class="px" title="7 derniers jours">${past.map(p=>{const v=+(S.days[p]||{})[k]||0;return `<i style="opacity:${v?(.2+v*.16).toFixed(2):.08}"></i>`}).join('')}</div></div>`}).join('')}
  ${fl.length<FEEL_MAX?`<form data-form="feel" class="add"><input id="nf" data-draft="nf" maxlength="24" placeholder="Ajouter un ressenti (ex : Motivation)" autocomplete="off" value="${esc(U.drafts.nf||'')}"><button class="ib" aria-label="Ajouter le ressenti">${ic('plus')}</button></form>`:''}</article>`;
}
/* Tâches rapides du jour affiché (dk) : une tâche datée appartient à son jour. Pas faite, elle reste sur ce jour-là
   (elle compte comme pas faite dans son score) et ne passe pas au lendemain. Une tâche sans date reste dans la liste
   d'aujourd'hui jusqu'à ce qu'elle soit faite, et compte alors pour le jour où elle a été cochée. */
const laterTo=k=>{const t=today();return k<t?t:ymd(addDays(fromYmd(k),1))}; /* « Demain » : le lendemain du jour affiché, ou aujourd'hui pour un jour passé */
function cardTasks(){
  const k=dk(),t=today(),all=list('tasks');
  const open=all.filter(x=>!x.done&&(x.date===k||(!x.date&&k===t))).sort((a,b)=>(!a.date-!b.date)||(a.created||0)-(b.created||0));
  const later=all.filter(x=>!x.done&&x.date&&x.date>k).sort((a,b)=>a.date.localeCompare(b.date));
  const done=all.filter(x=>x.done&&(x.date||x.doneOn)===k);
  const lt=k<t?'Aujourd’hui':k===t?'Demain':'Jour suivant',lw=k<t?'à aujourd’hui':k===t?'à demain':'au '+fmtDay(laterTo(k));
  /* Toucher le texte d'une tâche (ou le crayon) ouvre la fenêtre pour la renommer, changer sa date ou la supprimer */
  const edit=x=>`<button class="ib sm" data-act="tedit" data-id="${esc(x.id)}" aria-label="Modifier « ${esc(x.title)} »">${ic('edit',18)}</button><button class="ib sm" data-act="tdel" data-id="${esc(x.id)}" aria-label="Supprimer « ${esc(x.title)} »">${ic('trash',18)}</button>`;
  return `<article class="card c-tasks"><div class="ch"><h3>${ic('check')} Tâches rapides</h3>${coarse&&open.length?`<span class="muted sm">Glisse : à droite fait, à gauche ${k<t?'aujourd’hui':k===t?'demain':'jour suivant'}</span>`:''}</div>
  ${open.length?open.map(x=>`<div class="task" data-id="${esc(x.id)}"><button class="cb" data-act="tdone" data-id="${esc(x.id)}" aria-label="Marquer comme fait"><span class="ck">${ic('check',14)}</span></button><span class="tt" data-act="tedit" data-id="${esc(x.id)}">${esc(x.title)}${x.date?'':'<em class="late">sans date</em>'}</span><button class="tlt" data-act="tlater" data-id="${esc(x.id)}" aria-label="Reporter « ${esc(x.title)} » ${lw}" title="Reporter ${lw}">${lt}</button>${edit(x)}</div>`).join(''):`<p class="muted" style="margin:0">${k===t?'Rien en attente. Les choses sans heure arrivent ici, par exemple « acheter des fleurs ».':'Aucune tâche à faire ce jour-là.'}</p>`}
  <form data-form="task" class="add"><input id="qt" data-draft="qt" placeholder="${k===t?'Ajouter une tâche…':'Ajouter une tâche pour ce jour-là…'}" autocomplete="off" value="${esc(U.drafts.qt||'')}"><button class="ib" aria-label="Ajouter la tâche">${ic('plus')}</button></form>
  ${later.length?`<details data-k="tlater"${U.open.tlater?' open':''}><summary>Prévues plus tard (${later.length})</summary>${later.map(x=>`<div class="task later"><span class="tt" data-act="tedit" data-id="${esc(x.id)}">${esc(x.title)}<em class="late">${esc(fmtDay(x.date))}</em></span>${edit(x)}</div>`).join('')}</details>`:''}
  ${done.length?`<details data-k="tdone"${U.open.tdone?' open':''}><summary>${k===t?'Fait aujourd’hui':'Fait ce jour-là'} (${done.length})</summary>${done.map(x=>`<div class="task done"><button class="cb" data-act="tundo" data-id="${esc(x.id)}" aria-label="Remettre à faire"><span class="ck on">${ic('check',14)}</span></button><span class="tt">${esc(x.title)}</span><button class="ib sm" data-act="tdel" data-id="${esc(x.id)}" aria-label="Supprimer">${ic('trash',18)}</button></div>`).join('')}</details>`:''}
  </article>`;
}

/* ----- Vue : Récap (route #recap, hors menu, ouverte depuis le score du Dashboard) -----
   Le mois en calendrier : chaque jour se remplit selon son score, une étoile marque les journées réussies (à partir de
   settings.goodPct, 70 % par défaut, comme les médailles). Toucher un jour ouvre une bulle avec le détail du score et quelques infos en plus. */
const dayHas=k=>{const D=S.days[k];return !!(D&&Object.keys(D).some(x=>x!=='date'&&x!=='wu'))||dayTasks(k).length>0};
const pct=v=>Math.round(v*100);
function vRecap(){
  const t=today(),m0=/^\d{4}-\d{2}$/.test(U.rcMonth||'')?U.rcMonth:t.slice(0,7);U.rcMonth=m0;
  const [y,mo]=m0.split('-').map(Number),n=new Date(y,mo,0).getDate(),off=wd(new Date(y,mo-1,1)),cur=m0===t.slice(0,7);
  const D=[...Array(n)].map((_,i)=>{const k=ymd(new Date(y,mo-1,i+1)),fut=k>t,has=!fut&&dayHas(k);return {k,i:i+1,fut,has,v:has?score(k):0}});
  const gv=goodV(),gp=cfg().goodPct,past=D.filter(d=>d.has),avg=past.length?past.reduce((a,d)=>a+d.v,0)/past.length:0,good=past.filter(d=>d.v>=gv).length;
  let best=0,run=0;for(const d of D){if(d.has&&d.v>=gv){run++;best=Math.max(best,run)}else if(!d.fut)run=0}
  const top=past.reduce((b,d)=>!b||d.v>b.v?d:b,null),an=U.rcAnim;U.rcAnim=false;
  if(U.rcSel&&!D.some(d=>d.k===U.rcSel))U.rcSel=null;
  const stat=(n,v,s)=>`<article class="card rst"><small>${n}</small><b class="dot">${v}</b><span class="muted sm">${s}</span></article>`;
  const cell=d=>{
    const cls=[d.fut?'fut':'',!d.fut&&!d.has?'none':'',d.k===t?'tdy':'',d.has&&d.v>=gv?'good':'',d.has&&d.v>=.999?'perfect':'',d.k===U.rcSel?'on':''].filter(Boolean).join(' ');
    const lab=`${dayLong(d.k)} : ${d.fut?'pas encore passé':d.has?pct(d.v)+' %':'rien de noté'}`;
    return `<button class="rday ${cls}" data-act="rcday" data-k="${d.k}" style="--p:${d.has?pct(d.v):0};--i:${d.i}${d.i===1&&off?`;grid-column-start:${off+1}`:''}" aria-label="${esc(lab)}" aria-expanded="${d.k===U.rcSel}">${d.has&&d.v>0?'<i class="rfill"></i>':''}<span class="rn">${d.i}</span><b class="rp dot">${d.has?pct(d.v)+'<small>%</small>':d.fut?'':'–'}</b>${d.has&&d.v>=gv?`<span class="rmd">${ic('star',12)}</span>`:''}</button>`;
  };
  const sel=U.rcSel?D.find(d=>d.k===U.rcSel):null;
  return `<header class="vh"><div><p class="sub"><a href="#aujourdhui" class="back">${ic('chevL',16)} Dashboard</a></p><h1>Mon récap</h1></div>
  <div class="vh-r rcnav"><button class="ib" data-act="rcmonth" data-n="-1" aria-label="Mois précédent">${ic('chevL',20)}</button><b class="rcm">${cap(MONTHS[mo-1])} ${y}</b><button class="ib" data-act="rcmonth" data-n="1" aria-label="Mois suivant">${ic('chevR',20)}</button>${cur?'':'<button class="btn ghost sm" data-act="rcmonth" data-n="0">Ce mois-ci</button>'}</div></header>
  <section class="rstats">${stat('Moyenne du mois',past.length?pct(avg)+'%':'–',past.length?`sur ${past.length} jour${past.length>1?'s':''} suivi${past.length>1?'s':''}`:'aucun jour suivi')}${stat('Journées réussies',good,`à ${gp} % ou plus <button class="lnk" data-act="goodedit">Modifier</button>`)}${stat('Meilleure série',best,best>1?'journées réussies d’affilée':'journée réussie d’affilée')}${stat('Meilleur jour',top?pct(top.v)+'%':'–',top?esc(dayLong(top.k)):'pas encore')}</section>
  <article class="card rcard"><div class="rcw"><div class="rgrid rhd">${D1.map((x,i)=>`<span title="${DAYS[i]}">${x}</span>`).join('')}</div>
  <div class="rgrid${an?' an':''}">${D.map(cell).join('')}</div>${sel?rcTip(sel):''}</div>
  <p class="muted sm rleg"><span class="rlg"><i></i>Le jour se remplit selon ton score</span><span class="rlg">${ic('star',12)} journée réussie (${gp} % ou plus)</span><span>Touche un jour pour voir le détail.</span></p></article>`;
}
/* la bulle d'un jour : détail du score, puis ce qui ne compte pas dans le score (sommeil, esprit, rendez-vous, tâches) */
function rcTip(d){
  const k=d.k,Dy=day(k),P=d.fut?[]:scoreParts(k),h=sleepH(Dy),fl=feelList().filter(f=>+Dy[f.k]>0),evs=eventsOn(k),dn=Dy.done||{},tk=dayTasks(k);
  const gv=goodV(),st=d.fut?'Ce jour n’est pas encore passé.':!d.has?'Rien de noté ce jour-là.':d.v>=.999?`${ic('star',14)} Journée parfaite !`:d.v>=gv?`${ic('star',14)} Journée réussie`:d.v>=gv*.6?'Pas mal, continue comme ça.':'Une journée plus calme.';
  const bar=v=>`<i class="rtbar"><i style="width:${pct(v)}%"></i></i>`;
  const parts=d.has?P.map(p=>`<div class="rtr"><span>${esc(p.n)}</span><b>${esc(p.t)}</b>${bar(p.v)}</div>`).join(''):'';
  const more=[
    h!=null?`<li>${ic('moon',16)}<span>Sommeil</span><b>${fmtH(h)}</b></li>`:'',

    ...bdaysOn(k).map(p=>`<li>${ic('cake',16)}<span>Anniversaire</span><b>${esc(pName(p))}</b></li>`),
    fl.length?`<li>${ic('smile',16)}<span>Esprit</span><b>${fl.map(f=>`${esc(f.n)} ${+Dy[f.k]}/5`).join(' · ')}</b></li>`:'',
    evs.length?`<li>${ic('cal',16)}<span>Rendez-vous</span><b>${evs.slice(0,3).map(e=>`${dn[e.id]?'✓ ':''}${esc(e.title)}`).join(' · ')}${evs.length>3?` · +${evs.length-3}`:''}</b></li>`:'',
    tk.length?`<li>${ic('check',16)}<span>Tâches</span><b>${tk.slice(0,4).map(x=>`${x.done?'✓':'○'} ${esc(x.title)}`).join(' · ')}${tk.length>4?` · +${tk.length-4}`:''}</b></li>`:''].join('');
  return `<div class="rtip" role="dialog" aria-label="${esc(dayLong(k))}">
  <div class="rth"><div><b>${esc(dayLong(k))}</b><small>${esc(cap(relDay(k)))}</small></div>${d.has?`<span class="rts dot">${pct(d.v)}<small>%</small></span>`:''}<button class="ib sm" data-act="rcclose" aria-label="Fermer">${ic('x',18)}</button></div>
  <p class="rst2${d.has&&d.v>=gv?' ok':''}">${st}</p>
  ${parts?`<div class="rtp">${parts}</div>`:''}
  ${more?`<ul class="rmore">${more}</ul>`:''}
  <div class="bar"><button class="btn sm" data-act="rcopen" data-k="${k}">Ouvrir ce jour dans le Dashboard ${ic('chevR',14)}</button></div></div>`;
}
/* fenêtre : à partir de quel score une journée est « réussie » (aussi dans Moi → Profil) */
function openGood(){
  const g=cfg().goodPct;
  modal(`<form data-form="goodpct"><h2>Journée réussie</h2>
  <p class="muted" style="margin-top:0">À partir de quel score du jour une journée compte comme réussie ? Ça change les médailles du Dashboard et les étoiles de ton récap, pour tous les jours.</p>
  <label>Score minimum (%)<input type="number" id="gp" min="10" max="100" step="5" inputmode="numeric" value="${g}"></label>
  <div class="chips">${[50,60,70,80,90,100].map(v=>`<button type="button" class="chip${v===g?' on':''}" data-act="gpset" data-v="${v}">${v} %</button>`).join('')}</div>
  <div class="bar"><button class="btn">Enregistrer</button><button type="button" class="btn ghost" data-act="close">Annuler</button></div></form>`);
}
/* place la bulle sous le jour touché (ou au-dessus s'il y a plus de place), sans dépasser du calendrier */
function rcPlace(){
  const w=U.view==='recap'&&view.querySelector('.rcw'),tip=w&&w.querySelector('.rtip');if(!tip)return;
  const c=w.querySelector(`.rday[data-k="${U.rcSel}"]`);if(!c){tip.remove();return}
  const W=w.clientWidth,cx=c.offsetLeft+c.offsetWidth/2,tw=tip.offsetWidth,th=tip.offsetHeight;
  const x=Math.max(0,Math.min(W-tw,cx-tw/2)),r=c.getBoundingClientRect(),mr=main.getBoundingClientRect();
  const up=r.bottom+th+12>mr.bottom&&r.top-th-12>mr.top+8;
  tip.style.left=x+'px';tip.style.top=(up?c.offsetTop-th-10:c.offsetTop+c.offsetHeight+10)+'px';
  tip.style.setProperty('--ax',Math.round(cx-x)+'px');tip.classList.toggle('up',up);
  const tr=tip.getBoundingClientRect();if(tr.bottom>mr.bottom||tr.top<mr.top)tip.scrollIntoView({block:'nearest',behavior:'smooth'});
}
addEventListener('resize',rcPlace);
/* Eau : chaque jour garde le nombre d'unités bues (D.water) et la taille de l'unité en mL (D.wu).
   Les anciens jours sans D.wu comptaient en verres. On peut ainsi passer des verres aux gorgées sans rien perdre. */
function waterU(){
  const s=cfg(),g=s.wunit==='gorgee',ml=g?s.sip:s.glass,goal=Math.max(1,Math.round(g?s.sips:s.water));
  return {g,ml,goal,goalMl:goal*ml,one:g?'gorgée':'verre',many:g?'gorgées':'verres'};
}
const waterMl=D=>(+D.water||0)*(+D.wu||cfg().glass);
const waterN=(D,u=waterU())=>Math.round(waterMl(D)/u.ml);
/* Verre d'eau : on le touche pour boire un verre (ou une gorgée). Le niveau monte en douceur (transition lancée après le rendu, voir fillGlass) */
const lvY=r=>r<=0?130:118-Math.min(1,r)*106; /* hauteur de la surface dans le verre (unités du dessin) */
function glass(r,pour){
  const shape='M14 8h72l-8 106a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6z',from=U.wlv==null?0:U.wlv;
  const wave=a=>`M-100 0q12.5 ${-a} 25 0${' t25 0'.repeat(11)}V130H-100z`;
  const spark=(x,y,k)=>`<path class="spk" style="--k:${k}" d="M${x} ${y-7}q1 6 7 7q-6 1-7 7q-1-6-7-7q6-1 7-7z"/>`;
  return `<svg class="glass" viewBox="0 0 100 124" aria-hidden="true"><defs><clipPath id="gc"><path d="${shape}"/></clipPath><linearGradient id="gw" gradientUnits="userSpaceOnUse" x1="0" y1="-4" x2="0" y2="104"><stop offset="0" style="stop-color:var(--lq1);stop-opacity:.97"/><stop offset="1" style="stop-color:var(--lq2);stop-opacity:.92"/></linearGradient><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient></defs>
  <path d="${shape}" fill="url(#gg)"/>
  <g clip-path="url(#gc)"><g class="liq" data-to="${Math.min(1,r)}" style="transform:translateY(${lvY(from)}px)"><g class="wvs"><path class="wv wvb" d="${wave(3.2)}"/><path class="wv wvf" d="${wave(2.4)}" fill="url(#gw)"/></g>
  <circle class="bub" cx="34" cy="70" r="2.2" style="--d:0s"/><circle class="bub" cx="58" cy="80" r="1.6" style="--d:1.1s"/><circle class="bub" cx="70" cy="66" r="2.6" style="--d:2.2s"/>
  <ellipse class="rip" cx="50" cy="0" rx="22" ry="3.5"/><circle class="spl" cx="50" cy="0" r="2.2" style="--x:-12px"/><circle class="spl" cx="50" cy="0" r="1.8" style="--x:3px"/><circle class="spl" cx="50" cy="0" r="2" style="--x:14px"/></g></g>
  <path d="${shape}" fill="none" stroke="rgb(var(--fg))" stroke-opacity=".85" stroke-width="2.5"/><path d="M23 17l6 88" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"/>
  ${pour?`<path class="drop" style="--dy:${(Math.min(lvY(from),116)-4).toFixed(1)}px" d="M50 -16c4 6 6.5 9.5 6.5 12.5a6.5 6.5 0 0 1-13 0c0-3 2.5-6.5 6.5-12.5z"/>`:''}
  ${pour==='full'?[[6,30,0],[94,24,1],[2,78,2],[98,70,3],[24,-6,4],[78,-4,5]].map(([x,y,k])=>spark(x,y,k)).join(''):''}</svg>`;
}
/* Après chaque rendu : on fait monter (ou descendre) l'eau depuis le niveau affiché juste avant */
function fillGlass(){
  const lq=view.querySelector('.liq[data-to]');
  if(lq){const to=+lq.dataset.to;if(U.wlv!==to){lq.getBoundingClientRect();lq.style.transform=`translateY(${lvY(to)}px)`}U.wlv=to}
  U.pour=null;
}
function cardWater(){
  const s=cfg(),u=waterU(),D=day(dk()),n=waterN(D,u),g=u.goal,ml=waterMl(D),full=ml>=u.goalMl,bottle=Math.max(1,Math.round(500/u.ml)),cup=Math.max(1,Math.round(s.glass/u.ml));
  const segs=g<=20?[...Array(g)].map((_,i)=>i<n):[...Array(10)].map((_,i)=>(i+1)/10<=ml/u.goalMl+1e-9);
  return `<article class="card c-water"><div class="ch"><h3>${ic('drop')} Eau</h3>${coachPill('alim')}</div>
  <div class="water"><button class="wbtn${U.pour?' pour':''}${full?' full':''}" data-act="water" data-n="1" aria-label="Boire ${u.g?'une gorgée':'un verre'} d’eau (${n} sur ${g})">${glass(ml/u.goalMl,U.pour)}${U.pour?`<span class="plus1" aria-hidden="true">+${U.pourN||1}</span>`:''}</button>
  <div><p class="big"><span class="dot num">${n}</span><span>sur ${g} ${u.many}</span></p><p class="muted sm" style="margin:2px 0 0">${full?'Objectif atteint, bravo !':`${fmtL(ml/1000)} sur ${fmtL(u.goalMl/1000)}`}</p>
  <div class="segs">${segs.map(on=>`<i class="${on?'on':''}"></i>`).join('')}</div>
  <div class="btns">${u.g?`<button class="btn sm ghost" data-act="water" data-n="${cup}">${ic('plus',16)} verre</button>`:''}<button class="btn sm ghost" data-act="water" data-n="${bottle}">${ic('plus',16)} bouteille 0,5 L</button><button class="ib" data-act="water" data-n="-1" aria-label="Enlever ${u.g?'une gorgée':'un verre'}">${ic('undo',18)}</button></div>
  <p class="muted sm" style="margin:8px 0 0">Touche le verre pour boire ${u.g?'une gorgée':'un verre'}.</p></div></div></article>`;
}
function sleepH(D){
  if(!isHm(D.bed)||!isHm(D.wake))return null;
  const m=t=>{const[h,mm]=t.split(':').map(Number);return h*60+mm};
  let d=m(D.wake)-m(D.bed);if(d<=0)d+=1440;return d/60;
}
function cardRead(){
  const s=cfg(),p=+day(dk()).pages||0,r=Math.min(1,p/s.pages),rd=reading(),bk=rd[0]||null;
  return `<article class="card c-read"><div class="ch"><h3>${ic('book')} Lecture</h3><span class="pill">${p>=s.pages?ic('check',14)+' Objectif atteint':'Objectif '+s.pages+' pages'}</span></div>
  <div class="read"><button class="ib lg" data-hold="-1" aria-label="Une page de moins">${ic('minus')}</button><div class="rv"><span class="dot num" id="rv">${p}</span><small>pages ${dk()===today()?'aujourd’hui':'ce jour-là'}</small></div><button class="ib lg" data-hold="1" aria-label="Une page de plus">${ic('plus')}</button></div>
  <div class="prog"><i id="rp" style="width:${(r*100).toFixed(1)}%"></i></div>
  ${bk?`<div class="bkc"><i class="spine sm" style="--c:${bookCol(bk.title)}"></i><div class="bkc-t">${rd.length>1?`<select data-chg="curbk" aria-label="Livre en cours">${rd.map(b=>`<option value="${esc(b.id)}"${b.id===bk.id?' selected':''}>${esc(b.title)}</option>`).join('')}</select>`:`<b>${esc(bk.title)}</b>`}<small id="rbk">${bkPageTxt(bk)}</small></div>${bk.pages&&bk.page>=bk.pages?`<button class="btn sm" data-act="bkdone" data-id="${esc(bk.id)}">${ic('check',16)} Fini !</button>`:''}</div>`:''}
  <div class="rbar"><a class="btn ghost sm" href="#livres">${ic('book',16)} Mes livres</a><span class="muted sm">${bk?'Les pages s’ajoutent aussi à ce livre':'Maintiens + pour aller plus vite'}</span></div></article>`;
}
function cardSupps(){
  const s=cfg(),tk=day(dk()).supps||{};
  return `<article class="card c-supps"><div class="ch"><h3>${ic('pill')} Médicaments</h3>${s.supps.length?`<span class="muted sm">${s.supps.filter(x=>tk[x]).length} sur ${s.supps.length}</span>`:''}</div>
  ${s.supps.length?`<div class="chips" style="margin:0">${s.supps.map((x,i)=>`<button class="chip${tk[x]?' on':''}" data-act="supp" data-i="${i}" aria-pressed="${!!tk[x]}">${tk[x]?ic('check',16):ic('pill',16)} ${esc(x)}</button>`).join('')}</div>`:`<p class="muted" style="margin:0">Ajoute tes médicaments dans <a href="#moi">Moi</a>.</p>`}</article>`;
}
function cardCounters(){
  const cs=countersList();
  return `<article class="card c-counters"><div class="ch"><h3>${ic('flame')} Jours sans</h3><a class="pill" href="#objectifs">Gérer</a></div>
  ${cs.length?cs.map(c=>{const n=daysSince(c.start),nx=MILES.find(m=>m>n);return `<div class="ctr"><span class="dot num">${n}</span><div class="ci"><b>${esc(c.title)}</b><small>${n>1?'jours':'jour'}${nx?` · prochaine médaille à ${nx} j`:' · toutes les médailles'}</small><div class="miles" title="Médailles : 1, 3, 7, 14, 30 et 90 jours">${MILES.slice(0,6).map(m=>`<i class="${n>=m?'on':''}"></i>`).join('')}</div></div><button class="ib sm" data-act="ctrreset" data-id="${esc(c.id)}" aria-label="Repartir à zéro">${ic('undo',18)}</button></div>`}).join(''):`<p class="muted" style="margin:0">Ajoute un compteur (sans sucre, sans tabac…) dans <a href="#objectifs">Objectifs</a>.</p>`}</article>`;
}
function habitCards(){
  const k=dk(),D=day(k),ck=D.checks||{},gl=goalsList(),wk=weekKeys(k);let out='';
  for(const a of AREAS){
    const gs=gl.filter(g=>g.area===a.k&&g.daily);if(!gs.length||!vis('h-'+a.k))continue;
    const n=gs.filter(g=>ck[g.id]).length;
    out+=`<article class="card c-habit c-h-${a.k}"><div class="ch"><h3>${ic(a.ic)} ${esc(a.n)}</h3><div class="chr"><span class="pill">${n===gs.length?ic('check',14)+(k===today()?' Fait pour aujourd’hui':' Fait ce jour-là'):ic('trend',14)+` ${n} sur ${gs.length}`}</span><a class="ib sm" href="#objectifs" aria-label="Gérer les habitudes ${esc(a.n)} (page Objectifs)" title="Gérer dans Objectifs">${ic('edit',18)}</a></div></div>${gs.map(g=>`<button class="row${ck[g.id]?' done':''}" data-act="habit" data-id="${esc(g.id)}" aria-pressed="${!!ck[g.id]}"><span class="ck${ck[g.id]?' on':''}">${ic('check',14)}</span><span class="tt">${esc(g.title)}</span></button>`).join('')}</article>`;
  }
  /* « Cette semaine » : objectifs par semaine, puis ceux par mois ; chacun rappelle son domaine (Corps, Évolution…) */
  const wg=gl.filter(g=>!g.daily),ws=wg.filter(g=>gFreq(g)==='semaine'),ms=wg.filter(g=>gFreq(g)==='mois');
  const mk=k.slice(0,7),md=Object.keys(S.days).filter(x=>x.startsWith(mk));
  const wrow=g=>{const c=(gFreq(g)==='mois'?md:wk).filter(x=>((S.days[x]||{}).checks||{})[g.id]).length,a=AREA[g.area]||{};
    return `<button class="row" data-act="habit" data-id="${esc(g.id)}" aria-pressed="${!!ck[g.id]}"><span class="ck${ck[g.id]?' on':''}">${ic('check',14)}</span><span class="tt">${esc(g.title)}<small class="gar">${ic(a.ic||'target',13)}${esc(a.n||'')}</small></span><span class="cnt">${c} fois</span></button>`};
  if(wg.length&&vis('h-semaine'))out+=`<article class="card c-week"><div class="ch"><h3>${ic('target')} Cette semaine</h3><div class="chr"><span class="muted sm">Coche le jour où c’est fait</span><a class="ib sm" href="#objectifs" aria-label="Gérer les objectifs de la semaine et du mois (page Objectifs)" title="Gérer dans Objectifs">${ic('edit',18)}</a></div></div>${ws.map(wrow).join('')}${ms.length?`<p class="gsub">Ce mois-ci · ${MONTHS[fromYmd(k).getMonth()]}</p>${ms.map(wrow).join('')}`:''}</article>`;
  return out;
}

/* ----- Événements ----- */
function eventsOn(k){
  const w=wd(fromYmd(k));
  return list('events').filter(e=>{
    if(arr(e.skip).includes(k))return false;
    if(arr(e.days).length)return e.days.includes(w)&&(!e.date||e.date<=k);
    return e.date===k;
  }).map(e=>({...e,title:String(e.title||''),allDay:!!e.allDay,time:e.allDay?'':isHm(e.time)?e.time:'09:00'})).sort((a,b)=>(b.allDay-a.allDay)||a.time.localeCompare(b.time));
}
function lay(evs){
  evs.sort((a,b)=>a.s-b.s||b.e-a.e);
  const clusters=[];let cur=null,end=-1;
  for(const e of evs){if(e.s>=end){cur=[];clusters.push(cur)}cur.push(e);end=Math.max(end,e.e)}
  for(const c of clusters){const lanes=[];for(const e of c){let i=lanes.findIndex(l=>l<=e.s);if(i<0){i=lanes.length;lanes.push(0)}lanes[i]=e.e;e.lane=i}for(const e of c)e.n=lanes.length}
  return evs;
}

/* ----- Vue : Ma semaine ----- */
function vWeek(){
  const m=addDays(monday(new Date()),U.week*7),e=addDays(m,6),t=today(),now=new Date(),nm=now.getHours()*60+now.getMinutes();
  const range=m.getMonth()===e.getMonth()?`${m.getDate()} – ${e.getDate()} ${MSHORT[e.getMonth()]}`:`${m.getDate()} ${MSHORT[m.getMonth()]} – ${e.getDate()} ${MSHORT[e.getMonth()]}`;
  const lbl=U.week===0?'Cette semaine':U.week===1?'La semaine prochaine':U.week===-1?'La semaine dernière':`Semaine du ${m.getDate()} ${MONTHS[m.getMonth()]} ${m.getFullYear()}`;
  const ex=['dentiste mardi 16h30','pilates tous les lundis et mercredis 8h','Noël 25 décembre toute la journée','call équipe jeudi 11h'];
  const keep=x=>!U.filters.length||U.filters.includes(catOf(x.cat)?x.cat:'');
  const wkDays=[...Array(7)].map((_,i)=>{const k=ymd(addDays(m,i));return {k,all:eventsOn(k).filter(keep),tk:list('tasks').filter(x=>!x.done&&x.date===k)}});
  /* hauteur de la ligne « journée » : 2 à 4 lignes selon le jour le plus chargé */
  const adRows=Math.max(2,Math.min(4,...wkDays.map(w=>w.all.filter(x=>x.allDay).length+w.tk.length+(U.ghost&&U.ghost.allDay&&U.ghost.k===w.k?1:0))));
  const hrs=[...Array(H1-H0)].map((_,i)=>`<span>${pad(H0+i)}</span>`).join('');
  const cols=[...Array(7)].map((_,i)=>{
    const d=addDays(m,i),k=ymd(d),done=day(k).done||{},W=wkDays[i];
    const evs=lay(W.all.filter(x=>!x.allDay).map(x=>{const[hh,mm]=x.time.split(':').map(Number),s=hh*60+mm;return {...x,s,e:s+Math.max(15,+x.dur||60)}}));
    return `<div class="dcol${k===t?' today':''}"><div class="dh"><span>${D3[i]}</span><b class="dot">${d.getDate()}</b></div>
    <div class="ad" data-act="slotday" data-d="${k}">${allDayRow(W,done,adRows)}</div>
    <div class="db" data-act="slot" data-d="${k}">${evs.map(x=>{const top=Math.min(H1-H0-.5,Math.max(0,(x.s-H0*60)/60)),hg=Math.max(.5,Math.min((x.e-x.s)/60,H1-H0-top));return `<button class="ev${done[x.id]?' done':''}${U.sel===x.id?' sel':''}" data-act="evedit" data-id="${esc(x.id)}" data-d="${k}" style="top:calc(${top.toFixed(3)} * var(--rh));height:calc(${hg.toFixed(3)} * var(--rh) - 3px);left:calc(${(x.lane/x.n*100).toFixed(2)}% + 2px);width:calc(${(100/x.n).toFixed(2)}% - 4px);--c:${evc(x)}"><b>${esc(x.title)}</b><span>${esc(x.time)} – ${hmOf(x.e)}${arr(x.days).length?' · chaque sem.':''}</span></button>`}).join('')}${ghostBlock(k)}${k===t&&nm>=H0*60&&nm<H1*60?`<i class="now" style="top:calc(${((nm-H0*60)/60).toFixed(3)} * var(--rh))"></i>`:''}</div></div>`;
  }).join('');
  return `<header class="vh"><div><p class="sub">${esc(lbl)}</p><h1>Ma semaine</h1></div><div class="wnav"><button class="ib" data-act="wk" data-n="-1" aria-label="Semaine précédente">${ic('chevL')}</button><b>${range}</b><button class="ib" data-act="wk" data-n="1" aria-label="Semaine suivante">${ic('chevR')}</button>${U.week?'<button class="btn ghost sm" data-act="wk" data-n="0">Aujourd’hui</button>':''}<button class="btn sm" data-act="evnew">${ic('plus',18)} Événement</button></div></header>
  <form data-form="wk" class="card wkadd"><div class="add" style="margin:0"><input id="wk" data-draft="wk" placeholder="Écris : dentiste mardi 16h" autocomplete="off" value="${esc(U.drafts.wk||'')}">${micBtn('wk')}<button class="btn" ${busy?'disabled':''}>${busy?'…':'Ajouter'}</button></div><div class="chips">${ex.map(x=>`<button type="button" class="chip" data-act="wkex" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div></form>
  <div class="chips filt">${[...catsList(),{k:'',n:'Sans catégorie'}].map(c=>{const on=U.filters.includes(c.k);return `<span class="chip cchip${on?' on':''}"><button class="cf" data-act="filt" data-k="${esc(c.k)}" aria-pressed="${on}" title="Afficher seulement ${esc(c.n)}"><i class="cat${c.k?'':' nocat'}" style="--c:${c.c||'transparent'}"></i>${esc(c.n)}</button>${c.k?`<button class="x" data-act="catedit" data-k="${esc(c.k)}" aria-label="Modifier la catégorie ${esc(c.n)}">${ic('edit',15)}</button>`:''}</span>`}).join('')}<button class="chip addc" data-act="catnew" aria-label="Ajouter une catégorie" title="Ajouter une catégorie">${ic('plus',18)}</button></div>
  <article class="card wkcard"><div class="wk"><div class="wkg" style="--n:${H1-H0};--adr:${adRows}"><div class="hc">${hrs}</div>${cols}</div></div></article>`;
}
/* Aperçu « à la Google Agenda » : bloc du futur événement dans la grille pendant qu'on le crée */
const hmOf=m=>`${pad(Math.floor(m/60)%24)}:${pad(m%60)}`;
const hm2m=t=>{const [h,m]=String(t).split(':').map(Number);return h*60+m};
/* Durées proposées à côté de l'intervalle « De … À … » ; un intervalle qui ne correspond à aucune devient « Personnalisé » */
const DURS=[15,30,45,60,90,120,180,240];
const fmtDur=v=>v<60?v+' min':Math.floor(v/60)+' h'+(v%60?' '+pad(v%60):'');
const durOpts=d=>DURS.map(v=>`<option value="${v}"${v===d?' selected':''}>${fmtDur(v)}</option>`).join('')+`<option value="x"${DURS.includes(d)?'':' selected'}>Personnalisé${DURS.includes(d)?'':' · '+fmtDur(d)}</option>`;
/* Garde « De », « À » et « Durée » d'accord : changer le début décale la fin, changer la fin ou la durée recalcule l'autre */
function evTimes(src){
  const h=$('#ev-h'),e=$('#ev-e'),m=$('#ev-m');if(!h||!e||!m||!isHm(h.value))return;
  const s=hm2m(h.value);
  if(src==='ev-m'){if(m.value==='x'){e.focus();return}e.value=hmOf(s+ +m.value)}
  else if(src==='ev-h')e.value=hmOf(s+(U.evDur||60));
  if(!isHm(e.value))return;
  let d=hm2m(e.value)-s;if(d<=0)d+=1440;U.evDur=d;
  const x=m.querySelector('option[value=x]');
  if(DURS.includes(d)){m.value=String(d);x.textContent='Personnalisé'}else{m.value='x';x.textContent='Personnalisé · '+fmtDur(d)}
}
/* Choix d'une couleur : pastilles toutes prêtes + curseur de teinte. Toucher une pastille place le curseur au bon endroit */
function colorPick(id,cur,none){
  const on=isCol(cur)?cur.toLowerCase():'';
  return `<div class="cpk"><input type="hidden" id="${id}" value="${on}"><div class="cpk-sw">${none?`<button type="button" class="swb none${on?'':' on'}" data-act="cpk" data-for="${id}" data-v="" aria-label="${esc(none)}" title="${esc(none)}" aria-pressed="${!on}"></button>`:''}${HUES.map(([h,n])=>{const c=hueHex(h);return `<button type="button" class="swb${on===c?' on':''}" style="--c:${c}" data-act="cpk" data-for="${id}" data-h="${h}" aria-label="${n}" title="${n}" aria-pressed="${on===c}"></button>`}).join('')}</div>
  <div class="cpk-row"><i class="cpk-cur" style="--pick:${on||NOCOL}"></i><input type="range" class="hue" min="0" max="359" step="1" value="${on?hueOf(on):HUES[0][0]}" data-hue="${id}" aria-label="Choisir une autre teinte"></div></div>`;
}
function setCol(id,c,h){
  const i=document.getElementById(id);if(!i)return;i.value=c;
  const box=i.closest('.cpk');
  box.querySelectorAll('.swb').forEach(b=>{const m=b.dataset.v===''?c==='':hueHex(+b.dataset.h)===c;b.classList.toggle('on',m);b.setAttribute('aria-pressed',m)});
  const r=box.querySelector('.hue');if(r&&h!=null)r.value=h;
  const cur=box.querySelector('.cpk-cur');if(cur)cur.style.setProperty('--pick',c||NOCOL);
  if(U.ghost&&id==='ev-col')syncGhost();
}
/* Place d'un bloc (début s et fin e en minutes) dans une colonne qui va de h0 à h1 heures */
function vbox(s,e,h0=H0,h1=H1){
  const top=Math.min(h1-h0-.5,Math.max(0,(s-h0*60)/60)),hg=Math.max(.5,Math.min((e-s)/60,h1-h0-top));
  return `top:calc(${top.toFixed(3)} * var(--rh));height:calc(${hg.toFixed(3)} * var(--rh) - 3px)`;
}
function ghostBlock(k,h0=H0,h1=H1){
  const g=U.ghost;if(!g||g.allDay||g.k!==k||!isHm(g.time))return '';
  const [hh,mm]=g.time.split(':').map(Number),s=hh*60+mm,e=s+Math.max(15,+g.dur||60);
  return `<div class="ev ghost" aria-hidden="true" style="${vbox(s,e,h0,h1)};--c:${evc(g)}"><b>${esc(g.title||'(Sans titre)')}</b><span>${g.time} – ${hmOf(e)}</span></div>`;
}
/* Ligne « journée » d'un jour : événements sur toute la journée puis tâches datées */
function allDayRow(W,done,rows){
  const g=U.ghost;
  const bds=bdaysOn(W.k);
  const items=[
    ...bds.map(p=>bdChip(p,W.k)),
    ...(g&&g.allDay&&g.k===W.k?[`<span class="ade ghost" style="--c:${evc(g)}">${esc(g.title||'(Sans titre)')}</span>`]:[]),
    ...W.all.filter(x=>x.allDay).map(x=>`<button class="ade${done[x.id]?' done':''}${U.sel===x.id?' sel':''}" data-act="evedit" data-id="${esc(x.id)}" data-d="${W.k}" style="--c:${evc(x)}" title="${esc(x.title)}">${esc(x.title)}</button>`),
    ...W.tk.map(x=>`<span class="adt" data-act="tedit" data-id="${esc(x.id)}" title="Tâche : ${esc(x.title)} (touche pour la modifier)">${esc(x.title)}</span>`)];
  if(items.length<=rows)return items.join('');
  const names=[...bds.map(p=>'Anniversaire de '+pName(p)),...W.all.filter(x=>x.allDay).map(x=>x.title),...W.tk.map(x=>x.title)].join(', ');
  return items.slice(0,rows-1).join('')+`<span class="adt" data-act="noop" title="${esc(names)}">+${items.length-rows+1}</span>`;
}
/* Créneau sous le doigt ou la souris : moitié haute d'une case = heure pile, moitié basse = et demie */
const dbH=db=>[db.dataset.h0?+db.dataset.h0:H0,db.dataset.h1?+db.dataset.h1:H1]; /* heures de début et de fin d'une colonne (l'agenda du jour a sa propre plage) */
function slotMin(db,y){const r=db.getBoundingClientRect(),[h0,h1]=dbH(db),n=(h1-h0)*2;return h0*60+30*Math.max(0,Math.min(n-1,Math.floor((y-r.top)/r.height*n)))}
/* La fenêtre s'ouvre du côté opposé au jour choisi, pour laisser voir le bloc */
function evSide(k){
  if(U.view==='aujourdhui')return k===dk()&&agendaOn()?'peek side-r':''; /* l'agenda du jour est à gauche : la fenêtre s'ouvre à droite */
  if(U.view!=='semaine'||!isYmd(k))return '';
  const i=Math.round((fromYmd(k)-addDays(monday(new Date()),U.week*7))/864e5);
  return i<0||i>6?'peek':i<=2?'peek side-r':'peek side-l';
}
function syncGhost(){
  if(!U.ghost)return;
  const v=id=>{const e=document.getElementById(id);return e?e.value:''};
  const d=v('ev-d'),h=v('ev-h');
  U.ghost={k:isYmd(d)?d:U.ghost.k,time:isHm(h)?h:U.ghost.time,dur:U.evDur||60,cat:v('ev-c'),color:v('ev-col'),title:v('ev-t').trim(),allDay:!!U.ev.allDay};
  if(U.view==='semaine'&&isYmd(d)){U.week=Math.round((monday(fromYmd(d))-monday(new Date()))/(7*864e5));$('#modal').className='modal '+evSide(d)}
  paint();
}
function openEv(id,k,time,allDay){
  const x=id?S.events[id]:null;if(id&&!x)return;
  U.ev={id,k,days:[...arr(x&&x.days)],allDay:x?!!x.allDay:!!allDay};
  U.sel=id||null;
  const cat=x&&catOf(x.cat)?x.cat:'',col=x&&isCol(x.color)?x.color.toLowerCase():'',start=(x&&isHm(x.time)&&x.time)||(isHm(time)?time:'09:00'),dur=Math.max(15,+(x&&x.dur)||60);
  U.evDur=dur;
  U.ghost=id?null:{k:k||today(),time:start,dur,cat,color:col,title:'',allDay:U.ev.allDay};
  modal(`<form data-form="ev"><h2>${id?'Modifier l’événement':'Nouvel événement'}</h2>
  <label>Titre<input id="ev-t" required autocomplete="off" placeholder="Ex : Pilates"></label>
  <button type="button" class="row${U.ev.allDay?' on':''}" data-act="evallday" aria-pressed="${U.ev.allDay}"><span class="tt">Toute la journée</span><span class="sw" aria-hidden="true"></span></button>
  <div class="two"><label>Date<input type="date" id="ev-d" required value="${esc((x&&isYmd(x.date)&&x.date)||k||today())}"></label><label>Catégorie<select id="ev-c"><option value="">Sans catégorie</option>${catsList().map(c=>`<option value="${esc(c.k)}"${cat===c.k?' selected':''}>${esc(c.n)}</option>`).join('')}</select></label></div>
  <fieldset id="ev-colr"${cat?' hidden':''}><legend>Couleur</legend>${colorPick('ev-col',col,'Blanc (par défaut)')}</fieldset>
  <div class="tri" id="ev-tr"${U.ev.allDay?' hidden':''}><label>De<input type="time" id="ev-h" value="${esc(start)}"></label><label>À<input type="time" id="ev-e" value="${hmOf(hm2m(start)+dur)}"></label><label>Durée<select id="ev-m">${durOpts(dur)}</select></label></div>
  <fieldset><legend>Répéter chaque semaine le…</legend><div class="wdays">${D3.map((d,i)=>`<button type="button" class="wd${U.ev.days.includes(i)?' on':''}" data-act="evday" data-i="${i}" aria-pressed="${U.ev.days.includes(i)}">${d}</button>`).join('')}</div></fieldset>
  <div class="bar"><button class="btn">Enregistrer</button>${id&&arr(x.days).length&&k?`<button type="button" class="btn ghost" data-act="evskip">Annuler le ${esc(fmtDay(k))} seulement</button>`:''}${id?'<button type="button" class="btn ghost" data-act="evdel">Supprimer</button>':''}<button type="button" class="btn ghost" data-act="close">Fermer</button></div></form>`,evSide(k));
  $('#ev-t').value=(x&&String(x.title||''))||'';
  paint();
}

/* ----- Fenêtre : catégorie de l'agenda (nom et couleur), ajout, modification ou suppression ----- */
function openCat(k){
  const c=k?catOf(k):null;if(k&&!c)return;U.catK=c?k:null;
  const def=hueHex(HUES[(catsList().length*5+3)%HUES.length][0]);
  modal(`<form data-form="cat"><h2>${c?'Modifier la catégorie':'Nouvelle catégorie'}</h2>
  <label>Nom<input id="cat-n" required maxlength="24" autocomplete="off" placeholder="Ex : Études"></label>
  <fieldset><legend>Couleur</legend>${colorPick('cat-c',c?c.c:def)}</fieldset>
  ${c?'<p class="muted sm">Si tu la supprimes, ses événements passent en « Sans catégorie » et gardent sa couleur.</p>':''}
  <div class="bar"><button class="btn">Enregistrer</button>${c?'<button type="button" class="btn ghost" data-act="catdel">Supprimer</button>':''}<button type="button" class="btn ghost" data-act="close">Fermer</button></div></form>`);
  $('#cat-n').value=c?c.n:'';
}

/* ----- Ressentis de « Mon esprit aujourd'hui » -----
   settings.feel = [{k, n}] (si absent : énergie, concentration, stress). La note du jour (1 à 5) est gardée dans la journée sous la clé k. */
const FEEL_MAX=10;
function feelList(){const v=(S.meta.settings||{}).feel;return Array.isArray(v)?v.filter(f=>f&&typeof f.k==='string'&&/^[\w-]{1,40}$/.test(f.k)&&typeof f.n==='string'&&f.n.trim()):MOODS.map(([k,n])=>({k,n}))}
function feelEditor(id){
  const fl=feelList();
  return `<div class="feeled">${fl.map(f=>`<div class="frow"><input value="${esc(f.n)}" maxlength="24" aria-label="Nom du ressenti" data-chg="feelname" data-k="${esc(f.k)}"><button type="button" class="ib sm" data-act="feeldel" data-k="${esc(f.k)}" aria-label="Supprimer ${esc(f.n)}">${ic('trash',18)}</button></div>`).join('')||'<p class="muted sm">Aucun ressenti pour l’instant.</p>'}</div>
  ${fl.length<FEEL_MAX?`<form data-form="feel" class="add"><input id="${id}" data-draft="${id}" maxlength="24" placeholder="Ajouter un ressenti (ex : Motivation)" autocomplete="off" value="${esc(U.drafts[id]||'')}"><button class="ib" aria-label="Ajouter le ressenti">${ic('plus')}</button></form>`:`<p class="muted sm">${FEEL_MAX} ressentis au maximum.</p>`}`;
}
function openFeel(focusAdd){
  modal(`<div class="feelm"><h2>Mes ressentis</h2><p class="muted sm">Chaque jour, tu les notes de 1 à 5 dans « Mon esprit aujourd’hui ». Touche un nom pour le changer.</p>${feelEditor('nf-m')}<div class="bar"><button type="button" class="btn" data-act="close">Terminé</button></div></div>`);
  const f=focusAdd?$('#nf-m'):$('.feelm .bar .btn');if(f)f.focus(); /* pas de clavier qui surgit à l'ouverture */
}
const refreshFeel=focusAdd=>{if(!$('#modal').hidden&&$('#modal .feelm'))openFeel(focusAdd)};

/* ----- Livres (page « Mes livres », ouverte depuis la carte Lecture) -----
   books/{id} : {title, author, pages (total), page (où j'en suis), status 'lire' | 'cours' | 'lu', start, end, rating (0 à 5), note, created, updated}
   Les pages ajoutées dans la carte Lecture avancent aussi le livre en cours (le dernier touché s'il y en a plusieurs). */
const BST=[['cours','En cours'],['lire','À lire'],['lu','Lu']];
function booksList(){return list('books').map(b=>({...b,title:String(b.title||'').slice(0,120),author:String(b.author||'').slice(0,80),pages:Math.max(0,Math.round(+b.pages||0)),page:Math.max(0,Math.round(+b.page||0)),status:['lire','cours','lu'].includes(b.status)?b.status:'lire',rating:clamp(Math.round(+b.rating||0),0,5)}))}
const reading=()=>booksList().filter(b=>b.status==='cours').sort((a,b)=>(b.updated||0)-(a.updated||0));
const curBook=()=>reading()[0]||null;
const bookCol=t=>{let h=7;for(const ch of String(t))h=(h*31+ch.charCodeAt(0))%360;return hueHex(h)};
const bookPct=b=>b.pages?Math.min(1,b.page/b.pages):0;
const bkPageTxt=b=>b.pages?`Page ${b.page} sur ${b.pages} · ${Math.round(bookPct(b)*100)} %`:`Page ${b.page}`;
const stars=n=>`<span class="stars" role="img" aria-label="${n} sur 5">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'on':''}">${ic('star',15)}</i>`).join('')}</span>`;
function bookCard(b){
  const p=bookPct(b);
  return `<article class="card bk"><div class="bk-in"><i class="spine" style="--c:${bookCol(b.title)}"></i><div class="bk-t" data-act="bkedit" data-id="${esc(b.id)}" role="button" tabindex="0"><b>${esc(b.title)}</b><small>${esc(b.author||'Auteur inconnu')}</small></div><button class="ib sm" data-act="bkedit" data-id="${esc(b.id)}" aria-label="Modifier « ${esc(b.title)} »">${ic('edit',18)}</button></div>
  <div class="prog"><i style="width:${(p*100).toFixed(1)}%"></i></div>
  <div class="bk-f"><span class="muted sm">${bkPageTxt(b)}${isYmd(b.start)?` · commencé le ${esc(fmtDay(b.start))}`:''}</span><button class="btn sm" data-act="bkdone" data-id="${esc(b.id)}">${ic('check',16)} Je l’ai fini</button></div></article>`;
}
function bookRow(b){
  const sub=[b.author,b.status==='lu'&&isYmd(b.end)?'fini le '+fmtDay(b.end):'',b.status==='lire'&&b.pages?b.pages+' pages':''].filter(Boolean).join(' · ');
  return `<div class="bkr"><i class="spine sm" style="--c:${bookCol(b.title)}"></i><div class="gt" data-act="bkedit" data-id="${esc(b.id)}" role="button" tabindex="0"><b>${esc(b.title)}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>${b.status==='lu'?(b.rating?stars(b.rating):''):`<button class="btn ghost sm" data-act="bkstart" data-id="${esc(b.id)}">Commencer</button>`}<button class="ib sm" data-act="bkedit" data-id="${esc(b.id)}" aria-label="Modifier « ${esc(b.title)} »">${ic('edit',18)}</button></div>`;
}
function vBooks(){
  const s=cfg(),B=booksList(),y=String(new Date().getFullYear());
  const cur=reading(),todo=B.filter(b=>b.status==='lire').sort((a,b)=>(a.created||0)-(b.created||0));
  const done=B.filter(b=>b.status==='lu').sort((a,b)=>String(b.end||'').localeCompare(String(a.end||''))||(b.updated||0)-(a.updated||0));
  const nY=done.filter(b=>String(b.end||'').startsWith(y)).length,goal=Math.max(1,Math.round(s.booksGoal));
  const pY=Object.values(S.days).filter(D=>D&&String(D.date||'').startsWith(y)).reduce((t,D)=>t+(+D.pages||0),0);
  const p30=[...Array(30)].reduce((t,_,i)=>t+(+day(ymd(addDays(new Date(),-i))).pages||0),0);
  return `<header class="vh"><div><p class="sub"><a href="#aujourdhui" class="back">${ic('chevL',16)} Dashboard</a></p><h1>Mes livres</h1></div><button class="btn" data-act="bknew">${ic('plus',18)} Ajouter un livre</button></header>
  <section class="top"><div class="stack">
  ${cur.length?cur.map(bookCard).join(''):`<article class="card"><div class="ch"><h3>${ic('book')} En cours</h3></div><p class="muted" style="margin:0">Aucun livre en cours. Ajoute celui que tu lis, ou touche « Commencer » sur un livre de ta liste.</p></article>`}
  <article class="card"><div class="ch"><h3>${ic('target')} À lire</h3>${todo.length?`<span class="muted sm">${todo.length}</span>`:''}</div>${todo.length?todo.map(bookRow).join(''):'<p class="muted" style="margin:0">Ta liste d’envies : ajoute les livres que tu veux lire.</p>'}</article>
  </div><div class="stack">
  <article class="card"><div class="ch"><h3>${ic('trend')} Mon année ${y}</h3></div>
  <div class="bkstat"><span class="dot num">${nY}</span><div><b>livre${nY>1?'s':''} lu${nY>1?'s':''} sur ${goal}</b><div class="prog"><i style="width:${Math.min(100,nY/goal*100).toFixed(1)}%"></i></div></div></div>
  <p class="muted sm">${pY} page${pY>1?'s':''} lue${pY>1?'s':''} cette année · ${Math.round(p30/30)} par jour en moyenne sur 30 jours</p>
  <label>Objectif de l’année (livres)<input type="number" min="1" max="365" inputmode="numeric" id="me-bg" data-chg="setf" data-f="booksGoal" value="${goal}"></label></article>
  <article class="card"><div class="ch"><h3>${ic('check')} Lus</h3>${done.length?`<span class="muted sm">${done.length}</span>`:''}</div>${done.length?done.map(bookRow).join(''):'<p class="muted" style="margin:0">Les livres finis arrivent ici, avec ta note.</p>'}</article>
  </div></section>`;
}
function openBook(id){
  const b=id?booksList().find(x=>x.id===id):null;if(id&&!b)return;
  U.bk={id:b?id:null,status:b?b.status:curBook()?'lire':'cours',rating:b?b.rating:0};
  modal(`<form data-form="book"><h2>${b?'Modifier le livre':'Ajouter un livre'}</h2>
  <label>Titre<input id="bk-t" required maxlength="120" autocomplete="off" placeholder="Ex : L’Étranger"></label>
  <label>Auteur<input id="bk-a" maxlength="80" autocomplete="off" placeholder="Ex : Albert Camus"></label>
  <fieldset><legend>Où j’en suis</legend><div class="seg" id="bk-st">${BST.map(([k,n])=>`<button type="button" data-act="bkst" data-k="${k}" aria-pressed="${U.bk.status===k}">${n}</button>`).join('')}</div></fieldset>
  <div class="two"><label>Nombre de pages<input type="number" id="bk-p" min="0" max="20000" inputmode="numeric" value="${b&&b.pages?b.pages:''}"></label><label>Page actuelle<input type="number" id="bk-c" min="0" max="20000" inputmode="numeric" value="${b?b.page:0}"></label></div>
  <div class="two"><label>Commencé le<input type="date" id="bk-s" value="${b&&isYmd(b.start)?b.start:''}"></label><label>Fini le<input type="date" id="bk-e" value="${b&&isYmd(b.end)?b.end:''}"></label></div>
  <fieldset><legend>Ma note</legend><div class="rate" id="bk-r">${[1,2,3,4,5].map(i=>`<button type="button" class="${i<=U.bk.rating?'on':''}" data-act="bkrate" data-v="${i}" aria-label="${i} sur 5" aria-pressed="${i<=U.bk.rating}">${ic('star',26)}</button>`).join('')}</div></fieldset>
  <label>Mon avis, mes passages préférés<textarea id="bk-n" rows="3"></textarea></label>
  <div class="bar"><button class="btn">Enregistrer</button>${b?'<button type="button" class="btn ghost" data-act="bkdel">Supprimer</button>':''}<button type="button" class="btn ghost" data-act="close">Fermer</button></div></form>`);
  $('#bk-t').value=b?b.title:'';$('#bk-a').value=b?b.author:'';$('#bk-n').value=b?String(S.books[id].note||'').slice(0,4000):'';
}

/* ----- Fenêtre : modifier un objectif (texte, domaine, chaque jour, par semaine ou par mois) ----- */
function openGoal(id){
  const g=goalsList().find(x=>x.id===id);if(!g)return;U.goalId=id;U.goalFreq=gFreq(g);
  modal(`<form data-form="goale"><h2>Modifier l’objectif</h2>
  <label>Objectif<input id="go-t" required maxlength="120" autocomplete="off"></label>
  <label>Domaine<select id="go-a">${AREAS.map(a=>`<option value="${a.k}"${g.area===a.k?' selected':''}>${esc(a.n)}</option>`).join('')}</select></label>
  <fieldset><legend>À cocher</legend><div class="seg" id="go-d">${FREQS.map(([v,n])=>`<button type="button" data-act="godaily" data-v="${v}" aria-pressed="${U.goalFreq===v}">${n}</button>`).join('')}</div></fieldset>
  <p class="muted sm">« Chaque jour » : il apparaît dans la carte de son domaine (Corps, Esprit…) sur le Dashboard. « Par semaine » et « Par mois » : dans la carte « Cette semaine », avec son domaine écrit en dessous.</p>
  <div class="bar"><button class="btn">Enregistrer</button><button type="button" class="btn ghost" data-act="godel">Supprimer</button><button type="button" class="btn ghost" data-act="close">Fermer</button></div></form>`);
  $('#go-t').value=String(g.title||'');
}

/* ----- Fenêtre : modifier une tâche (texte, date facultative) ou la supprimer ----- */
function openTask(id){
  const x=S.tasks[id];if(!x)return;U.taskId=id;
  const quick=[['Aujourd’hui',today()],['Demain',ymd(addDays(new Date(),1))],['Sans date','']];
  modal(`<form data-form="tk"><h2>Modifier la tâche</h2>
  <label>Tâche<input id="tk-t" required maxlength="200" autocomplete="off"></label>
  <label>Date<input type="date" id="tk-d" value="${isYmd(x.date)?x.date:''}"></label>
  <div class="chips">${quick.map(([n,v])=>`<button type="button" class="chip" data-act="tkdate" data-v="${v}">${n}</button>`).join('')}</div>
  <p class="muted sm">Avec une date, elle apparaît ce jour-là dans Tâches rapides et dans Ma semaine, et compte dans le score de ce jour. Pas faite, elle reste sur ce jour et ne passe pas au lendemain. Sans date, elle reste dans Tâches rapides jusqu’à ce que tu la fasses.</p>
  <div class="bar"><button class="btn">Enregistrer</button><button type="button" class="btn ghost" data-act="tkdel">Supprimer</button><button type="button" class="btn ghost" data-act="close">Fermer</button></div></form>`);
  $('#tk-t').value=String(x.title||'');
}

/* ----- Vue : Notes ----- */
function vNotes(){
  const q=(U.drafts.nq||'').toLowerCase().trim();
  const ns=list('notes').filter(n=>!q||String(n.text||'').toLowerCase().includes(q)).sort((a,b)=>(b.created||0)-(a.created||0));
  return `<header class="vh"><div><p class="sub">Idées, listes, choses à ne pas oublier</p><h1>Notes</h1></div><input id="nq" class="search" data-draft="nq" data-live="1" type="search" placeholder="Rechercher dans mes notes" aria-label="Rechercher" value="${esc(U.drafts.nq||'')}"></header>
  <form data-form="note" class="card newnote"><textarea id="nn" data-draft="nn" rows="3" placeholder="Écris une note…">${esc(U.drafts.nn||'')}</textarea><div class="bar">${micBtn('nn')}<button class="btn">Ajouter la note</button></div></form>
  ${ns.length?`<div class="notes">${ns.map(n=>`<article class="card note" data-act="noteedit" data-id="${esc(n.id)}" tabindex="0" role="button"><p>${esc(n.text)}</p><small>${esc(fmtTs(n.created))}</small></article>`).join('')}</div>`:`<p class="muted empty">${q?'Aucune note ne correspond.':'Pas encore de notes. Celles que tu écris dans « Raconte-moi ta journée » (« idée : … ») arrivent ici aussi.'}</p>`}`;
}
function openNote(id){
  const n=S.notes[id];if(!n)return;U.noteId=id;
  modal(`<form data-form="ne"><h2>Note</h2><textarea id="ne" rows="8" aria-label="Texte de la note"></textarea><div class="bar"><button class="btn">Enregistrer</button><button type="button" class="btn ghost" data-act="notedel">Supprimer</button><button type="button" class="btn ghost" data-act="close">Fermer</button></div></form>`);
  $('#ne').value=String(n.text||'');
}

/* ----- Vue : Coachs ----- */
function vCoach(){
  const c=COACH[U.coach]||COACHES[0],h=U.chats[c.k]||[];
  return `<header class="vh"><div><p class="sub">Ils lisent ton planner avant de te conseiller</p><h1>Coachs</h1></div></header>
  <div class="coach"><div class="clist">${COACHES.map(x=>`<button class="card cbtn${x.k===c.k?' on':''}" data-act="coach" data-k="${x.k}" aria-pressed="${x.k===c.k}"><span class="cic">${ic(x.ic,22)}</span><span><b>${x.n}</b><small>${x.d}</small></span></button>`).join('')}</div>
  <article class="card chat"><div class="ch"><h3>${ic(c.ic)} ${c.n}</h3>${h.length?'<button class="btn ghost sm" data-act="chatclear">Nouvelle discussion</button>':''}</div>
  ${AI?`<div class="msgs" id="msgs">${h.length?h.map(chatHtml).join(''):`<div class="msg a">Bonjour ! Je regarde tes 7 derniers jours avant de répondre. Pose-moi une question ou choisis une idée ci-dessous.${AI.server?' Je peux aussi ajouter des choses dans ton planner : « mets gym aujourd’hui de 19 h à 20 h ».':''}</div>`}${thinking?`<div class="msg a" id="live">${esc(live||'…')}</div>`:''}</div>
  <div class="chips">${c.q.map((q,i)=>`<button class="chip" data-act="cq" data-i="${i}"${thinking?' disabled':''}>${esc(q)}</button>`).join('')}</div>
  <form data-form="chat" class="add"><textarea id="ci" data-draft="ci" rows="1" placeholder="Écris à ton coach…" aria-label="Message">${esc(U.drafts.ci||'')}</textarea><button class="ib" aria-label="Envoyer"${thinking?' disabled':''}>${ic('send')}</button></form>
  <p class="muted sm" style="margin:10px 0 0">Conseils généraux, pas un avis médical.</p>`:aiCard()}
  </article></div>`;
}
function context(){
  const s=cfg(),gl=goalsList();
  const days=[...Array(7)].map((_,i)=>ymd(addDays(new Date(),-i))).map(k=>{const D=day(k),sh=sleepH(D);return {date:k,eau_bue_ml:Math.round(waterMl(D)),pages_lues:+D.pages||0,coucher:D.bed||null,lever:D.wake||null,heures_sommeil:sh==null?null:Math.round(sh*10)/10,ressentis_sur_5:Object.fromEntries(feelList().map(f=>[f.n,+D[f.k]||null])),habitudes_faites:Object.keys(D.checks||{}).map(id=>S.goals[id]&&S.goals[id].title).filter(Boolean),medicaments_pris:Object.keys(D.supps||{}),pas:+D.steps||null,meteo_du_matin:SKY[+D.sky]?SKY[+D.sky].n:null,score_du_jour:Math.round(score(k)*100)}});
  return {aujourdhui:today(),prenom:s.name||null,reglages:{eau:(u=>({compte_en:u.many,objectif_par_jour:u.goal,taille_ml:u.ml,objectif_ml:u.goalMl}))(waterU()),sommeil_vise:`${s.sleepMin} à ${s.sleepMax} h`,pages_par_jour:s.pages,medicaments:s.supps},objectifs_2027:gl.map(g=>({titre:g.title,domaine:(AREA[g.area]||{}).n||g.area,frequence:freqName(g).toLowerCase()})),compteurs_jours_sans:countersList().map(c=>({titre:c.title,jours:daysSince(c.start)})),roue_de_vie_sur_10:s.wheel,lecture:{livres_en_cours:reading().map(b=>({titre:b.title,auteur:b.author||null,page:b.page,pages:b.pages||null})),livres_lus_cette_annee:booksList().filter(b=>b.status==='lu'&&String(b.end||'').startsWith(String(new Date().getFullYear()))).length},sept_derniers_jours:days};
}
/* act : le coach peut aussi agir dans le planner (mêmes actions que l'assistant vocal), avec l'IA du serveur */
function coachPrompt(k,act){
  const base=`Tu es le ${(COACH[k]||COACHES[0]).role} de MyPlanner, le planner personnel de la personne qui t’écrit. Tu la tutoies, tu es chaleureux et concret, et tu t’appuies sur ses données ci-dessous (cite des chiffres quand c’est utile). Réponds en français, en 3 à 6 phrases ou en une courte liste à tirets, en texte simple sans Markdown. Tu n’es pas médecin : pas de diagnostic ; si quelque chose semble préoccupant, suggère d’en parler à un professionnel de santé.\n\nDonnées (JSON) :\n${JSON.stringify(context())}`;
  if(!act)return base;
  return `${base}

Tu peux aussi agir dans son planner quand elle te le demande : ajouter un rendez-vous, une tâche, une note, de l’eau, des pas, un anniversaire, un film…
${actCtx()}

Réponds uniquement avec un objet JSON : {"reply":"…","actions":[…]}.
${ACT_TYPES}
- "actions" vaut [] quand la personne pose une question ou demande un conseil : n’agis que sur une demande claire. Entre crochets, les messages précédents disent ce qui a déjà été fait : ne le refais pas.
- "reply" : ta réponse de coach, en texte simple sans Markdown ; une ou deux phrases suffisent pour confirmer une action. Ne dis jamais avoir ajouté ou noté quelque chose qui n’est pas dans "actions".`;
}
/* discussions avec les coachs : gardées sur cet appareil (30 messages par coach), pour les retrouver en revenant */
const chatSave=()=>lsSet(LS_CHATS,JSON.stringify(U.chats));
function chatsLoad(){
  try{
    const j=JSON.parse(localStorage.getItem(LS_CHATS)||'null');if(!j||typeof j!=='object')return;
    for(const k of Object.keys(COACH)){
      if(!Array.isArray(j[k]))continue;
      U.chats[k]=j[k].filter(m=>m&&(m.r==='u'||m.r==='a')&&typeof m.t==='string').slice(-30).map(m=>({r:m.r,t:str(m.t,8000),
        ...(typeof m.id==='string'?{id:m.id}:{}),...(m.err?{err:true}:{}),...(m.undone?{undone:true}:{}),
        ...(Array.isArray(m.a)&&m.a.length?{a:m.a.filter(l=>l&&typeof l.t==='string').slice(0,20).map(l=>({ok:!!l.ok,ic:typeof l.ic==='string'&&IC[l.ic]?l.ic:'info',t:str(l.t,300)}))}:{})}));
    }
  }catch{}
}
let CHUNDO=null; /* dernière action d'un coach qu'on peut encore annuler : {id, k, f} (pas gardée après un rechargement) */
function chatHtml(m){
  if(m.r==='u')return `<div class="msg u">${esc(m.t)}</div>`;
  const acts=m.a&&m.a.length?`<ul class="macts${m.undone?' undone':''}">${m.a.map(l=>`<li class="${l.ok?'ok':'ko'}">${ic(l.ok?l.ic:'info',16)}<span>${esc(l.t)}</span></li>`).join('')}</ul>${m.undone?'<small class="mundo">Annulé</small>':CHUNDO&&CHUNDO.id===m.id?`<button class="btn ghost sm mundo" data-act="chatundo">${ic('undo',16)} Annuler</button>`:''}`:'';
  return `<div class="msg a${m.err?' err':''}">${esc(m.t)}${acts}</div>`;
}
async function ask(q){
  q=(q||'').trim();if(!q||!AI||thinking)return;
  const k=U.coach,h=U.chats[k]||(U.chats[k]=[]);
  h.push({r:'u',t:q});if(h.length>30)h.splice(0,h.length-30);
  thinking=true;live='';chatSave();paint();
  const act=!!(AI.server&&AI.coach);
  /* la conversation pour l'IA : sans les messages d'erreur ; deux messages de suite du même côté sont réunis */
  const msgs=[];
  for(const m of h){
    if(m.err)continue;
    const role=m.r==='u'?'user':'assistant',last=msgs[msgs.length-1];
    const content=m.r==='a'&&m.a&&m.a.length?`${m.t}\n\n[${m.undone?'Annulé ensuite par la personne':'Fait dans le planner'} : ${m.a.map(l=>(l.ok?'':'pas fait : ')+l.t).join(' ; ')}]`:m.t;
    if(last&&last.role===role)last.content+='\n\n'+content;else msgs.push({role,content});
  }
  while(msgs.length&&msgs[0].role!=='user')msgs.shift();
  msgs[0]={role:'user',content:coachPrompt(k,act)+'\n\nMessage :\n'+msgs[0].content};
  const id=uid();
  try{
    if(act){
      const r=await AI.coach(msgs),L=r&&Array.isArray(r.actions)?r.actions.slice(0,20):[];
      const res=L.length&&canWrite()?runActions(L):null,okN=res?res.lines.filter(l=>l.ok).length:0;
      let t=str(r&&r.reply,4000)||(okN?'C’est fait !':'…');
      if(L.length&&!res)t+='\n(Ton planner finissait de se charger : rien n’a été ajouté, redemande-moi.)';
      h.push({r:'a',id,t,...(res&&res.lines.length?{a:res.lines}:{})});
      if(res&&res.undo)CHUNDO={id,k,f:res.undo};
    }else{
      const r=await AI(msgs,{modelTier:'default',cache:false,onText:({text})=>{live=text;const el=$('#live');if(el){el.textContent=text;const ms=$('#msgs');if(ms)ms.scrollTop=ms.scrollHeight}}});
      h.push({r:'a',t:((r&&r.text)||'').trim()||'…'});
    }
  }catch(e){
    /* l'IA ne répond pas : si c'était une demande simple (eau, rendez-vous, pas…), l'app la comprend seule */
    const l=act&&canWrite()?voiceLocal(q):[],res=l.length?runActions(l):null;
    if(res&&res.lines.some(x=>x.ok)){h.push({r:'a',id,err:true,t:`${aiErr(e)}\nJ’ai quand même compris ta demande sans IA :`,a:res.lines});if(res.undo)CHUNDO={id,k,f:res.undo}}
    else h.push({r:'a',err:true,t:e&&e.code==='rate_limited'?'Je suis très sollicité en ce moment. Réessaie dans une minute.':aiErr(e)});
  }
  if(h.length>30)h.splice(0,h.length-30);
  thinking=false;live='';chatSave();paint();
}

/* ----- Vue : Objectifs ----- */
function vGoals(){
  const w=U.gtab==='roue';
  return `<header class="vh"><div><p class="sub">Planifie ton 2027</p><h1>${w?'Ta roue de vie':'Tes objectifs'}</h1></div><div class="seg" role="tablist"><button role="tab" aria-selected="${!w}" data-act="gtab" data-k="objectifs">Objectifs</button><button role="tab" aria-selected="${w}" data-act="gtab" data-k="roue">Roue de vie</button></div></header>${w?wheelView():goalsView()}`;
}
function setupForm(first){
  return `<form data-form="setup"><textarea id="setup" data-draft="setup" rows="4" placeholder="Ex : je veux faire du sport 3 fois par semaine, dormir avant 23 h, arrêter le sucre, lire 20 pages par jour, mettre de l’argent de côté et appeler ma famille plus souvent.">${esc(U.drafts.setup||'')}</textarea>
  <div class="bar">${micBtn('setup')}<button class="btn"${busy?' disabled':''}>${busy?`${esc(aiName())} prépare ton planner…`:first?`Créer mon planner avec ${esc(aiName())}`:`Ajouter avec ${esc(aiName())}`}</button>${first?'<button type="button" class="btn ghost" data-act="tpl">Partir du modèle</button>':''}</div></form>`;
}
function goalsView(){
  const gl=goalsList(),cs=countersList();
  const helper=AI?`<article class="card"><div class="ch"><h3>${ic('sparkle')} Dis à ${esc(aiName())} ce que tu veux pour 2027</h3></div>${setupForm(!gl.length)}</article>`
    :!gl.length?`<article class="card"><div class="ch"><h3>${ic('sparkle')} Partir du modèle</h3></div><p class="muted">${TEMPLATE.goals.length} objectifs, 2 compteurs « jours sans » et 3 médicaments, que tu pourras tous modifier.</p><button class="btn" data-act="tpl">Utiliser le modèle</button></article>`:'';
  return `<section class="top"><article class="card"><div class="ch"><h3>${ic('target')} Top pour 2027</h3><span class="muted sm">${gl.filter(g=>g.daily).length} à cocher chaque jour</span></div>
  ${gl.length?gl.map(g=>`<div class="grow"><span class="gic">${ic((AREA[g.area]||{}).ic||'target',18)}</span><div class="gt" data-act="gedit" data-id="${esc(g.id)}" role="button" tabindex="0"><b>${esc(g.title)}</b><small>${esc((AREA[g.area]||{}).n||'')}</small></div><button class="tog${g.daily?' on':''}" data-act="gdaily" data-id="${esc(g.id)}" aria-label="${esc(freqName(g))} : toucher pour changer">${freqName(g)}</button><button class="ib sm" data-act="gedit" data-id="${esc(g.id)}" aria-label="Modifier ou supprimer « ${esc(g.title)} »">${ic('edit',18)}</button></div>`).join(''):'<p class="muted">Aucun objectif pour l’instant. Ajoute-les un par un ci-dessous.</p>'}
  <form data-form="goal" class="add"><input id="ng" data-draft="ng" placeholder="Nouvel objectif…" autocomplete="off" value="${esc(U.drafts.ng||'')}"><select id="nga" data-draft="nga" aria-label="Domaine">${AREAS.map(a=>`<option value="${a.k}"${(U.drafts.nga||'corps')===a.k?' selected':''}>${a.n}</option>`).join('')}</select><button class="ib" aria-label="Ajouter l’objectif">${ic('plus')}</button></form></article>
  <div class="stack">${helper}
  <article class="card"><div class="ch"><h3>${ic('flame')} Compteurs « jours sans »</h3></div>
  ${cs.map(c=>`<div class="grow"><span class="dot num sm">${daysSince(c.start)}</span><div class="gt"><b>${esc(c.title)}</b><small>depuis le ${esc(isYmd(c.start)?fmtDay(c.start):'?')}${c.best?` · record ${esc(c.best)} j`:''}</small></div><span></span><button class="ib sm" data-act="ctrdel" data-id="${esc(c.id)}" aria-label="Supprimer le compteur">${ic('trash',18)}</button></div>`).join('')}
  <form data-form="ctr" class="add"><input id="nc" data-draft="nc" placeholder="Ex : sans sucre" autocomplete="off" value="${esc(U.drafts.nc||'')}"><button class="ib" aria-label="Ajouter le compteur">${ic('plus')}</button></form></article></div></section>`;
}
function wheelView(){
  const s=cfg(),w=AREAS.map(a=>({...a,v:Math.round(clamp(s.wheel[a.k]||5,1,10))}));
  const sc=Math.round(w.reduce((t,a)=>t+a.v,0)/w.length*10),low=[...w].sort((a,b)=>a.v-b.v)[0],gl=goalsList().filter(g=>g.area===low.k);
  const N=w.length,R=100,P=(a,r)=>`${(r*Math.cos(a)).toFixed(1)} ${(r*Math.sin(a)).toFixed(1)}`;
  const wedges=w.map((a,i)=>{const a0=i/N*2*Math.PI-Math.PI/2-Math.PI/N,a1=a0+2*Math.PI/N,r=26+a.v/10*(R-26),mid=(a0+a1)/2;return `<path class="wbg" d="M0 0L${P(a0,R)}A${R} ${R} 0 0 1 ${P(a1,R)}Z"/><path class="wf" style="opacity:${(.35+a.v*.06).toFixed(2)}" d="M0 0L${P(a0,r)}A${r} ${r} 0 0 1 ${P(a1,r)}Z"/><text class="wl" x="${(122*Math.cos(mid)).toFixed(1)}" y="${(122*Math.sin(mid)).toFixed(1)}">${esc(a.s)}</text>`}).join('');
  const q=`Ma roue de vie est la plus basse en « ${low.n} » (${low.v}/10). Propose-moi trois petites actions concrètes pour cette semaine.`;
  return `<section class="top"><article class="card"><svg class="wheel-svg" viewBox="-165 -150 330 300" role="img" aria-label="Roue de vie : score ${sc} sur 100">${wedges}<circle class="wc" r="32"/><text class="ws" y="-3">${sc}</text><text class="wst" y="17">sur 100</text></svg></article>
  <div class="stack"><article class="card focus"><small>Focus de la semaine</small><h2>${ic(low.ic,28)} ${esc(low.n)}</h2><p>${gl.length?`${gl.length} objectif${gl.length>1?'s':''} dans ce domaine : ${esc(gl.map(g=>g.title).join(', '))}.`:'Aucun objectif dans ce domaine pour l’instant.'}</p>${AI?`<a class="btn sm" href="#coachs" data-act="coachask" data-q="${esc(q)}">Demander au coach 2027</a>`:'<a class="btn sm" href="#objectifs" data-act="gtab" data-k="objectifs">Ajouter un objectif</a>'}</article>
  <article class="card">${w.map(a=>`<div class="wrow"><span class="gic">${ic(a.ic,18)}</span><label for="wh-${a.k}">${esc(a.n)}</label><input type="range" min="1" max="10" step="1" id="wh-${a.k}" data-chg="wheel" data-k="${a.k}" value="${a.v}"><output class="dot" id="wo-${a.k}" for="wh-${a.k}">${a.v}</output><span class="st ${a.v<5?'lo':a.v<7?'mid':'hi'}">${a.v<5?'À soigner':a.v<7?'À surveiller':'En forme'}</span></div>`).join('')}</article></div></section>`;
}

/* ----- Vue : Moi ----- */
function vMe(){
  const tab=['profil','apparence','donnees'].includes(U.mtab)?U.mtab:'profil';
  return `<header class="vh"><div><p class="sub">Réglages, apparence et sauvegardes</p><h1>Moi</h1></div><div class="seg" role="tablist">${[['profil','Profil'],['apparence','Apparence'],['donnees','Données']].map(([k,n])=>`<button role="tab" aria-selected="${tab===k}" data-act="mtab" data-k="${k}">${n}</button>`).join('')}</div></header>${tab==='apparence'?meLook():tab==='donnees'?meData():meProfile()}`;
}
function meProfile(){
  const s=cfg();
  return `<section class="top"><article class="card"><div class="ch"><h3>${ic('user')} Profil et objectifs du jour</h3></div>
  <label>Prénom<input id="me-name" data-chg="setf" data-f="name" value="${esc(s.name)}" autocomplete="given-name"></label>
  <fieldset><legend>Compter l’eau en</legend><div class="seg">${[['verre','Verres'],['gorgee','Gorgées']].map(([k,n])=>`<button type="button" aria-pressed="${s.wunit===k}" data-act="wunit" data-k="${k}">${n}</button>`).join('')}</div></fieldset>
  ${s.wunit==='gorgee'?`<div class="two"><label>Gorgées par jour<input type="number" min="1" max="300" inputmode="numeric" id="me-sips" data-chg="setf" data-f="sips" value="${s.sips}"></label><label>Taille d’une gorgée<select id="me-sip" data-chg="setf" data-f="sip">${[20,25,30,35,40,45,50].map(v=>`<option value="${v}"${+s.sip===v?' selected':''}>${v} ml</option>`).join('')}</select></label></div>
  <p class="hint" style="margin:-4px 0 12px">Soit ${fmtL(s.sips*s.sip/1000)} par jour. Une belle gorgée fait environ 30 à 40 ml : pour boire 1,5 à 2 L par jour, vise 45 à 60 gorgées (plus s’il fait chaud ou si tu fais du sport).</p>`
  :`<div class="two"><label>Eau : verres par jour<input type="number" min="1" max="20" inputmode="numeric" id="me-water" data-chg="setf" data-f="water" value="${s.water}"></label><label>Taille d’un verre<select id="me-glass" data-chg="setf" data-f="glass">${[200,250,300,330].map(v=>`<option value="${v}"${+s.glass===v?' selected':''}>${v} ml</option>`).join('')}</select></label></div>`}
  <div class="two"><label>Sommeil minimum (h)<input type="number" step="0.5" min="3" max="12" inputmode="decimal" id="me-smin" data-chg="setf" data-f="sleepMin" value="${s.sleepMin}"></label><label>Sommeil maximum (h)<input type="number" step="0.5" min="3" max="12" inputmode="decimal" id="me-smax" data-chg="setf" data-f="sleepMax" value="${s.sleepMax}"></label></div>
  <div class="two"><label>Lecture : pages par jour<input type="number" min="1" max="500" inputmode="numeric" id="me-pages" data-chg="setf" data-f="pages" value="${s.pages}"></label><label>Pas par jour<input type="number" min="500" max="100000" step="500" inputmode="numeric" id="me-steps" data-chg="setf" data-f="stepsGoal" value="${s.stepsGoal}"></label></div>
  <label>Journée réussie à partir de (% du score du jour)<input type="number" min="10" max="100" step="5" inputmode="numeric" id="me-good" data-chg="setf" data-f="goodPct" value="${s.goodPct}"></label>
  <p class="hint" style="margin:-4px 0 0">Pour les médailles du Dashboard et les étoiles de Mon récap.</p></article>
  <div class="stack"><article class="card"><div class="ch"><h3>${ic('pill')} Médicaments</h3></div><div class="chips" style="margin:0">${s.supps.map((x,i)=>`<span class="chip on">${esc(x)}<button class="x" data-act="suppdel" data-i="${i}" aria-label="Retirer ${esc(x)}">${ic('x',14)}</button></span>`).join('')||'<span class="muted">Aucun pour l’instant.</span>'}</div>
  <form data-form="supp" class="add"><input id="ns" data-draft="ns" placeholder="Ex : Vitamine D" autocomplete="off" value="${esc(U.drafts.ns||'')}"><button class="ib" aria-label="Ajouter le médicament">${ic('plus')}</button></form></article>
  <article class="card"><div class="ch"><h3>${ic('smile')} Mon esprit : mes ressentis</h3></div><p class="muted sm" style="margin-top:0">Ce que tu notes de 1 à 5 chaque jour dans « Mon esprit aujourd’hui ».</p>${feelEditor('nf-p')}</article>
  <article class="card"><div class="ch"><h3>${ic('sparkle')} Assistant IA</h3>${AI?`<span class="pill"><i class="orb"></i>${esc(aiName())}</span>`:''}</div>${aiCard()}</article>
  ${voiceCard()}</div></section>`;
}
/* ---------- Personnages et images posés sur l'écran ----------
   theme.stk : [{id, src, x, y (centre, en % de l'écran), s (taille en vmin), r (degrés), f (retourné), o (opacité),
                 l ('b' derrière les cartes, 'f' devant), pg ('' = partout, sinon une page), d (posé par le thème)}]
   src : 'e:🦉' (émoji), 'u:img-…' (image importée, gardée dans meta et dans les sauvegardes), 'f:fichier.png' (dossier personnages/ du projet)
   theme.bg : image de fond (même format que src, sauf émoji), theme.bgo : son intensité en %. */
const STK={
  pokemon:[['evoli','Évoli'],['bulbizarre','Bulbizarre'],['salameche','Salamèche'],['carapuce','Carapuce']],
  pikachu:[['pikachu-assis','Pikachu assis'],['pichu','Pichu'],['pikachu','Pikachu'],['pikachu-casquette','Pikachu à casquette']],
  gryffondor:[['harry','Harry'],['blason','Blason de Gryffondor'],['trio','Harry, Hermione et Ron'],['baguette','Baguettes magiques'],['lunettes','Lunettes de Harry'],['vif-d-or','Vif d’or']],
  serpentard:[['drago','Drago'],['blason','Blason de Serpentard'],['rogue','Rogue'],['baguette','Baguettes magiques'],['voldemort','Voldemort']],
  serdaigle:[['choixpeau','Choixpeau'],['blason','Blason de Serdaigle'],['poudlard','Blason de Poudlard'],['baguette','Baguettes magiques'],['vif-d-or','Vif d’or']],
  poufsouffle:[['norbert','Norbert Dragonneau'],['blason','Blason de Poufsouffle'],['blaireau','Blaireau'],['baguette','Baguettes magiques']],
  animalcrossing:[['marie','Marie'],['fauna','Fauna'],['tom-nook','Tom Nook'],['villageois','Villageois']],
  marvel:[['iron-man','Iron Man'],['groot','Groot'],['hulk','Hulk'],['captain-america','Captain America']],
  spiderman:[['spider-man','Spider-Man'],['spider-man-mini','Mini Spider-Man'],['miles','Miles Morales'],['gwen','Spider-Gwen']],
  sith:[['dark-vador','Dark Vador'],['kylo-ren','Kylo Ren'],['stormtrooper','Stormtrooper'],['dark-maul','Dark Maul']],
  jedi:[['yoda','Yoda'],['grogu','Grogu'],['r2-d2','R2-D2'],['bb-8','BB-8']],
  zelda:[['link','Link'],['triforce','Triforce'],['zelda','Zelda'],['epee','Épée de légende']],
  minecraft:[['steve','Steve'],['creeper','Creeper'],['cochon','Cochon'],['enderman','Enderman']],
  mario:[['mario','Mario'],['yoshi','Yoshi'],['luigi','Luigi'],['peach','Peach']],
  dragonball:[['goku','Goku'],['boules','Boules de cristal'],['vegeta','Vegeta'],['goku-nuage','Goku sur son nuage']],
  naruto:[['naruto','Naruto'],['sakura','Sakura'],['kakashi','Kakashi'],['sasuke','Sasuke']],
  onepiece:[['luffy','Luffy'],['chopper','Chopper'],['zoro','Zoro'],['nami','Nami'],['sanji','Sanji']],
  mha:[['deku','Deku'],['uraraka','Uraraka'],['all-might','All Might'],['bakugo','Bakugo'],['todoroki','Todoroki']],
  demonslayer:[['tanjiro','Tanjiro'],['nezuko','Nezuko'],['rengoku','Rengoku'],['inosuke','Inosuke']],
  ghibli:[['totoro','Totoro'],['calcifer','Calcifer'],['sans-visage','Sans-Visage'],['ponyo','Ponyo']],
  barbie:[['barbie','Barbie'],['silhouette','Silhouette Barbie'],['barbie-chien','Barbie et son chien'],['logo','Logo Barbie']],
  hellokitty:[['hello-kitty','Hello Kitty'],['my-melody','My Melody'],['kuromi','Kuromi'],['cinnamoroll','Cinnamoroll']],
  stitch:[['stitch','Stitch'],['stitch-assis','Stitch assis'],['lilo','Lilo et Stitch'],['stitch-angel','Stitch et Angel']],
  reinedesneiges:[['elsa','Elsa'],['olaf','Olaf'],['anna','Anna et Elsa'],['sven','Sven']],
  jurassic:[['t-rex','T-Rex'],['logo','Logo Jurassic Park'],['jeff-goldblum','Jeff Goldblum'],['blue','Blue'],['triceratops','Tricératops'],['brachiosaure','Brachiosaure']],
  captain:[['captain-america','Captain America'],['bouclier','Bouclier'],['faucon','Le Faucon'],['captain-bouclier','Captain America et son bouclier']],
  batman:[['batman','Batman'],['logo','Logo Batman'],['lego-batman','Lego Batman'],['joker','Joker']],
  toystory:[['woody','Woody'],['alien','Alien'],['buzz','Buzz l’Éclair'],['jessie','Jessie'],['fourchette','Fourchette']],
  roilion:[['simba','Simba'],['timon','Timon'],['rafiki','Rafiki'],['pumbaa','Pumbaa'],['nala','Nala']],
  minions:[['minion-guitare','Minion guitariste'],['minion-salut','Minion qui salue'],['gru','Gru'],['kevin','Kevin'],['minion-trompette','Minion trompettiste']],
  shrek:[['shrek','Shrek'],['chat-potte','Le Chat Potté'],['ane','L’Âne'],['fiona','Fiona']],
  sonic:[['sonic','Sonic'],['anneau','Anneau'],['knuckles','Knuckles'],['amy','Amy'],['shadow','Shadow']],
  simpson:[['homer','Homer'],['maggie','Maggie'],['bart','Bart'],['lisa','Lisa'],['marge','Marge']],
  bobeponge:[['bob','Bob l’éponge'],['patrick','Patrick'],['carlo','Carlo'],['bob-saut','Bob qui saute']],
  schtroumpfs:[['schtroumpf','Schtroumpf'],['schtroumpfette','Schtroumpfette'],['grand-schtroumpf','Grand Schtroumpf'],['costaud','Schtroumpf costaud']],
  mickey:[['mickey','Mickey'],['minnie','Minnie'],['donald','Donald'],['dingo','Dingo'],['pluto','Pluto'],['daisy','Daisy']],
  vaiana:[['vaiana','Vaiana'],['coeur','Cœur de Te Fiti'],['maui','Maui'],['pua','Pua et Heihei'],['heihei','Heihei'],['pirogue','Pirogue']],
  assassin:[['ezio','Ezio'],['symbole','Symbole des Assassins'],['altair','Altaïr'],['edward','Edward Kenway'],['bayek','Bayek']],
  ratatouille:[['remy','Rémy'],['fromage','Fromage'],['linguini','Linguini'],['plat','La ratatouille'],['remy-chef','Rémy chef'],['linguini-balai','Linguini et son balai'],['tour-eiffel','Tour Eiffel'],['logo','Logo Ratatouille']]};
/* ordre des Univers comme dans Moi → Apparence (par catégorie) */
const stkOrder=()=>{const o=uniCats().flatMap(c=>c.L.map(x=>x.k)).filter(k=>STK[k]);return [...o,...Object.keys(STK).filter(k=>!o.includes(k))]};
/* places par défaut : le 1er devant, dans l'espace libre du menu ; le 2e dans l'en-tête ; les autres dépassent de derrière les cartes */
const STK_POS=[[10,72,17,0,'f'],[57,8,9,-6,'b'],[95,90,13,6,'b'],[97,38,10,-8,'b']];
const stkFile=(k,f)=>k+'/'+f+'.webp';
const stkDefaults=k=>STK[k]?STK[k].slice(0,4).map(([f],i)=>{const [x,y,sz,r,l]=STK_POS[i];return {id:uid(),src:'f:'+stkFile(k,f),x,y,s:sz,r,f:false,o:1,l,pg:'',d:1}}).filter(x=>!goneSet().has(x.src)):[];
const stkName=src=>{const m=/^f:([\w-]+)\/([\w-]+)\.webp$/.exec(src),L=m&&STK[m[1]],x=L&&L.find(v=>v[0]===m[2]);return x?x[1]:''};
const SRC_RE=/^(e:[^\n<>]{1,24}|u:img-[\w-]{1,40}|f:(?:[\w-]{1,40}\/)?[\w .()-]{1,100}\.(png|jpe?g|webp|gif|svg))$/i;
const FILE_RE=/^(?:[\w-]{1,40}\/)?[\w .()-]{1,100}\.(png|jpe?g|webp|gif|svg)$/i;
/* chemin d'une image du dossier personnages/ (un sous-dossier par thème possible) */
const persoUrl=f=>'personnages/'+f.split('/').map(encodeURIComponent).join('/');
const IMG_RE=/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
let FOLDER=[]; /* images listées dans personnages/liste.json */
/* ---------- Mes images : rangées dans le navigateur de l'appareil (IndexedDB) ----------
   S.meta['img-…'] ne garde que la fiche de l'image : {name, w, h, kind, at, from (site d'origine), orig (adresse d'origine),
   store:'idb', bytes}. Le fichier lui-même est dans la base « myplanner-images » du navigateur, qui a bien plus de place que
   les ~5 Mo du stockage local. Les anciennes images (data:… dans la fiche) y sont déplacées au démarrage.
   Si le navigateur refuse IndexedDB (navigation privée…), on revient à l'ancienne façon : l'image encodée dans la fiche.
   Les sauvegardes contiennent toujours les images (backupFull). Chaque appareil a sa propre bibliothèque. */
const IMGURL=new Map(); /* id -> adresse blob: de l'image, pour l'afficher */
let idbP=null,IDB_OK=false,imgReady=Promise.resolve();
function idb(){
  return idbP||(idbP=new Promise((res,rej)=>{
    if(!window.indexedDB)throw new Error('idb');
    const r=indexedDB.open('myplanner-images',1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('img'))r.result.createObjectStore('img')};
    r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('idb'));
  }).catch(e=>{idbP=null;throw e}));
}
/* f(store) peut renvoyer une fonction, appelée une fois la transaction terminée, pour lire les résultats */
const idbDo=(rw,f)=>idb().then(db=>new Promise((res,rej)=>{
  const tx=db.transaction('img',rw?'readwrite':'readonly'),out=f(tx.objectStore('img'));
  tx.oncomplete=()=>res(typeof out==='function'?out():out);tx.onerror=tx.onabort=()=>rej(tx.error||new Error('idb'));
}));
const blobData=b=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result));r.onerror=()=>rej(r.error);r.readAsDataURL(b)});
function b64Blob(data){
  const m=IMG_RE.exec(data),bin=atob(data.slice(data.indexOf(',')+1)),u=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return new Blob([u],{type:'image/'+m[1]});
}
/* vrai type d'un fichier, d'après ses premiers octets (on ne garde que PNG, JPEG, GIF et WebP) */
async function blobType(b){
  const u=new Uint8Array(await b.slice(0,12).arrayBuffer()),s=String.fromCharCode(...u);
  return u[0]===0x89&&s.slice(1,4)==='PNG'?'image/png':u[0]===0xff&&u[1]===0xd8&&u[2]===0xff?'image/jpeg':s.startsWith('GIF8')?'image/gif':s.startsWith('RIFF')&&s.slice(8,12)==='WEBP'?'image/webp':'';
}
async function imgBoot(clean){
  try{
    const all=await idbDo(false,st=>{const k=st.getAllKeys(),v=st.getAll();return ()=>k.result.map((id,i)=>[id,v.result[i]])});
    IDB_OK=true;
    const orphan=[];
    for(const [id,b] of all){
      const a=S.meta[id];
      if(a&&a.store==='idb'&&b instanceof Blob){if(!IMGURL.has(id))IMGURL.set(id,URL.createObjectURL(b))}
      else if(clean&&typeof id==='string'&&id.startsWith('img-'))orphan.push(id); /* image supprimée (ou planner effacé) : on libère la place */
    }
    if(orphan.length)await idbDo(true,st=>{for(const id of orphan)st.delete(id)});
    await imgMigrate();
  }catch{IDB_OK=false}
  paint();
}
/* déplace dans IndexedDB les images encore encodées dans leur fiche (anciennes versions, sauvegardes importées) */
async function imgMigrate(){
  if(!IDB_OK||mode!=='local')return;
  const L=Object.keys(S.meta).filter(id=>{const a=S.meta[id];return id.startsWith('img-')&&a&&a.store!=='idb'&&typeof a.data==='string'&&IMG_RE.test(a.data)});
  if(!L.length)return;
  const blobs=L.map(id=>[id,b64Blob(S.meta[id].data)]);
  await idbDo(true,st=>{for(const [id,b] of blobs)st.put(b,id)});
  for(const [id,b] of blobs){
    const a=S.meta[id];if(!a||typeof a.data!=='string')continue;
    const {data,...rest}=a,old=IMGURL.get(id);if(old)URL.revokeObjectURL(old);
    IMGURL.set(id,URL.createObjectURL(b));put('meta',id,{...rest,store:'idb',bytes:b.size},true);
  }
  saveNow();
}
const toBlob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
/* réduit une image (et la convertit en WebP si le navigateur sait le faire) ; une image déjà assez petite est gardée telle quelle */
async function shrinkBlob(file,max,photo,limit){
  const type=await blobType(file);if(!type)throw new Error('pas une image');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)throw new Error('vide');
    if(Math.max(w,h)<=max&&file.size<=limit)return {blob:new Blob([file],{type}),w,h};
    for(let lim=Math.min(max,Math.max(w,h));lim>=160;lim=Math.round(lim*.75)){
      const k=Math.min(1,lim/Math.max(w,h)),cw=Math.max(1,Math.round(w*k)),ch=Math.max(1,Math.round(h*k));
      const c=document.createElement('canvas');c.width=cw;c.height=ch;c.getContext('2d').drawImage(img,0,0,cw,ch);
      let b=await toBlob(c,'image/webp',photo?.8:.88);
      if(!b||b.type!=='image/webp')b=await toBlob(c,photo?'image/jpeg':'image/png',.82);
      if(b&&b.size<=limit)return {blob:b,w:cw,h:ch};
    }
    throw new Error('trop grande');
  }finally{URL.revokeObjectURL(url)}
}
const FULL_MSG='Plus assez de place pour ces images : supprime d’anciennes images ou choisis-en de plus petites.';
/* ajoute une image à la bibliothèque de l'appareil ; renvoie son id (ou lance une erreur, .code==='full' si plus de place) */
async function addImage(file,o={}){
  try{await imgReady}catch{}
  const type=await blobType(file),photo=o.photo??type==='image/jpeg',max=o.max||(photo?1600:1000);
  const r=await shrinkBlob(file,max,photo,IDB_OK?(photo?3e6:15e5):(photo?52e4:33e4));
  const id='img-'+uid(),info={name:str(o.name,60)||'Image',w:r.w,h:r.h,kind:o.kind||(photo?'fond':'perso'),at:Date.now(),...(o.from?{from:str(o.from,60)}:{}),...(o.orig?{orig:str(o.orig,400)}:{})};
  if(IDB_OK){
    try{await idbDo(true,st=>{st.put(r.blob,id)})}catch(e){throw Object.assign(new Error('plein'),{code:e&&e.name==='QuotaExceededError'?'full':'idb'})}
    IMGURL.set(id,URL.createObjectURL(r.blob));
    return put('meta',id,{...info,store:'idb',bytes:r.blob.size},true)?id:null;
  }
  const data=await blobData(r.blob);if(!IMG_RE.test(data))throw new Error('format');
  if(!put('meta',id,{...info,data},true))return null;
  if(!saveNow()){put('meta',id,undefined,true);saveLocal();throw Object.assign(new Error('plein'),{code:'full'})}
  return id;
}
const okImg=new Map();
function imgOk(id){ /* une image n'est affichée que si son fichier est là (IndexedDB) ou si c'est bien une image encodée (rien d'autre ne peut se glisser dans la page) */
  const a=S.meta[id];if(!a||typeof a!=='object')return false;
  if(a.store==='idb')return IMGURL.has(id);
  if(typeof a.data!=='string')return false;
  const k=okImg.get(id);if(k&&k[0]===a.data)return k[1];
  const v=IMG_RE.test(a.data);okImg.set(id,[a.data,v]);return v;
}
const imgUrl=id=>{const a=S.meta[id];return !a?'':a.store==='idb'?IMGURL.get(id)||'':typeof a.data==='string'?a.data:''};
const assets=()=>Object.keys(S.meta).filter(k=>k.startsWith('img-')&&imgOk(k)&&S.meta[k].kind!=='affiche') /* les affiches des loisirs restent à part */.map(k=>({id:k,...S.meta[k],url:imgUrl(k)})).sort((a,b)=>(b.at||0)-(a.at||0));
const imgSize=a=>a.store==='idb'?+a.bytes||0:Math.round(String(a.data||'').length*.75);
const imgBytes=()=>assets().reduce((n,a)=>n+imgSize(a),0);
const fmtMo=n=>n<1e6?Math.max(1,Math.round(n/1e3))+' Ko':fmtN(Math.round(n/1e5)/10)+' Mo';
const srcOk=src=>typeof src==='string'&&SRC_RE.test(src)&&(!src.startsWith('u:')||imgOk(src.slice(2)));
function stkList(){
  return arr(theme().stk).filter(x=>x&&typeof x==='object'&&typeof x.id==='string'&&srcOk(x.src)).slice(0,60).map(x=>({
    id:x.id.slice(0,40),src:x.src,x:clamp(num(x.x)??50,-30,130),y:clamp(num(x.y)??50,-30,x.sc?SC_MAX:130),s:clamp(num(x.s)??14,3,95),
    r:clamp(num(x.r)??0,-180,180),f:!!x.f,o:clamp(num(x.o)??1,.1,1),l:x.l==='f'?'f':'b',pg:typeof x.pg==='string'&&VIEWS[x.pg]?x.pg:'',sc:!!x.sc,
    an:ANIMS.some(a=>a[0]===x.an)?x.an:'',lk:!!x.lk}));
}
/* animations des personnages (CSS : .stk[data-an=…]) ; chacun part à un moment différent pour ne pas bouger tous ensemble */
const ANIMS=[['','Aucune'],['flotte','Flotte'],['balance','Se balance'],['rebond','Rebondit'],['respire','Respire']];
const stkDelay=id=>{let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))|0;return -(Math.abs(h)%4000)/1000};
/* Un personnage est fixe à l'écran (x, y en % de l'écran) ou défile avec la page (sc) : il est alors dans la zone qui défile,
   x en % de sa largeur et y en centièmes de hauteur d'écran depuis le haut de la page (y = 250 : deux écrans et demi plus bas). */
const SC_MAX=5000;
const stkTop=x=>x.sc?`calc(var(--sv,1vh) * ${x.y})`:x.y+'%';
function stkBody(src){
  if(src.startsWith('e:'))return `<span class="emo">${esc(src.slice(2))}</span>`;
  if(src.startsWith('u:'))return `<img src="${imgUrl(src.slice(2))}" alt="" draggable="false">`;
  return `<img src="${persoUrl(src.slice(2))}" alt="" draggable="false">`;
}
const stkStyle=x=>`left:${x.x}%;top:${stkTop(x)};width:${x.s}vmin;height:${x.s}vmin;opacity:${x.o};--ad:${stkDelay(x.id)}s;--r:${x.r}deg;--f:${x.f?-1:1};--es:${(x.s*.84).toFixed(2)}vmin`;
function liveStk(el,x){el.style.left=x.x+'%';el.style.top=stkTop(x);el.style.width=el.style.height=x.s+'vmin';el.style.opacity=x.o;el.style.setProperty('--r',x.r+'deg');el.style.setProperty('--es',(x.s*.84).toFixed(2)+'vmin')}
const PAGES=[['aujourdhui','Dashboard'],['semaine','Ma semaine'],['notes','Notes'],['coachs','Coachs'],['objectifs','Objectifs'],['moi','Moi']];
const pageName=k=>(PAGES.find(p=>p[0]===k)||[0,'Toutes les pages'])[1];
/* calques : image de fond (sous le motif), personnages derrière les cartes, personnages devant, barre d'édition */
for(const id of ['bgimg','stkb','stkf','stkbar'])if(!document.getElementById(id)){
  const e=document.createElement('div');e.id=id;
  if(id==='stkbar'){e.hidden=true;e.setAttribute('role','toolbar');e.setAttribute('aria-label','Personnages')}else e.setAttribute('aria-hidden','true');
  document.body.appendChild(e);
}
/* calques des personnages qui défilent : dans la zone qui défile (#page enveloppe #view), de la hauteur du contenu */
if(!document.getElementById('page')){const p=document.createElement('div');p.id='page';main.insertBefore(p,view);p.appendChild(view)}
for(const id of ['stkbs','stkfs'])if(!document.getElementById(id)){const e=document.createElement('div');e.id=id;e.setAttribute('aria-hidden','true');$('#page').appendChild(e)}
const setSv=()=>document.documentElement.style.setProperty('--sv',innerHeight/100+'px');setSv();addEventListener('resize',setSv);
let stkKey='',barKey='',bgKey='';
function drawStickers(){
  const L=stkList().filter(x=>!x.pg||x.pg===U.view);
  const key=JSON.stringify([L,!!U.stkEdit,U.stkSel]);
  if(key!==stkKey){
    stkKey=key;
    const one=x=>`<div class="stk${U.stkSel===x.id?' sel':''}${x.lk?' lk':''}" data-sid="${esc(x.id)}"${x.an?` data-an="${x.an}"`:''} style="${stkStyle(x)}">${stkBody(x.src)}${U.stkEdit&&x.lk?`<i class="stk-lk">${ic('lock',14)}</i>`:''}${U.stkEdit&&U.stkSel===x.id&&!x.lk?'<i class="stk-h rot" data-h="rot"></i><i class="stk-h res" data-h="res"></i>':''}</div>`;
    $('#stkb').innerHTML=L.filter(x=>x.l==='b'&&!x.sc).map(one).join('');
    $('#stkf').innerHTML=L.filter(x=>x.l==='f'&&!x.sc).map(one).join('');
    $('#stkbs').innerHTML=L.filter(x=>x.l==='b'&&x.sc).map(one).join('');
    $('#stkfs').innerHTML=L.filter(x=>x.l==='f'&&x.sc).map(one).join('');
  }
  document.body.classList.toggle('stk-edit',!!U.stkEdit);
  const bar=$('#stkbar'),html=U.stkEdit?stkBar(L):'';
  if(html!==barKey){barKey=html;bar.innerHTML=html;bar.hidden=!html}
  /* image de fond */
  const t=theme(),bg=typeof t.bg==='string'&&!t.bg.startsWith('e:')&&srcOk(t.bg)?t.bg:'';
  const bu=!bg?'':bg.startsWith('u:')?imgUrl(bg.slice(2)):persoUrl(bg.slice(2));
  if(bg+'|'+bu!==bgKey){bgKey=bg+'|'+bu;$('#bgimg').style.backgroundImage=bu?`url("${bu}")`:''}
  $('#bgimg').style.opacity=bg?String(clamp(num(t.bgo)??60,10,100)/100):'0';
}
function stkBar(L){
  const x=L.find(v=>v.id===U.stkSel);
  if(!x)return `<p>${L.length?'Touche un personnage pour le modifier. Fais-le glisser pour le déplacer ; à deux doigts, pince pour l’agrandir et tourne pour le faire pivoter. Glisse à côté pour faire défiler la page.':'Aucun personnage sur cette page. Ajoute-en un !'}</p>
  <div class="sbr"><button class="btn sm" data-act="stkadd">${ic('plus',16)} Ajouter</button><button class="btn sm ghost" data-act="stkbg">Image de fond</button><label class="sbpage">Page<select data-chg="stkpage" aria-label="Page à décorer">${PAGES.map(([k,n])=>`<option value="${k}"${U.view===k?' selected':''}>${n}</option>`).join('')}</select></label><button class="btn sm" data-act="stkdone">${ic('check',16)} Terminé</button></div>`;
  if(x.lk)return `<p>${ic('lock',15)} <b>${esc(stkName(x.src)||'Ce personnage')} est verrouillé</b> : il ne peut plus être déplacé, agrandi, tourné ni supprimé par erreur.</p>
  <div class="sbr"><button class="btn sm" data-act="stklock">${ic('unlock',16)} Déverrouiller</button><button class="btn sm ghost" data-act="stkunsel">Fini avec celui-ci</button><button class="btn sm" data-act="stkdone">${ic('check',16)} Terminé</button></div>`;
  return `<div class="sbr"><button class="btn sm ghost" data-act="stkswap">Changer</button><button class="btn sm ghost" data-act="stkflip">Retourner</button><button class="btn sm ghost" data-act="stklayer">${x.l==='f'?'Mettre derrière':'Mettre devant'}</button><button class="btn sm ghost" data-act="stkscroll">${x.sc?'Fixer à l’écran':'Défiler avec la page'}</button><button class="btn sm ghost" data-act="stkpg">${x.pg?'Mettre sur toutes les pages':'Seulement sur cette page'}</button><button class="btn sm ghost" data-act="stkdup">Dupliquer</button><button class="btn sm ghost" data-act="stklock">${ic('lock',16)} Verrouiller</button><button class="btn sm ghost" data-act="stkdel">${ic('trash',16)} Supprimer</button></div>
  <div class="sbr sl"><label>Taille<input type="range" min="3" max="95" step="1" value="${Math.round(x.s)}" data-stk="s"></label><label>Rotation<input type="range" min="-180" max="180" step="1" value="${Math.round(x.r)}" data-stk="r"></label><label>Opacité<input type="range" min="10" max="100" step="5" value="${Math.round(x.o*100)}" data-stk="o"></label></div>
  <div class="sbr"><label class="sbpage sban">Animation<select data-chg="stkan" aria-label="Animation du personnage">${ANIMS.map(([k,n])=>`<option value="${k}"${x.an===k?' selected':''}>${n}</option>`).join('')}</select></label><button class="btn sm ghost" data-act="stkunsel">Fini avec celui-ci</button><button class="btn sm" data-act="stkdone">${ic('check',16)} Terminé</button></div>`;
}
const setStk=list=>putTheme({stk:list});
function updStk(id,f){setStk(arr(theme().stk).map(x=>x&&x.id===id?{...x,...f(x)}:x))}
/* Bibliothèque : importer une image, mes images, dossier personnages/, émojis par univers, ou n'importe quel émoji */
function openLib(mode){
  U.lib=mode;
  const t={...theme(),preset:baseOf(tState().k)},order=stkOrder(),bg=mode==='bg',multi=mode==='hicos';
  if(multi)U.hicoSel=hicoArr(t.hico).length?hicoArr(t.hico):hicoMode(t)==='one'?[t.hico]:hicoMode(t)==='auto'?hicoList():[];
  const pick=(src,inner,label)=>{if(!multi)return `<button class="lib-i" data-act="stkpick" data-src="${esc(src)}" aria-label="${esc(label)}">${inner}</button>`;
    const n=U.hicoSel.indexOf(src);return `<button class="lib-i${n>=0?' on':''}" data-act="hicotog" data-src="${esc(src)}" aria-pressed="${n>=0}" aria-label="${esc(label)}">${inner}<i class="hn">${n>=0?n+1:''}</i></button>`};
  const G=goneSet(),A=assets(),F=FOLDER.filter(f=>!G.has('f:'+f.file)),sec=k=>{const L=STK[k].filter(([f])=>!G.has('f:'+stkFile(k,f)));return L.length?`<h4>${esc((THEMES.find(x=>x.k===k)||{}).n||k)}</h4><div class="lib big">${L.map(([f,n])=>pick('f:'+stkFile(k,f),`<img src="${persoUrl(stkFile(k,f))}" alt="" loading="lazy">`,n)).join('')}</div>`:''};
  modal(`<h2>${bg?'Image de fond':mode==='hico'?'Image à côté des titres':multi?'Images à côté des titres':mode==='swap'?'Changer le personnage':'Ajouter un personnage'}</h2>
  ${multi?'<p class="muted sm" style="margin:-6px 0 10px">Touche les images que tu veux, dans l’ordre : la 1re va sur le Dashboard, la 2e sur Ma semaine, et ainsi de suite (on recommence au début s’il y a plus de pages que d’images).</p>':''}
  <div class="bar" style="margin:0 0 6px"><label class="btn sm">${ic('upload',16)} Importer une image<input type="file" accept="image/*" data-chg="imgfile" hidden></label><a class="btn sm ghost" href="#images" data-act="imgaddgo">${ic('search',16)} Chercher sur internet</a><a class="btn sm ghost" href="#images" data-act="close">${ic('image',16)} Gérer mes images</a>${bg&&t.bg?'<button class="btn sm ghost" data-act="bgoff">Retirer le fond</button>':''}<button class="btn sm ghost" data-act="close">Fermer</button></div>
  <p class="hint" style="margin:0 0 6px">${bg?'Une photo ou une image de ta tablette.':'Une image PNG avec un fond transparent (personnage détouré) rend le mieux.'} Elle est gardée dans ton planner et dans tes sauvegardes.</p>
  ${bg||!STK[t.preset]?'':sec(t.preset)}
  ${A.length?`<h4>Mes images</h4><div class="lib">${A.map(a=>pick('u:'+a.id,`<img src="${a.url}" alt="">`,a.name||'Mon image')).join('')}</div>`:''}
  ${F.length?`<h4>Dossier « personnages »</h4><div class="lib">${F.map(f=>pick('f:'+f.file,`<img src="${persoUrl(f.file)}" alt="">`,f.name)).join('')}</div>`:''}
  ${bg?'':order.filter(k=>k!==t.preset).map(sec).join('')}
  ${multi?`<div class="libok"><button class="btn" id="hicook" data-act="hicook">${U.hicoSel.length?`Valider (${U.hicoSel.length})`:'Valider'}</button><button class="btn ghost" data-act="close">Annuler</button></div>`:''}`,'lib-modal');
}
function pickSrc(src){
  if(!srcOk(src))return;
  const m=U.lib;close();
  if(m==='bg'){if(src.startsWith('e:'))return;putTheme({bg:src});toast('Image de fond posée. Règle son intensité dans Moi → Apparence.');return}
  if(m==='hico'){putTheme({hico:src});toast('Cette image est maintenant à côté des titres.');return}
  if(m==='hicos'){const L=hicoArr(U.hicoSel||theme().hico);U.hicoSel=null;putTheme({hico:[...L.filter(x=>x!==src),src]});toast('Image ajoutée à côté des titres.');return} /* image importée depuis la fenêtre */
  const L=arr(theme().stk);
  if(m==='swap'&&U.stkSel&&L.some(x=>x&&x.id===U.stkSel)){setStk(L.map(x=>x&&x.id===U.stkSel?{...x,src}:x));return}
  const id=uid();
  setStk([...L,{id,src,x:50,y:45,s:src.startsWith('e:')?14:24,r:0,f:false,o:1,l:'f',pg:''}]);
  U.stkEdit=true;U.stkSel=id;if(U.view==='moi'||U.view==='images')location.hash='aujourdhui';else paint();
}
/* une image du dossier listée mais introuvable : on ne montre pas de case cassée dans la bibliothèque */
document.addEventListener('error',e=>{const t=e.target,b=t&&t.tagName==='IMG'&&t.closest('.lib-i, .im');if(b)b.hidden=true},true);
function saveNow(){clearTimeout(lsT);try{localStorage.setItem(LS,JSON.stringify(S));return true}catch{return false}}
/* Gestes en mode édition : glisser, poignées (tourner, agrandir), deux doigts (pincer et tourner) */
const GS={p:new Map(),g:null,tap:null};
const normDeg=d=>((d%360)+540)%360-180;
const stkNode=id=>[...document.querySelectorAll('.stk')].find(e=>e.dataset.sid===id);
/* largeur de référence et limite basse d'un personnage : l'écran s'il est fixe, la page s'il défile */
function stkBox(cur,node){
  const lay=cur.sc&&node&&node.parentElement;
  return lay?{W:lay.clientWidth||innerWidth,ymax:Math.min(SC_MAX,lay.clientHeight/innerHeight*100+30)}:{W:innerWidth,ymax:130};
}
document.addEventListener('pointerdown',e=>{
  if(!U.stkEdit||!e.target.closest||!e.target.closest('#stkb,#stkf,#stkbs,#stkfs'))return;
  e.preventDefault();
  GS.p.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(GS.p.size===2){ /* deux doigts : pincer et tourner le personnage choisi, même si les doigts sont à côté */
    GS.tap=null;
    const id=GS.g?GS.g.id:U.stkSel,cur=GS.g?GS.g.cur:stkList().find(x=>x.id===id),node=id&&stkNode(id);
    if(!cur||!node||cur.lk){GS.g=null;return}
    const [a,b]=[...GS.p.values()];
    GS.g={id,node,mode:'pinch',...stkBox(cur,node),orig:GS.g?GS.g.orig:{...cur},start:{...cur},cur:{...cur},d0:Math.hypot(b.x-a.x,b.y-a.y)||1,a0:Math.atan2(b.y-a.y,b.x-a.x),m0:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
    return;
  }
  if(GS.p.size>2)return;
  const el=e.target.closest('.stk');
  if(!el){GS.g=null;GS.tap={x:e.clientX,y:e.clientY};return} /* touché à côté : on ne désélectionne qu'au relâchement, si c'était un simple tapotement */
  const id=el.dataset.sid,cur=stkList().find(x=>x.id===id);if(!cur)return;
  /* verrouillé : on peut le choisir (pour le déverrouiller) mais il ne bouge pas ; glisser dessus fait défiler la page */
  if(cur.lk){if(U.stkSel!==id){U.stkSel=id;drawStickers()}GS.g=null;GS.tap={x:e.clientX,y:e.clientY,keep:true};return}
  const h=e.target.closest('.stk-h');
  if(U.stkSel!==id){U.stkSel=id;drawStickers()}
  const node=stkNode(id);if(!node)return;
  try{node.setPointerCapture(e.pointerId)}catch{}
  const r=node.getBoundingClientRect(),c={x:r.left+r.width/2,y:r.top+r.height/2};
  GS.g={id,node,mode:h?h.dataset.h:'move',...stkBox(cur,node),orig:{...cur},start:{...cur},cur:{...cur},p0:{x:e.clientX,y:e.clientY},c,d0:Math.hypot(e.clientX-c.x,e.clientY-c.y)||1,a0:Math.atan2(e.clientY-c.y,e.clientX-c.x)};
});
document.addEventListener('pointermove',e=>{
  const g=GS.g;
  /* en mode édition, glisser à côté des personnages fait défiler la page */
  if(!g&&GS.tap&&GS.p.size===1&&GS.p.has(e.pointerId)){const p=GS.p.get(e.pointerId);main.scrollTop-=e.clientY-p.y;GS.p.set(e.pointerId,{x:e.clientX,y:e.clientY});return}
  if(!g||!GS.p.has(e.pointerId))return;
  GS.p.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const W=g.W||innerWidth,H=innerHeight,s=g.start,x={...g.cur};
  if(g.mode==='move'){x.x=s.x+(e.clientX-g.p0.x)/W*100;x.y=s.y+(e.clientY-g.p0.y)/H*100}
  else if(g.mode==='res')x.s=clamp(s.s*Math.hypot(e.clientX-g.c.x,e.clientY-g.c.y)/g.d0,3,95);
  else if(g.mode==='rot')x.r=normDeg(s.r+(Math.atan2(e.clientY-g.c.y,e.clientX-g.c.x)-g.a0)*180/Math.PI);
  else if(g.mode==='pinch'&&GS.p.size>=2){
    const [a,b]=[...GS.p.values()],m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    x.s=clamp(s.s*Math.hypot(b.x-a.x,b.y-a.y)/g.d0,3,95);x.r=normDeg(s.r+(Math.atan2(b.y-a.y,b.x-a.x)-g.a0)*180/Math.PI);
    x.x=s.x+(m.x-g.m0.x)/W*100;x.y=s.y+(m.y-g.m0.y)/H*100;
  }
  x.x=clamp(x.x,-30,130);x.y=clamp(x.y,-30,g.ymax||130);if(Math.abs(x.r)<4)x.r=0; /* petit aimant : bien droit */
  g.cur=x;liveStk(g.node,x);
});
function stkUp(e){
  if(!GS.p.has(e.pointerId))return;
  GS.p.delete(e.pointerId);
  if(GS.tap&&!GS.p.size){const t=GS.tap;GS.tap=null;if(!t.keep&&U.stkSel&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<12){U.stkSel=null;drawStickers()}}
  const g=GS.g;if(!g)return;
  if(GS.p.size===1&&g.mode==='pinch'){const [p]=[...GS.p.values()];GS.g={...g,mode:'move',start:{...g.cur},p0:{...p}};return}
  if(GS.p.size)return;
  GS.g=null;
  const c=g.cur,o=g.orig,r1=v=>Math.round(v*10)/10;
  if(['x','y','s','r'].some(k=>Math.abs(c[k]-o[k])>.05))updStk(g.id,()=>({x:r1(c.x),y:r1(c.y),s:r1(c.s),r:Math.round(c.r)}));
}
document.addEventListener('pointerup',stkUp);document.addEventListener('pointercancel',stkUp);
/* la molette au-dessus du voile d'édition fait défiler la page */
document.addEventListener('wheel',e=>{if(U.stkEdit&&e.target.closest&&e.target.closest('#stkb,#stkf'))main.scrollTop+=e.deltaY},{passive:true});
/* passe un personnage de « fixe » à « défile avec la page » (et inversement) sans qu'il bouge à l'écran */
function stkScroll(id){
  const x=stkList().find(v=>v.id===id),lay=$('#stkbs');if(!x||!lay)return;
  const R=lay.getBoundingClientRect(),W=innerWidth,H=innerHeight,r1=v=>Math.round(v*10)/10;
  if(x.sc)updStk(id,()=>({sc:false,x:r1(clamp((R.left+x.x/100*R.width)/W*100,-30,130)),y:r1(clamp((R.top+x.y/100*H)/H*100,-30,130))}));
  else updStk(id,()=>({sc:true,x:r1(clamp((x.x/100*W-R.left)/(R.width||W)*100,-30,130)),y:r1(clamp((x.y/100*H-R.top)/H*100,-30,SC_MAX))}));
}
/* curseurs de la barre : aperçu en direct, enregistré au relâchement */
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.stk;if(!k||!U.stkSel)return;const x=stkList().find(v=>v.id===U.stkSel),n=stkNode(U.stkSel);if(!x||!n)return;x[k]=k==='o'?+e.target.value/100:+e.target.value;liveStk(n,x)});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.stk;if(!k||!U.stkSel)return;const v=+e.target.value;updStk(U.stkSel,()=>({[k]:k==='o'?v/100:v}))});
/* Dossier personnages/ du projet : les images listées dans personnages/liste.json apparaissent dans la bibliothèque */
async function loadFolder(){
  if(!/^https?:$/.test(location.protocol))return;
  try{
    const r=await fetch('personnages/liste.json',{cache:'no-cache'});if(!r.ok)return;
    FOLDER=arr(await r.json()).map(v=>typeof v==='string'?{file:v.trim(),name:v.trim()}:v&&typeof v==='object'?{file:str(v.fichier||v.file,100),name:str(v.nom||v.name||v.fichier||v.file,60)}:null)
      .filter(v=>v&&FILE_RE.test(v.file)).slice(0,300);
    if(FOLDER.length)paint();
  }catch{}
}
function meStickers(){
  const t=theme(),L=stkList(),A=assets(),bk=baseOf(tState().k),uni=STK[bk]&&THEMES.find(x=>x.k===bk),src=tState().src;
  const bgo=clamp(num(t.bgo)??60,10,100);
  return `<article class="card"><div class="ch"><h3>${ic('sparkle')} Personnages et images</h3></div>
  <p class="muted sm" style="margin:0 0 10px">Pose des personnages où tu veux, puis déplace-les, agrandis-les, tourne-les, change-les ou supprime-les. ${uni?`Le thème ${esc(uni.n)} en place déjà quelques-uns.`:'Les thèmes Univers en placent déjà quelques-uns.'}</p>
  <div class="bar" style="margin:0 0 10px"><button class="btn" data-act="stkedit">${ic('sparkle',18)} Placer sur l’écran</button><button class="btn ghost" data-act="stkadd">${ic('plus',18)} Ajouter</button></div>
  ${L.length?`<div class="stklist">${L.map(x=>`<div class="stkrow"><span class="stkth" style="--es:30px">${stkBody(x.src)}</span><span class="tt sm">${stkName(x.src)?`<b>${esc(stkName(x.src))}</b> · `:''}${x.l==='f'?'Devant':'Derrière'} les cartes · ${x.sc?'défile avec la page':'fixe à l’écran'} · ${esc(pageName(x.pg))}${x.an?' · '+(ANIMS.find(a=>a[0]===x.an)||['',''])[1].toLowerCase():''}${x.lk?' · verrouillé':''}</span><button class="tog" data-act="stksel" data-id="${esc(x.id)}">Placer</button><button class="ib sm" data-act="stkrm" data-id="${esc(x.id)}" aria-label="Retirer ce personnage">${ic('trash',18)}</button></div>`).join('')}</div>`:'<p class="muted sm" style="margin:0 0 8px">Aucun personnage pour l’instant.</p>'}
  ${(()=>{const D=isCustom(tState().k)?arr(factory(bk).stk):[];return D.length||L.length?`<div class="bar" style="margin:0">${D.length?`<button class="btn sm ghost" data-act="stkreset">Remettre ceux de « ${esc(tName(bk))} »</button>`:''}${L.length?'<button class="btn sm ghost" data-act="stkclear">Tout retirer</button>':''}</div>`:''})()}
  <h4>À côté des titres</h4>
  <p class="muted sm" style="margin:0 0 8px">Une image à côté du titre de chaque page : « Bonjour … », « Ma semaine », « Notes »…</p>
  ${(()=>{const hm=hicoMode(t),many=hm==='many'||hm==='auto',H=hm==='many'?hicoArr(t.hico):hicoList();return `<div class="seg" role="group" aria-label="Image à côté des titres">${[['auto','Plusieurs images',many],['one','Une seule image',hm==='one'],['off','Aucune',hm==='off']].map(([k,l,on])=>`<button aria-pressed="${on}" data-act="hico" data-v="${k}">${l}</button>`).join('')}</div>
  ${hm==='one'?`<div class="bar hicob"><span class="stkth" style="--es:30px">${stkBody(t.hico)}</span><button class="btn sm ghost" data-act="hico" data-v="one">Changer</button></div>`
  :many?`${H.length?`<div class="hicol">${H.map((src,i)=>`<div class="hicoi"><span class="stkth" style="--es:34px">${stkBody(src)}</span><small>${HICO_PG.filter((_,j)=>j%H.length===i).map(p=>esc(HICO_N[p])).join(' · ')}</small><button class="x" data-act="hicorm" data-i="${i}" aria-label="Retirer cette image">${ic('x',14)}</button></div>`).join('')}</div>`:''}<div class="bar hicob"><button class="btn sm ghost" data-act="hico" data-v="many">${ic('plus',16)} Choisir les images</button><span class="muted sm">${!H.length?'Aucune image pour l’instant : choisis-en dans la bibliothèque.':hm==='auto'?'Pour l’instant, les images posées sur l’écran, une par page.':'Une image par page, dans cet ordre.'}</span></div>`:''}`})()}
  <h4>Image de fond</h4>
  ${t.bg&&srcOk(t.bg)?`<div class="rng"><label for="th-bgo">Intensité de l’image</label><input type="range" id="th-bgo" min="10" max="100" step="5" value="${bgo}" data-th="bgo" data-chg="th"><output id="to-bgo" for="th-bgo">${bgo} %</output></div><div class="bar" style="margin:0"><button class="btn sm ghost" data-act="stkbg">Changer</button><button class="btn sm ghost" data-act="bgoff">Retirer</button></div>`
  :`<button class="btn sm ghost" data-act="stkbg">${ic('upload',16)} Choisir une image</button>`}
  <h4>Bibliothèque d’images</h4><p class="muted sm" style="margin:0 0 8px">Toutes les images de MyPlanner (celles des thèmes et les tiennes) : les retrouver, voir où elles servent, les supprimer.</p><a class="btn sm ghost" href="#images">${ic('image',16)} Ouvrir mes images</a>
  </article>`;
}
/* ---------- Bibliothèque d'images (#images) ----------
   Toutes les images de MyPlanner au même endroit : celles fournies avec les thèmes Univers (dossier personnages/),
   celles listées dans personnages/liste.json et celles importées (gardées dans le planner et ses sauvegardes).
   Une image fournie avec l'app reste sur le serveur : la « supprimer » la retire de ta bibliothèque, de tes thèmes et des
   personnages que posent les thèmes (settings.imgGone), et on peut la remettre. Une image importée est vraiment effacée. */
const fold=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
let goneMemo=[undefined,new Set()];
function goneSet(){const a=S.meta.settings&&S.meta.settings.imgGone;if(goneMemo[0]!==a)goneMemo=[a,new Set(arr(a).filter(v=>typeof v==='string'))];return goneMemo[1]}
function libItems(){
  const out=[],seen=new Set(),gone=goneSet(),add=x=>{if(seen.has(x.src))return;seen.add(x.src);out.push({...x,gone:x.kind!=='u'&&gone.has(x.src)})};
  for(const a of assets())add({src:'u:'+a.id,kind:'u',name:str(a.name,60)||'Mon image',url:a.url,group:'Mes images',a});
  for(const k of stkOrder()){const th=THEMES.find(x=>x.k===k);for(const [f,n] of STK[k])add({src:'f:'+stkFile(k,f),kind:'t',name:n,url:persoUrl(stkFile(k,f)),group:th?th.n:k})}
  for(const f of FOLDER)add({src:'f:'+f.file,kind:'d',name:f.name||f.file,url:persoUrl(f.file),group:'Dossier « personnages »'});
  return out;
}
/* src -> thèmes qui l'utilisent (personnage posé ou image de fond) : {n, cur (thème affiché), mine (affiché ou enregistré par toi)} */
function imgUses(){
  const m=new Map(),st=tState();
  const keys=[...THEMES.map(x=>x.k),...customs().map(c=>c.k)];
  for(const k of keys){
    const t=k===st.k?st.t:tSource(k);if(!t)continue;
    const s=new Set(arr(t.stk).map(v=>v&&v.src).filter(v=>typeof v==='string'));if(typeof t.bg==='string'&&t.bg)s.add(t.bg);if(typeof t.hico==='string'&&SRC_RE.test(t.hico))s.add(t.hico);for(const h of hicoArr(t.hico))s.add(h);
    const v={n:tName(k),cur:k===st.k,mine:k===st.k||isCustom(k)};
    for(const src of s){if(!m.has(src))m.set(src,[]);m.get(src).push(v)}
  }
  return m;
}
const myUses=(uses,src)=>(uses.get(src)||[]).filter(v=>v.mine);
const imgMatch=(x,q)=>!q||fold(x.name+' '+x.group).includes(q);
function imgList(all,uses){
  const f=U.imgF||'tout';
  return all.filter(x=>f==='gone'?x.gone:!x.gone&&(f==='mes'?x.kind==='u':f==='app'?x.kind!=='u':f==='util'?myUses(uses,x.src).length>0:true));
}
function vImages(){
  if(U.imgAdd)return vImgAdd();
  const all=libItems(),uses=imgUses(),live=all.filter(x=>!x.gone),gone=all.filter(x=>x.gone),f=U.imgF==='gone'&&!gone.length?'tout':U.imgF||'tout';U.imgF=f;
  const q=fold(U.drafts.imgq),list=imgList(all,uses),sel=U.imgSel,mine=live.filter(x=>x.kind==='u');
  const chips=[['tout','Toutes',live.length],['mes','Mes images',mine.length],['app','Fournies avec l’app',live.length-mine.length],['util','Dans mes thèmes',live.filter(x=>myUses(uses,x.src).length).length],...(gone.length?[['gone','Supprimées',gone.length]]:[])];
  const groups=[];for(const x of list){let g=groups.find(v=>v.n===x.group);if(!g)groups.push(g={n:x.group,L:[]});g.L.push(x)}
  const tile=x=>{const u=myUses(uses,x.src),on=sel&&sel.has(x.src);
    return `<button class="im${on?' on':''}${x.gone?' gone':''}" data-act="imgopen" data-src="${esc(x.src)}" data-q="${esc(fold(x.name+' '+x.group))}"${imgMatch(x,q)?'':' hidden'} aria-label="${esc(x.name)}${u.length?' (dans '+u.length+' de tes thèmes)':''}"${sel?` aria-pressed="${!!on}"`:''}><span class="imb"><img src="${x.kind==='u'?x.url:esc(x.url)}" alt="" loading="lazy" decoding="async" draggable="false"></span><span class="imn">${esc(x.name)}</span>${u.length?`<i class="imu" title="Dans : ${esc(u.map(v=>v.n).join(', '))}">${ic('palette',12)}${u.length}</i>`:''}${sel?`<span class="imck">${on?ic('check',14):''}</span>`:''}</button>`};
  const body=groups.map(g=>`<section class="imgg"${g.L.some(x=>imgMatch(x,q))?'':' hidden'}><h4>${esc(g.n)} <span class="muted">${g.L.length}</span></h4><div class="imgrid">${g.L.map(tile).join('')}</div></section>`).join('');
  const none=list.some(x=>imgMatch(x,q));
  return `<header class="vh"><div><p class="sub"><a href="#moi" class="back" data-act="mtab" data-k="apparence">${ic('chevL',16)} Moi → Apparence</a></p><h1>Mes images</h1></div><div class="vh-r" style="gap:10px">${list.length?`<button class="btn ghost" data-act="imgselmode">${sel?'Annuler la sélection':`${ic('check',18)} Sélectionner`}</button>`:''}${sel?'':`<button class="btn" data-act="imgadd">${ic('plus',18)} Ajouter des images</button>`}</div></header>
  <article class="card imtools"><input id="imgq" type="search" data-draft="imgq" placeholder="Chercher une image : Pikachu, Marvel, Stitch…" autocomplete="off" value="${esc(U.drafts.imgq||'')}" aria-label="Chercher dans mes images">
  <div class="chips" style="margin:10px 0 0">${chips.map(([k,n,c])=>`<button class="chip${f===k?' on':''}" data-act="imgf" data-k="${k}" aria-pressed="${f===k}">${n} <span class="muted">${c}</span></button>`).join('')}</div>
  <p class="muted sm" style="margin:10px 0 0">${f==='gone'?'Les images fournies avec l’app que tu as supprimées. Touche-en une pour la remettre.':`${live.length} image${live.length>1?'s':''}${mine.length?` · tes ${mine.length} image${mine.length>1?'s':''} à toi occupent ${fmtMo(imgBytes())}${mode==='local'&&!IDB_OK?' (le navigateur garde environ 5 Mo pour tout ton planner)':' sur cet appareil'}`:''}. Touche une image pour la voir, la poser sur l’écran ou la supprimer.`}</p></article>
  <div class="imgs">${body}<p class="muted imnone"${none?' hidden':''}>${list.length?'Aucune image ne correspond à ta recherche.':f==='mes'?'Tu n’as pas encore ajouté d’image : touche « Ajouter des images ».':'Aucune image ici.'}</p></div>
  ${sel?`<div class="imbar" role="region" aria-label="Sélection"><b>${sel.size} sélectionnée${sel.size>1?'s':''}</b><button class="btn sm ghost" data-act="imgselall">Tout sélectionner</button>${f==='gone'?`<button class="btn sm" data-act="imgselback"${sel.size?'':' disabled'}>${ic('undo',16)} Remettre</button>`:`<button class="btn sm" data-act="imgseldel"${sel.size?'':' disabled'}>${ic('trash',16)} Supprimer</button>`}</div>`:''}`;
}
/* filtre instantané pendant qu'on tape, sans redessiner la page */
function imgFilter(){
  const q=fold(U.drafts.imgq);let any=false;
  document.querySelectorAll('.imgs .imgg').forEach(g=>{let n=0;g.querySelectorAll('.im').forEach(t=>{const ok=!q||t.dataset.q.includes(q);t.hidden=!ok;if(ok)n++});g.hidden=!n;if(n)any=true});
  const e=$('.imnone');if(e)e.hidden=any;
}
function openImg(src){
  const x=libItems().find(v=>v.src===src);if(!x)return;
  const uu=imgUses().get(src)||[],u=uu.filter(v=>v.mine),d=uu.filter(v=>!v.mine),a=x.a,kb=a?imgSize(a):0;
  const origin=x.kind==='u'?`${a.from?`Trouvée sur ${esc(a.from)}`:'Importée'}${a.at?' le '+fmtDay(ymd(new Date(a.at))):''}${a.w?` · ${a.w} × ${a.h} px`:''} · ${fmtMo(kb)}`:x.kind==='t'?`Fournie avec le thème ${esc(x.group)}`:'Dossier « personnages » du projet';
  U.imgCur=src;
  modal(`<h2>${x.kind==='u'?'Mon image':esc(x.name)}</h2>
  <div class="imd"><img src="${x.kind==='u'?x.url:esc(x.url)}" alt="${esc(x.name)}"></div>
  ${x.kind==='u'?`<label>Nom<input id="im-n" maxlength="60" data-chg="imgname" value="${esc(x.name)}" autocomplete="off"></label>`:''}
  <p class="muted sm" style="margin:8px 0 0">${origin}</p>
  <p class="sm" style="margin:6px 0 0">${x.gone?'Supprimée de ta bibliothèque.':uu.length?`${u.length?`Dans tes thèmes : <b>${esc(u.map(v=>v.n+(v.cur?' (affiché)':'')).join(', '))}</b>. `:''}${d.length?`Posée par défaut par ${d.length>1?'les thèmes':'le thème'} ${esc(d.map(v=>v.n).join(', '))}. `:''}La supprimer la retire aussi de ${uu.length>1?'ces thèmes':'ce thème'}.`:'Utilisée dans aucun thème pour l’instant.'}</p>
  <div class="bar">${x.gone?`<button class="btn" data-act="imgback">${ic('undo',18)} Remettre dans ma bibliothèque</button>`:`<button class="btn" data-act="imgplace">${ic('sparkle',18)} Poser sur l’écran</button><button class="btn ghost" data-act="imgbg">Mettre en fond</button><button class="btn ghost" data-act="imgrm">${ic('trash',18)} Supprimer</button>`}<button class="btn ghost" data-act="close">Fermer</button></div>`,'im-modal');
}
/* supprime plusieurs images d'un coup ; renvoie de quoi tout annuler */
function imgDelete(srcs){
  const set=new Set(srcs.filter(s=>typeof s==='string'&&SRC_RE.test(s)));if(!set.size)return null;
  const clean=x=>{const h=Array.isArray(x.hico)?hicoArr(x.hico).filter(v=>!set.has(v)):null;
    return {...x,stk:arr(x.stk).filter(v=>!(v&&set.has(v.src))),...(set.has(x.bg)?{bg:''}:{}),...(set.has(x.hico)?{hico:'off'}:{}),...(h?{hico:h.length?h:'off'}:{})}};
  const prevSet=clone(S.meta.settings||{}),metaPrev={},ts={};
  for(const [k,v] of Object.entries(tSaved()))ts[k]=savedT(v)?{...v,t:clean(v.t)}:v;
  for(const s of set)if(s.startsWith('u:')){const id=s.slice(2);if(S.meta[id]){metaPrev[id]=S.meta[id];put('meta',id,undefined,true)}}
  const gone=[...new Set([...arr(cfg().imgGone),...[...set].filter(s=>s.startsWith('f:'))])].slice(-600);
  putSet({theme:clean(cfg().theme),tsaved:ts,imgGone:gone});
  return ()=>{for(const [id,a] of Object.entries(metaPrev))put('meta',id,a,true);put('meta','settings',prevSet)};
}
function imgRestore(srcs){
  const set=new Set(srcs),prevSet=clone(S.meta.settings||{}),k=tState().k,g=arr(cfg().imgGone).filter(s=>!set.has(s));
  if(isCustom(k))putSet({imgGone:g});
  else{S.meta.settings={...S.meta.settings,imgGone:g};putTheme({stk:clone(arr(factory(k).stk))})} /* thème de base : ses personnages reviennent à leur place, d'un seul coup */
  return ()=>put('meta','settings',prevSet);
}
const nImg=n=>`${n} image${n>1?'s':''}`;
/* ---------- Ajouter des images : recherche sur internet, ou fichiers de l'appareil ----------
   Avec le serveur MyPlanner (server.js), il cherche sur pngmart, pngall, pngimg, Wikimedia Commons et parmi les Pokémon, puis
   relaie les images (le navigateur n'a pas le droit de lire ces sites lui-même). Sans serveur, on interroge directement les
   deux sources qui l'autorisent : les Pokémon (PokeAPI) et Wikimedia Commons. */
const ISRC={pokemon:'Pokémon',pngmart:'pngmart.com',pngall:'pngall.com',pngimg:'pngimg.com',wikimedia:'Wikimedia Commons'};
const PROXY_IMG=/^api\/img\/get\?[\w%.~&=+-]{1,2400}$/;
const WEB_IMG=/^https:\/\/(upload\.wikimedia\.org\/wikipedia\/(?:commons|en|fr)\/|raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/)[^\s"'<>\\]{1,600}$/i;
const ADD_ONLY='L’ajout d’images marche dans ta version de MyPlanner hébergée sur ton ordinateur ou ton serveur.';
const POKE_ART='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/';
let POKE=null;
async function pokeList(){if(!POKE){try{const r=await fetch('pokemon.json');POKE=r.ok?arr(await r.json()):[]}catch{POKE=[]}}return POKE}
function pokeHits(L,q){
  const f=fold(q);if(f.length<3)return [];
  const hits=[];
  for(const v of L){
    if(!Array.isArray(v)||!Number.isInteger(v[0]))continue;
    const a=fold(v[1]),b=fold(v[2]);if(!a||!b)continue;
    const s=a===f||b===f?0:a.startsWith(f)||b.startsWith(f)?1:a.includes(f)||b.includes(f)?2:f.includes(a)||f.includes(b)?3:-1;
    if(s>=0)hits.push([s,v[0],str(v[1],40)]);
  }
  return hits.sort((x,y)=>x[0]-y[0]||x[1]-y[1]).slice(0,4).flatMap(([,id,n])=>[[`official-artwork/${id}.png`,n],[`home/${id}.png`,n+' (3D)'],[`official-artwork/shiny/${id}.png`,n+' (chromatique)']]
    .map(([p,t])=>({site:'pokeapi.co',title:t,thumb:POKE_ART+p,full:[POKE_ART+p],orig:POKE_ART+p})));
}
async function wikiImgs(q){
  const r=await fetch('https://commons.wikimedia.org/w/api.php?'+new URLSearchParams({origin:'*',action:'query',format:'json',generator:'search',gsrsearch:q+' filetype:bitmap',gsrnamespace:'6',gsrlimit:'24',prop:'imageinfo',iiprop:'url|mime',iiurlwidth:'960'}),{credentials:'omit'});
  const j=await r.json();if(!j||j.error)throw new Error('wikimedia');
  return Object.values(j.query&&j.query.pages||{}).sort((a,b)=>(a.index||0)-(b.index||0)).map(p=>({p,ii:p.imageinfo&&p.imageinfo[0]}))
    .filter(({ii})=>ii&&/^image\/(png|jpeg|webp|gif)$/.test(ii.mime)&&WEB_IMG.test(ii.thumburl||''))
    .map(({p,ii})=>({site:'commons.wikimedia.org',title:str(String(p.title||'').replace(/^File:/,'').replace(/\.\w{3,4}$/,'').replace(/_+/g,' '),60),thumb:ii.thumburl.replace(/\/960px-/,'/330px-'),full:[ii.thumburl],orig:str(ii.url,400)}));
}
async function isServer(q){
  const r=await fetch('api/img/search?q='+encodeURIComponent(q),{cache:'no-store',headers:{'x-app-password':lsGet(LS_PASS)||''}});
  if(r.status===401){try{localStorage.removeItem(LS_PASS)}catch{}AI=null;throw Object.assign(new Error('pass'),{code:'pass'})}
  if(r.status===429)throw Object.assign(new Error('rate'),{code:'rate'});
  if(!r.ok)throw new Error('serveur');
  const j=await r.json();
  const list=arr(j&&j.results).filter(x=>x&&ISRC[x.k]&&PROXY_IMG.test(String(x.thumb))&&PROXY_IMG.test(String(x.full)))
    .map((x,i)=>({id:'s'+i,k:x.k,site:str(x.site,60),title:str(x.title,60)||ISRC[x.k],thumb:x.thumb,full:[x.full],orig:str(x.orig,400)}));
  return {q,list,sources:j&&j.sources&&typeof j.sources==='object'?j.sources:{}};
}
async function isWeb(q){
  const sources={},list=[];
  const [pk,wk]=await Promise.allSettled([pokeList().then(L=>pokeHits(L,q)),wikiImgs(q)]);
  for(const [k,s] of [['pokemon',pk],['wikimedia',wk]]){
    if(s.status==='fulfilled'){sources[k]={n:s.value.length};s.value.forEach((x,i)=>list.push({...x,k,id:k[0]+i}))}
    else sources[k]={n:0,error:true};
  }
  return {q,list,sources,web:true};
}
const isSrv=()=>!!(SRV&&SRV.img);
const isNeedPass=()=>isSrv()&&SRV.imgPass&&!lsGet(LS_PASS);
async function isRun(q){
  q=String(q||'').trim().slice(0,60);
  if(!q){toast('Écris ce que tu cherches : pikachu, stitch, licorne…');return}
  if(U.isBusy)return;
  if(isNeedPass()){toast('Entre d’abord le mot de passe de ton serveur.');const e=$('#imgp');if(e)e.focus();return}
  U.isBusy=true;U.isSel=new Set();U.isr={q,list:[],sources:{}};paint();
  let r;
  try{r=isSrv()?await isServer(q):await isWeb(q)}
  catch(e){r={q,list:[],sources:{},err:e&&e.code||'net'}}
  U.isBusy=false;U.isr=r;paint();
}
/* télécharge une image (la première adresse qui répond) */
async function fetchImg(urls){
  for(const u of urls){
    if(!PROXY_IMG.test(u)&&!WEB_IMG.test(u))continue;
    try{const r=await fetch(u,{credentials:'omit'});if(r.ok){const b=await r.blob();if(b.size>0&&b.size<25e6)return b}}catch{}
  }
  throw new Error('introuvable');
}
/* ajoute plusieurs images (3 à la fois), avec la progression dans la barre du bas ; get(x) donne le fichier de chaque élément */
async function addMany(L,get,info){
  if(mode!=='local'){toast(ADD_ONLY);return []}
  if(U.isAdd||!L.length)return [];
  U.isAdd={n:L.length,d:0};paint();
  const added=[],q=[...L];let full=false,fail=0;
  const work=async()=>{while(q.length&&!full){
    const x=q.shift();
    try{const id=await addImage(await get(x),info(x));if(id)added.push([x,'u:'+id]);else fail++}
    catch(e){if(e&&e.code==='full')full=true;else fail++}
    if(U.isAdd)U.isAdd.d++;paint();
  }};
  await Promise.all([work(),work(),work()]);
  U.isAdd=null;saveNow();paint();
  const n=added.length,srcs=added.map(v=>v[1]);
  if(!n)toast(full?FULL_MSG:L.length>1?'Impossible de récupérer ces images. Essaie-en d’autres.':'Impossible de récupérer cette image. Essaie-en une autre.');
  else toast(`${nImg(n)} ajoutée${n>1?'s':''} à ta bibliothèque${fail?` (${fail>1?`${fail} n’ont pas pu être ajoutées`:'1 n’a pas pu être ajoutée'})`:''}${full?' ; plus de place pour les autres':''}.`,()=>{imgDelete(srcs);paint()});
  return added.map(v=>v[0]);
}
async function isAddSel(){
  const R=U.isr,sel=U.isSel;if(!R||!sel)return;
  const done=await addMany(R.list.filter(x=>sel.has(x.id)),x=>fetchImg(x.full),x=>({name:x.title,from:x.site,orig:x.orig}));
  for(const x of done)sel.delete(x.id);
  paint();
}
function vImgAdd(){
  const R=U.isr,sel=U.isSel||new Set(),A=U.isAdd,srv=isSrv();
  const had=new Set(assets().map(a=>a.orig).filter(Boolean));
  const tile=x=>{const h=!!x.orig&&had.has(x.orig),on=!h&&sel.has(x.id);
    return `<button class="im isr${on?' on':''}${h?' had':''}" data-act="issel" data-id="${esc(x.id)}" aria-pressed="${on}" aria-label="${esc(x.title)}${h?' (déjà dans ta bibliothèque)':''}"${h?' disabled':''}><span class="imb"><img src="${esc(x.thumb)}" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer"></span><span class="imn">${esc(x.title)}</span><span class="imck">${on||h?ic('check',14):''}</span>${h?'<i class="imu">Ajoutée</i>':''}</button>`};
  let res='';
  if(U.isBusy&&R)res=`<p class="muted isst" role="status">${ic('search',16)} Recherche de « ${esc(R.q)} »…</p>`;
  else if(R&&R.err)res=`<p class="isst" role="status">${R.err==='pass'?'Mot de passe incorrect : entre-le à nouveau ci-dessus.':R.err==='rate'?'Beaucoup de recherches d’un coup : attends quelques minutes.':'La recherche n’a pas abouti. Vérifie ta connexion et réessaie.'}</p>`;
  else if(R){
    const st=Object.keys(ISRC).filter(k=>R.sources[k]).map(k=>{const s=R.sources[k];return `<span${s.error?' class="off"':''}>${ISRC[k]} ${s.error?'(indisponible)':+s.n||0}</span>`}).join(' · ');
    const groups=Object.keys(ISRC).map(k=>[k,R.list.filter(x=>x.k===k)]).filter(([,L])=>L.length);
    res=`<p class="muted sm isst" role="status">${R.list.length?`${R.list.length} image${R.list.length>1?'s':''} pour « ${esc(R.q)} ».`:`Aucune image pour « ${esc(R.q)} ». Essaie un autre mot, ou en anglais.`}${st?`<br>${st}`:''}</p>
    <div class="imgs">${groups.map(([k,L])=>`<section class="imgg"><h4>${ISRC[k]} <span class="muted">${L.length}</span></h4><div class="imgrid">${L.map(tile).join('')}</div></section>`).join('')}</div>`;
  }
  const n=sel.size,bar=A?`<div class="imbar" role="status"><b>Ajout en cours… ${A.d} / ${A.n}</b><progress max="${A.n}" value="${A.d}"></progress></div>`
    :n?`<div class="imbar" role="region" aria-label="Sélection"><b>${n} sélectionnée${n>1?'s':''}</b><button class="btn sm ghost" data-act="isnone">Tout désélectionner</button><button class="btn sm" data-act="isadd">${ic('plus',16)} Ajouter à ma bibliothèque</button></div>`:'';
  const pass=isNeedPass()?`<article class="card"><h2>Mot de passe du serveur</h2><p class="muted" style="margin-top:0">Ton serveur MyPlanner est protégé par un mot de passe (APP_PASSWORD). Entre-le une fois sur cet appareil pour chercher des images.</p><form data-form="imgpass" class="add" style="margin:0"><input type="password" id="imgp" autocomplete="current-password" placeholder="Mot de passe" aria-label="Mot de passe du serveur"><button class="btn">Valider</button></form></article>`:'';
  return `<header class="vh"><div><p class="sub"><a href="#images" class="back" data-act="imgaddoff">${ic('chevL',16)} Mes images</a></p><h1>Ajouter des images</h1></div><button class="btn ghost" data-act="imgaddoff">${ic('check',18)} Terminé</button></header>
  ${mode!=='local'?`<article class="card"><p class="muted" style="margin:0">${ADD_ONLY}</p></article>`:`${pass}<article class="card imtools">
  <form data-form="isearch" class="add" role="search" style="margin:0"><input id="isq" type="search" data-draft="isq" maxlength="60" placeholder="Pikachu, Stitch, Totoro, licorne…" autocomplete="off" enterkeyhint="search" value="${esc(U.drafts.isq||'')}" aria-label="Chercher des images sur internet"><button class="btn"${U.isBusy?' disabled':''}>${ic('search',18)} Chercher</button></form>
  <p class="hint" style="margin:8px 0 0">${srv?'Cherche sur pngmart, pngall, pngimg, Wikimedia Commons et parmi les Pokémon.':'Sans le serveur MyPlanner, la recherche se limite aux Pokémon et à Wikimedia Commons (voir LISEZMOI.md pour lancer le serveur).'} Ces sites sont en anglais : « Frozen » trouve plus que « La Reine des neiges ». Touche les images qui te plaisent, puis « Ajouter ».</p>
  <div class="bar" style="margin:10px 0 0"><label class="btn sm ghost">${ic('upload',16)} Depuis l’appareil<input type="file" accept="image/*" multiple data-chg="imgfiles" hidden></label></div></article>${res}`}
  ${bar}`;
}
/* ---------- Thèmes enregistrés ----------
   settings.theme  : le thème affiché, modifié en direct. theme.preset dit d'où il vient : un thème de base ('magenta', 'pokemon'…)
                     ou un thème perso ('c-…').
   settings.tsaved : la version enregistrée des thèmes, { magenta:{t}, 'c-…':{t,name,base,created} }. Un thème de base absent
                     de tsaved garde ses réglages d'origine.
   Chaque changement du thème affiché y est enregistré aussitôt (autoKeep) ; « Annuler les changements » (thBack) remet
   l'état d'avant les changements de la session. */
const TKEYS=['c1','c2','c3','text','tc','tsh','blur','glass','radius','font','hfont','num','deco','skin','hx','stk','bg','bgo','hico'];
const TND={stk:[],bg:'',bgo:60,hico:'off'};
/* Image à côté des titres (theme.hico) : 'off' (par défaut, « Aucune ») ; 'auto' = les images posées par le thème, une par page ;
   une image choisie (src) ; ou plusieurs images choisies ([src…]), une par page dans cet ordre */
const hicoArr=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&srcOk(x)))].slice(0,24):[];
const hicoMode=t=>{const v=t.hico??TND.hico;return v==='off'?'off':hicoArr(v).length?'many':typeof v==='string'&&v!=='auto'&&srcOk(v)?'one':'auto'};
const HICO_N={aujourdhui:'Dashboard',semaine:'Ma semaine',notes:'Notes',coachs:'Coachs',objectifs:'Objectifs',moi:'Moi',livres:'Mes livres',images:'Mes images',recap:'Mon récap'};
const hicoList=()=>[...new Set(stkList().map(x=>x.src))];
const HICO_PG=['aujourdhui','semaine','notes','coachs','objectifs','moi','livres','images','recap'];
function hicoSrc(v){
  const t=theme(),m=hicoMode(t);
  if(m==='off')return '';
  if(m==='one')return t.hico;
  if(m==='many'){const L=hicoArr(t.hico);return L[Math.max(0,HICO_PG.indexOf(v))%L.length]}
  const L=hicoList();return L.length?L[Math.max(0,HICO_PG.indexOf(v))%L.length]:'';
}
function titleIco(){
  const h=view.querySelector('.vh h1'),src=h&&hicoSrc(U.view);
  if(src)h.insertAdjacentHTML('beforeend',`<span class="hico" aria-hidden="true">${stkBody(src)}</span>`);
}
const isCustom=k=>typeof k==='string'&&/^c-[\w-]{1,40}$/.test(k);
function tSaved(){const v=S.meta.settings&&S.meta.settings.tsaved;return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}
const savedT=v=>v&&typeof v==='object'&&v.t&&typeof v.t==='object'&&!Array.isArray(v.t)?v.t:null;
function customs(){
  return Object.entries(tSaved()).filter(([k,v])=>isCustom(k)&&savedT(v))
    .map(([k,v])=>({k,n:str(v.name,30)||'Mon thème',base:THEMES.some(x=>x.k===v.base)?v.base:'magenta',t:v.t,created:+v.created||0}))
    .sort((a,b)=>a.created-b.created);
}
function pickT(t){const o={};for(const k of TKEYS)if(t[k]!==undefined)o[k]=clone(t[k]);return o}
function factory(k){ /* réglages d'origine d'un thème de base */
  const x=THEMES.find(t=>t.k===k)||THEMES[0],b={...TDEF,...TND,c1:x.c[0],c2:x.c[1],c3:x.c[2]};
  if(x.st)Object.assign(b,ST0,{blur:8},x.st,{stk:stkDefaults(x.k)});
  b.skin=skinOf(b);b.hx=hxOf(b);
  return b;
}
function tSource(k){ /* version enregistrée du thème k : un thème de base est toujours celui d'origine ; null si c'est un thème perso qui n'existe plus */
  if(!isCustom(k))return factory(k);
  const t=savedT(tSaved()[k]);
  return t?{...TDEF,...TND,...t}:null;
}
const r1=v=>Math.round((+v||0)*10)/10;
function tnorm(t){ /* empreinte comparable d'un thème (sans les identifiants des personnages) */
  const o={};
  for(const k of TKEYS){
    let v=t[k]??TND[k]??TDEF[k];
    if(k==='skin')v=skinOf(t);
    else if(k==='hx')v=hxOf(t);
    else if(k==='stk')v=arr(v).filter(x=>x&&typeof x==='object'&&srcOk(x.src)).map(x=>[x.src,r1(x.x),r1(x.y),r1(x.s),Math.round(+x.r||0),!!x.f,r1(x.o??1),x.l==='f'?'f':'b',x.pg||'',x.sc?1:0,x.an||'',x.lk?1:0]);
    else if(k==='hico')v=v==='off'?'off':hicoArr(v).length?'L:'+hicoArr(v).join('|'):typeof v==='string'&&v!=='auto'&&srcOk(v)?v:'auto';
    else if(k==='bg')v=srcOk(v)&&!String(v).startsWith('e:')?v:'';
    else if(k==='c1'||k==='c2'||k==='c3'||k==='tc')v=String(v).toLowerCase();
    else if(typeof v==='string'&&v!==''&&!isNaN(v))v=+v;
    o[k]=v;
  }
  return JSON.stringify(o);
}
function tState(){
  const t=theme(),k=isCustom(t.preset)||THEMES.some(x=>x.k===t.preset)?t.preset:'magenta',src=tSource(k),cur=tnorm(t);
  return {t,k,src,cur,dirty:!src||cur!==tnorm(src)};
}
const baseOf=k=>isCustom(k)?((customs().find(c=>c.k===k)||{}).base||'magenta'):k;
function tName(k){if(isCustom(k)){const c=customs().find(x=>x.k===k);return c?c.n:'Mon thème'}return (THEMES.find(x=>x.k===k)||THEMES[0]).n}
function withSaved(k,v){const o={...tSaved()};if(v===undefined)delete o[k];else o[k]=v;return o}
function freeName(n){const used=new Set(customs().map(c=>c.n));let r=n;for(let i=2;used.has(r);i++)r=`${n} ${i}`;return r}
/* Les thèmes de base (Magenta, Naruto…) ne changent jamais. Le premier changement fait sur l'un d'eux (couleurs, police,
   personnages, images…) crée un thème perso « Naruto perso » qui reçoit ce changement et devient le thème affiché.
   Un thème perso enregistre chaque changement aussitôt, sans poser de question.
   (La barre « Garder / Créer un thème perso / Annuler » ne reste que pour un cas rare : un thème perso qui ne correspond plus
   à sa version enregistrée, par exemple après un import.) */
function autoKeep(prev){
  const st=tState(),k=st.k;
  if(!st.dirty||!st.src)return; /* thème perso supprimé : on ne le recrée pas */
  if(isCustom(k)){S.meta.settings={...S.meta.settings,tsaved:withSaved(k,{...tSaved()[k],t:pickT(st.t),at:Date.now()})};return}
  if(sysW)return; /* themeFix s'en occupe juste après */
  if(customs().length>=40){forked={full:1};return}
  const id='c-'+uid(),name=freeName(tName(k)+' perso'),p=prev&&typeof prev==='object'?prev:{},now=Date.now();
  S.meta.settings={...S.meta.settings,theme:{...S.meta.settings.theme,preset:id},tsaved:withSaved(id,{t:pickT(st.t),name,base:k,created:now,at:now})};
  thBack={...thBack,[id]:pickT(factory(k))};thSave(); /* « Annuler les changements » le remet comme le thème de base */
  forked={id,from:k,name,prev:{theme:clone(p.theme||{}),tsaved:clone(p.tsaved||{})}};
}
/* Avant, un thème de base pouvait garder tes changements. Au démarrage et après un import, chacun de ces thèmes modifiés
   devient un thème perso « X perso » (le thème affiché le suit). Un thème de base affiché qui ne correspond plus à son
   original (par exemple après une mise à jour de MyPlanner) reprend ses réglages d'origine. */
function themeFix(){
  const s=S.meta.settings;if(!s||!canWrite())return;
  const sv={...tSaved()},used=new Set(customs().map(c=>c.n)),made=[];
  let th=s.theme&&typeof s.theme==='object'?{...s.theme}:null,ch=false;
  /* images retirées de MyPlanner (fichiers de personnages/ qui n'existent plus) : enlevées des thèmes */
  const known=new Set(Object.entries(STK).flatMap(([k,L])=>L.map(([f])=>'f:'+stkFile(k,f)))),ok=v=>typeof v!=='string'||!v.startsWith('f:')||known.has(v);
  const cleanF=t=>{
    if(!t||typeof t!=='object')return t;let o=t;
    const L=arr(t.stk),K=L.filter(x=>!x||ok(x.src));if(K.length!==L.length)o={...o,stk:K};
    if(Array.isArray(t.hico)&&!t.hico.every(ok)){const h=t.hico.filter(ok);o={...o,hico:h.length?h:'off'}}else if(!ok(t.hico))o={...o,hico:'off'};
    if(!ok(t.bg))o={...o,bg:''};
    return o;
  };
  for(const [k,v] of Object.entries(sv)){const t=isCustom(k)&&savedT(v),c=t&&cleanF(t);if(c&&c!==t){sv[k]={...v,t:c};ch=true}}
  if(th){const c=cleanF(th);if(c!==th){th=c;ch=true}}
  for(const [k,v] of Object.entries(sv)){
    if(isCustom(k))continue;
    delete sv[k];ch=true;
    const t=savedT(v),x=THEMES.find(q=>q.k===k);
    /* avant, « Plusieurs images » (auto) était le choix par défaut à côté des titres : ce n'est pas un changement */
    if(!t||!x||tnorm({...TDEF,...TND,...t,...(t.hico==='auto'?{hico:TND.hico}:{})})===tnorm(factory(k))||Object.keys(sv).filter(isCustom).length>=40)continue;
    let n=x.n+' perso';for(let i=2;used.has(n);i++)n=`${x.n} perso ${i}`;used.add(n);
    const id='c-'+uid();sv[id]={t,name:n,base:k,created:+v.at||Date.now(),at:Date.now()};made.push(n);
    if(th&&th.preset===k)th={...th,preset:id};
  }
  if(th&&THEMES.some(x=>x.k===th.preset)&&tnorm({...TDEF,...th})!==tnorm(factory(th.preset))){th={...pickT(factory(th.preset)),preset:th.preset,...(th.zoom!==undefined?{zoom:th.zoom}:{})};ch=true}
  if(!ch)return;
  sysW++;try{put('meta','settings',{...s,tsaved:sv,...(th?{theme:th}:{})},true)}finally{sysW--}
  if(made.length)toast(`Les thèmes de base ne se modifient plus : tes changements sont gardés dans ${made.map(n=>`« ${n} »`).join(', ')}.`);
}
/* « Annuler les changements » : chaque thème garde, pour la session, son état d'avant ton premier changement
   (pris juste avant que les réglages changent). La session dure tant que l'onglet ou l'app reste ouvert, même si la page se recharge. */
const SS_THB='myplanner-thback';
let thBack={};
try{const v=JSON.parse(sessionStorage.getItem(SS_THB)||'null');if(v&&typeof v==='object'&&!Array.isArray(v))thBack=v}catch{}
function thSave(){try{sessionStorage.setItem(SS_THB,JSON.stringify(thBack))}catch{}}
function thSnap(){
  if(!S.meta.settings)return;
  const st=tState();if(thBack[st.k]||!st.src||!isCustom(st.k))return;
  thBack={...thBack,[st.k]:pickT(st.t)};thSave();
}
function thForget(){thBack={};try{sessionStorage.removeItem(SS_THB)}catch{}}
const thBackOf=st=>{const b=thBack[st.k];return b&&typeof b==='object'&&!st.dirty&&tnorm(b)!==st.cur?b:null};
function applyK(k){ /* affiche la version enregistrée du thème k (la taille du contenu reste celle de l'appareil) */
  const src=tSource(k);if(!src)return false;
  U.stkSel=null;U.later=null;
  return putSet({theme:{...pickT(src),preset:k,zoom:theme().zoom}});
}
function keepChanges(){
  const st=tState();if(!st.src)return false;
  if(!isCustom(st.k))return createCustom(freeName(tName(st.k)+' perso'));
  const prev=clone(tSaved()),old=isCustom(st.k)?tSaved()[st.k]:{};
  const ok=putSet({tsaved:withSaved(st.k,{...old,t:pickT(st.t),at:Date.now()})});
  if(ok)toast(`Changements gardés dans « ${tName(st.k)} ».`,()=>putSet({tsaved:prev}));
  return ok;
}
function createCustom(name){
  const st=tState(),id='c-'+uid(),from=tName(st.k);
  if(customs().length>=40){toast('Tu as déjà 40 thèmes perso : supprimes-en un d’abord.');return false}
  const ok=putSet({tsaved:withSaved(id,{t:pickT(st.t),name,base:baseOf(st.k),created:Date.now()}),theme:{...cfg().theme,preset:id}});
  if(ok){U.later=null;toast(isCustom(st.k)||!st.dirty?`Thème « ${name} » créé.`:`Thème « ${name} » créé. « ${from} » reste comme avant.`)}
  return ok;
}
function askName(rename,then){
  const st=tState(),k=st.k;U.tname={rename:rename?k:null,then:then||null};
  let n=rename?tName(k):tName(baseOf(k))+' perso';
  if(!rename){const used=new Set(customs().map(c=>c.n)),b=n;for(let i=2;used.has(n);i++)n=`${b} ${i}`}
  modal(`<h2>${rename?'Renommer le thème':'Nouveau thème perso'}</h2>${rename?'':`<p class="muted" style="margin-top:0">Il garde tout ce que tu vois maintenant : couleurs, polices, personnages et leur place, image de fond.${st.dirty&&!isCustom(k)?` « ${esc(tName(k))} » reste comme avant.`:''}</p>`}
  <form data-form="tname"><label>Nom du thème<input id="tname" maxlength="30" autocomplete="off" value="${esc(n)}"></label>
  <div class="bar"><button class="btn">${rename?'Renommer':'Créer le thème'}</button><button type="button" class="btn ghost" data-act="close">Annuler</button></div></form>`);
  const i=$('#tname');if(i)i.select();
}
function askSave(then){ /* avant de changer de thème avec des changements non enregistrés */
  const st=tState();U.next=then;
  modal(`<h2>Garder tes changements ?</h2><p>Tu as modifié « ${esc(tName(st.k))} » sans l’enregistrer.</p>
  <div class="bar">${st.src?`<button class="btn" data-act="tkeep" data-then="1">${isCustom(st.k)?'Enregistrer':`Garder dans « ${esc(tName(st.k))} »`}</button>`:''}<button class="btn ghost" data-act="tnew" data-then="1">Créer un thème perso</button><button class="btn ghost" data-act="tdrop">Ne pas les garder</button><button class="btn ghost" data-act="close">Annuler</button></div>`);
}
function saveBtns(st,sm){
  const c=sm?' sm':'',cu=isCustom(st.k);
  return (st.src&&cu?`<button class="btn${c}" data-act="tkeep">Enregistrer</button>`:'')+
    `<button class="btn ghost${c}" data-act="tnew">${cu?'Enregistrer comme nouveau thème':'Créer un thème perso'}</button>`+
    (st.src?`<button class="btn ghost${c}" data-act="thundo">Annuler les changements</button>`:'');
}
/* Barre « tu as modifié ce thème » : en bas de l'écran, sur toutes les pages, jusqu'à ce que tu choisisses (ou « plus tard ») */
if(!document.getElementById('savebar')){const e=document.createElement('div');e.id='savebar';e.hidden=true;e.setAttribute('role','region');e.setAttribute('aria-label','Changements du thème');document.body.appendChild(e)}
let sbHtml='';
function drawSaveBar(){
  const st=tState(),show=mode!=='loading'&&st.dirty&&!U.stkEdit&&U.later!==st.cur;
  const html=show?`<p><b>Tu as modifié « ${esc(tName(st.k))} ».</b> Que veux-tu faire de ces changements ?</p><div class="sbr">${saveBtns(st,true)}<button class="ib sm" data-act="thlater" aria-label="Plus tard">${ic('x',18)}</button></div>`:'';
  if(html!==sbHtml){sbHtml=html;const b=$('#savebar');b.innerHTML=html;b.hidden=!html;document.body.classList.toggle('saving',!!html)}
}
function tileImg(k){
  const s=tSource(k),x=s&&arr(s.stk).find(v=>v&&srcOk(v.src)&&!String(v.src).startsWith('e:'));
  return x?(x.src.startsWith('u:')?imgUrl(x.src.slice(2)):persoUrl(x.src.slice(2))):'';
}
/* Vignette d'un thème ; pour les Univers : motif + emblème, et le nom écrit dans la police des titres du thème */
function themeTile(x,t){
  const img=tileImg(x.k);
  const on=t.preset===x.k,d=x.st&&DECOS[x.st.deco],h=x.st&&x.st.hfont&&FONTS.find(f=>f.k===x.st.hfont);
  if(d)decoVars();
  if(h)loadFont(h.k,h.css);
  const tc=x.st&&!textLight(hex(x.c[0]),hex(x.c[2]),x.st.text)?'rgba(40,20,30,.55)':'rgba(255,255,255,.6)';
  const deco=d?`;--tp:var(--p-${x.st.deco});--ts:${Math.round(d.s*.5)}px;--tc:${tc}${d.w?`;--tw:var(--w-${x.st.deco})`:''}`:'';
  return `<button class="theme${on?' on':''}" data-act="preset" data-k="${x.k}" aria-pressed="${on}"><i class="${d?'tdeco':''}${d&&d.w&&!img?' tem':''}" style="background:radial-gradient(90% 80% at 0 0,${x.c[1]},transparent 70%),linear-gradient(160deg,${x.c[0]},${x.c[2]})${deco}">${img?`<img class="tim" src="${img}" alt="" loading="lazy" draggable="false">`:''}</i><span${h?` style="font-family:'${h.k}',sans-serif;font-weight:${h.one?400:700}"`:''}>${esc(x.n)}</span></button>`;
}
const fmtTh=(k,v)=>k==='radius'||k==='blur'?`${v} px`:`${v} %`;
function tCurrent(t){ /* thème actif : son nom, son état et ce qu'on peut en faire */
  const st=tState(),cu=isCustom(st.k),back=thBackOf(st);
  const state=st.dirty?'changements pas encore enregistrés':cu?'thème perso, tes changements y sont enregistrés automatiquement':'thème de base, il reste toujours comme à l’origine. Si tu y changes quelque chose (couleurs, police, personnages, images…), un thème perso est créé avec ton changement';
  const tools=cu?'<button class="btn ghost sm" data-act="trename">Renommer</button><button class="btn ghost sm" data-act="thdel">Supprimer ce thème</button>':!st.dirty?'<button class="btn ghost sm" data-act="tnew">Copier en thème perso</button>':'';
  const later=st.dirty&&U.later===st.cur; /* la barre du bas est fermée : les choix sont ici */
  const undo=back?`<button class="btn ghost sm" data-act="thback" title="Remet « ${esc(tName(st.k))} » comme il était avant tes changements depuis l’ouverture de l’app">${ic('undo',16)} Annuler les changements</button>`:'';
  return `<div class="tcur${st.dirty?' dirty':''}"><div class="tcl"><p>Thème actif : <b>${esc(tName(st.k))}</b> · ${state}${st.dirty&&!later?' (choisis en bas de l’écran)':''}</p>${undo}</div>${later?`<div class="bar">${saveBtns(st,true)}</div>`:''}${tools?`<div class="bar">${tools}</div>`:''}</div>`;
}
function meLook(){
  const t=theme(),s=cfg(),C=customs();
  const rng=(k,n,a,b,st)=>`<div class="rng"><label for="th-${k}">${n}</label><input type="range" id="th-${k}" min="${a}" max="${b}" step="${st}" value="${clamp(t[k],a,b)}" data-th="${k}" data-chg="th"><output id="to-${k}" for="th-${k}">${fmtTh(k,clamp(t[k],a,b))}</output></div>`;
  return `<section class="top"><div class="stack">
  <article class="card"><div class="ch"><h3>${ic('palette')} Thème</h3></div>
  ${tCurrent(t)}
  ${C.length?`<h4>Mes thèmes</h4><div class="themes uni">${C.map(c=>themeTile({k:c.k,n:c.n,c:['c1','c2','c3'].map(q=>toHex(hex(c.t[q])||hex(TDEF[q]))),st:{deco:DECOS[c.t.deco]?c.t.deco:'',hfont:typeof c.t.hfont==='string'?c.t.hfont:'',text:c.t.text}},t)).join('')}</div>`:''}
  <h4>Thèmes</h4>
  <div class="themes">${THEMES.filter(x=>!x.st).map(x=>themeTile(x,t)).join('')}</div>
  <h4>Univers</h4>
  <div class="chips unif" role="group" aria-label="Catégories d’univers">${[{k:'',n:'Tous'},...uniCats()].map(c=>`<button class="chip${U.uni===c.k?' on':''}" data-act="unicat" data-k="${c.k}" aria-pressed="${U.uni===c.k}">${esc(c.n)}${c.L?`<small>${c.L.length}</small>`:''}</button>`).join('')}</div>
  ${uniCats().filter(c=>!U.uni||c.k===U.uni).map(c=>`<h5 class="unih">${esc(c.n)}</h5><div class="themes uni">${c.L.map(x=>themeTile(x,t)).join('')}</div>`).join('')}
  <h4>Tes couleurs</h4>
  <div class="colors">${[['c1','Principale'],['c2','Lumière'],['c3','Profondeur']].map(([k,n])=>`<label>${n}<input type="color" id="th-${k}" data-th="${k}" data-chg="th" value="${esc(toHex(hex(t[k])||hex(TDEF[k])))}"></label>`).join('')}</div>
  <h4>Couleur du texte</h4>
  <div class="seg">${[['auto','Automatique'],['light','Blanc'],['dark','Foncé'],['custom','Au choix']].map(([k,n])=>`<button aria-pressed="${t.text===k}" data-act="thset" data-k="text" data-v="${k}">${n}</button>`).join('')}</div>
  ${t.text==='custom'?`<div class="selrow" style="margin-top:12px"><label>Couleur du texte<input type="color" id="th-tc" data-th="tc" data-chg="th" value="${esc(toHex(hex(t.tc)||[255,255,255]))}"></label></div>`:''}
  <div style="margin-top:12px">${rng('tsh','Ombre sous le texte (si le texte se voit mal)',0,100,5)}</div></article>
  <article class="card"><div class="ch"><h3>${ic('type')} Formes et texte</h3></div>
  <button type="button" class="chip neonchip${s.neon?' on':''}" data-act="neonset" aria-pressed="${s.neon}" style="margin-bottom:12px">${ic('sparkle',16)} Couleurs néon ${s.neon?'activées':'désactivées'}</button>
  ${rng('glass','Opacité des cartes',5,70,1)}${rng('blur','Flou derrière les cartes',0,24,1)}${rng('radius','Arrondi des coins',6,36,1)}${rng('zoom','Taille du contenu',80,130,5)}
  <div class="selrow"><label>Police du texte<select id="th-font" data-th="font" data-chg="th">${FONTS.filter(f=>!f.t).map(f=>`<option value="${esc(f.k)}"${t.font===f.k?' selected':''}>${esc(f.n)}</option>`).join('')}</select></label>
  <label>Police des titres<select id="th-hfont" data-th="hfont" data-chg="th"><option value=""${t.hfont?'':' selected'}>Comme le texte</option>${FONTS.filter(f=>f.css).map(f=>`<option value="${esc(f.k)}"${t.hfont===f.k?' selected':''}>${esc(f.n)}</option>`).join('')}</select></label>
  <label>Chiffres<select id="th-num" data-th="num" data-chg="th">${NUMS.map(f=>`<option value="${f.k}"${t.num===f.k?' selected':''}>${f.n}</option>`).join('')}</select></label>
  <label>Décor<select id="th-deco" data-th="deco" data-chg="th"><option value=""${t.deco?'':' selected'}>Aucun</option>${Object.entries(DECOS).map(([k,d])=>`<option value="${k}"${t.deco===k?' selected':''}>${esc(d.n)}</option>`).join('')}</select></label>
  <label>Style des cartes<select id="th-skin" data-th="skin" data-chg="th">${SKINS.map(([k,n])=>`<option value="${k}"${skinOf(t)===k?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
  <label>Style des titres<select id="th-hx" data-th="hx" data-chg="th">${HXS.map(([k,n])=>`<option value="${k}"${hxOf(t)===k?' selected':''}>${esc(n)}</option>`).join('')}</select></label></div>
  <p class="muted sm" style="margin:10px 0 0">Bordures et ombres des cartes, effet des grands titres : chaque thème a les siens. Un nouveau décor apporte son style, sauf si tu l’as changé ici.</p></article></div>
  <div class="stack">${meStickers()}<article class="card"><div class="ch"><h3>${ic('sparkle')} Nom de l’app</h3></div>
  <label>Nom affiché<input id="me-app" data-chg="setf" data-f="appName" value="${esc(s.appName)}" maxlength="40"></label>
  <label>Sous-titre<input id="me-tag" data-chg="setf" data-f="tagline" value="${esc(s.tagline)}" maxlength="40"></label></article>
  <article class="card"><div class="ch"><h3>${ic('layout')} Cartes du Dashboard</h3></div>
  ${MODS.filter(([k])=>k!=='nudge'||mode==='local').map(x=>modRow(x)+(x[0]==='day'&&vis('day')?dayViewSeg():'')).join('')}
  <h4>Cartes d’habitudes</h4>${habitMods().map(modRow).join('')||'<p class="muted sm" style="margin:0">Elles apparaissent quand tu ajoutes des objectifs dans la page Objectifs : une carte par domaine (Corps, Esprit…) pour ce qui se coche chaque jour, et « Cette semaine » pour le reste.</p>'}</article></div></section>`;
}
/* Sous « Ma journée » : liste à cocher ou agenda heure par heure */
const dayViewSeg=()=>`<div class="dayv"><span class="muted sm">Afficher en</span><div class="seg">${[['liste','Liste à cocher'],['agenda','Agenda']].map(([k,n])=>`<button type="button" aria-pressed="${(cfg().dayView==='agenda'?'agenda':'liste')===k}" data-act="dayview" data-k="${k}">${n}</button>`).join('')}</div></div>`;
const modRow=([k,n])=>`<button class="row${vis(k)?' on':''}" data-act="modtog" data-k="${k}" aria-pressed="${vis(k)}"><span class="tt">${esc(n)}</span><span class="sw" aria-hidden="true"></span></button>`;
/* Une ligne par carte d'habitudes qui existe (ou existerait) sur la page Aujourd’hui, dans le même ordre */
function habitMods(){
  const gl=goalsList();
  return [...AREAS.filter(a=>gl.some(g=>g.daily&&g.area===a.k)).map(a=>['h-'+a.k,a.n]),...(gl.some(g=>!g.daily)?[['h-semaine','Cette semaine']]:[])];
}
function meData(){
  const last=+lsGet(LS_EXPORT)||0;
  const where=mode==='cloud'?'Tes données sont enregistrées dans ton compte Claude et restent privées. Tu peux quand même télécharger une sauvegarde pour les garder ailleurs.'
    :`Tes données sont enregistrées dans ce navigateur, sur cet appareil uniquement. Elles restent même sans connexion, mais disparaissent si tu effaces les données du navigateur. Pour passer d’un appareil à l’autre, exporte ici puis importe le fichier sur l’autre appareil.${coarse&&!standalone?' Sur iPad ou iPhone, ajoute MyPlanner à l’écran d’accueil (bouton Partager, puis « Sur l’écran d’accueil ») : Safari garde alors tes données sans limite de temps.':''}`;
  return `<section class="top"><div class="stack">
  <article class="card"><div class="ch"><h3>${ic('download')} Exporter</h3></div><p>Télécharge une copie complète de ton planner (objectifs, agenda, tâches, notes, suivi, réglages et apparence) dans un fichier .json.</p><p class="muted sm">${last?'Dernière sauvegarde : '+esc(fmtTs(last)):'Aucune sauvegarde pour l’instant.'}</p>
  <div class="bar"><button class="btn" data-act="export">${ic('download',18)} Télécharger la sauvegarde</button><button class="btn ghost" data-act="copy">${ic('copy',18)} Copier</button></div></article>
  <article class="card"><div class="ch"><h3>${ic('upload')} Importer</h3></div><p>Reprends une sauvegarde faite sur cet appareil ou sur un autre. Avant d’importer, tu choisiras de tout remplacer ou de fusionner.</p>
  <button class="btn ghost" data-act="impick">${ic('upload',18)} Choisir un fichier .json</button><input type="file" id="imp" accept=".json,application/json" data-chg="imp" hidden></article></div>
  <div class="stack"><article class="card"><div class="ch"><h3>${ic('info')} Où sont mes données ?</h3></div><p style="margin:0">${where}</p></article>
  <article class="card"><div class="ch"><h3>${ic('trash')} Tout effacer</h3></div><p class="muted">Supprime toutes les données de MyPlanner sur cet appareil. Télécharge d’abord une sauvegarde si tu veux les garder.</p><button class="btn ghost" data-act="wipe">Tout effacer</button></article></div></section>`;
}

/* ---------- Fenêtre et messages ---------- */
function modal(html,cls){const m=$('#modal');m.className='modal'+(cls?' '+cls:'');m.innerHTML=`<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;m.hidden=false;const f=m.querySelector('input,textarea,select,button');if(f)f.focus()}
function close(){if(U.md)mDiscard();U.pr=null;const m=$('#modal');m.hidden=true;m.innerHTML='';m.className='modal';okFn=null;if(U.ghost||U.sel){U.ghost=null;U.sel=null;paint()}}
function confirmBox(msg,label,fn){
  modal(`<h2>Confirmer</h2><p id="cmsg"></p><div class="bar"><button class="btn" data-act="ok">${esc(label)}</button><button class="btn ghost" data-act="close">Annuler</button></div>`);
  $('#cmsg').textContent=msg;okFn=fn;
}
/* Messages (« Note supprimée. », « Image de fond posée… ») : en haut à droite, en haut sur téléphone, empilés (3 au plus,
   le plus récent en haut). Ceux qu'on peut défaire ont leur bouton « Annuler » et restent 8 s. On touche un message pour le fermer.
   En bas de l'écran il ne reste que les barres où il faut choisir : thème modifié, personnages, sélection d'images. */
const NTF=new Map();let ntfN=0;
function toast(msg,undo){
  let box=$('#ntf');
  if(!box){box=document.createElement('div');box.id='ntf';box.setAttribute('role','status');box.setAttribute('aria-live','polite');document.body.appendChild(box)}
  if(!undo)for(const e of [...box.children])if(e.dataset.msg===msg)ntfClose(e.dataset.id); /* même message encore affiché : on le remplace */
  const id='n'+(++ntfN),el=document.createElement('div');
  el.className='ntf';el.dataset.id=id;el.dataset.msg=msg;el.dataset.act='ntfx';
  el.innerHTML=`${ic(undo?'check':'info',18)}<span></span>${undo?`<button class="btn sm" data-act="undo" data-id="${id}">Annuler</button>`:''}`;
  el.querySelector('span').textContent=msg;
  box.prepend(el);
  NTF.set(id,{undo:undo||null,t:setTimeout(()=>ntfClose(id),undo?8000:Math.min(9000,3500+msg.length*45))});
  while(box.children.length>3)ntfClose(box.lastElementChild.dataset.id,true);
}
function ntfClose(id,now){
  const n=NTF.get(id);if(n)clearTimeout(n.t);NTF.delete(id);
  const el=document.querySelector(`#ntf .ntf[data-id="${id}"]`);if(!el)return;
  if(now){el.remove();return}
  el.classList.add('out');setTimeout(()=>el.remove(),180);
}

/* ---------- Lecture du texte libre ---------- */
const WD=[['lundi','monday'],['mardi','tuesday'],['mercredi','wednesday'],['jeudi','thursday'],['vendredi','friday'],['samedi','saturday'],['dimanche','sunday']];
const MO=[['jan'],['fév','fev','feb'],['mar'],['avr','apr'],['mai','may'],['juin','jun'],['juil','jul'],['aoû','aou','aug'],['sep'],['oct'],['nov'],['déc','dec']];
const STOP=new Set(['le','la','les','à','a','at','on','et','and','de','du','des','ce','cette','this','next','prochain','prochaine','pour','au','vers','the','l','d']);
const CATW={sport:/gym|pilates|yoga|sport|course à pied|running|foot|natation|piscine|muscu|fitness|vélo|tennis|padel|boxe|danse/i,sante:/dentiste|médecin|medecin|docteur|kiné|kine|ostéo|osteo|psy|pharmacie|vaccin|dermato|ophtalmo|gynéco|dentist|doctor/i,travail:/réunion|reunion|meeting|call|client|boulot|travail|bureau|équipe|team|projet|présentation|entretien/i,famille:/maman|papa|mère|père|famille|anniversaire|enfant|fils|fille|sœur|soeur|frère|mamie|papi|noël|noel|réveillon|reveillon|nouvel an|pâques|paques|birthday|mom|dad/i};
const guessCat=t=>{const k=Object.keys(CATW).find(k=>CATW[k].test(t));return k&&catOf(k)?k:''}; /* sinon : sans catégorie */
function parseLocal(raw){
  let s=' '+String(raw||'').trim()+' ';
  const cut=re=>{const m=s.toLowerCase().match(re);if(m)s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length);return m};
  const t0=new Date();let time=null,date=null,days=[],rep=false,m;
  if((m=cut(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/)))time=`${pad(+m[1]%12+(m[3]==='pm'?12:0))}:${pad(+(m[2]||0))}`;
  else if((m=cut(/\b([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)?(?![a-z0-9])/)))time=`${pad(+m[1])}:${pad(+(m[2]||0))}`;
  const allDay=!!cut(/toute la journ[ée]e|(?:la )?journ[ée]e enti[èe]re|\ball[- ]day\b/);
  if(cut(/chaque jour|tous les jours|every day|\bdaily\b/)){rep=true;days=[0,1,2,3,4,5,6]}
  if(cut(/tous les|toutes les|chaque|\bevery\b/))rep=true;
  const wre=new RegExp('\\b('+WD.flat().join('|')+')s?\\b');
  while((m=cut(wre))){const w=WD.findIndex(a=>a.includes(m[1]));if(w>=0&&!days.includes(w))days.push(w)}
  if(cut(/apr[eè]s[- ]demain/))date=ymd(addDays(t0,2));
  else if(cut(/\bdemain\b|\btomorrow\b/))date=ymd(addDays(t0,1));
  else if(cut(/aujourd['’]hui|\btoday\b|\bce soir\b|\btonight\b/))date=today();
  const mi=w=>MO.findIndex(a=>a.some(p=>w.startsWith(p)));
  const mk=(dd,mm)=>{if(mm<0||mm>11||dd<1||dd>31)return null;let d=new Date(t0.getFullYear(),mm,dd);if(d<addDays(t0,0))d=new Date(t0.getFullYear()+1,mm,dd);return ymd(d)};
  if(!date&&(m=cut(/\b(\d{1,2})(?:er)?\s+(janv?\w*|f[ée]vr?\w*|mars|avr\w*|mai|juin|juil\w*|ao[uû]t|sept?\w*|oct\w*|nov\w*|d[ée]c\w*)\.?/)))date=mk(+m[1],mi(m[2]));
  if(!date&&(m=cut(/\b(jan\w*|feb\w*|march|apr\w*|may|june?|july?|aug\w*|sept?\w*|oct\w*|nov\w*|dec\w*)\.?\s+(\d{1,2})\b/)))date=mk(+m[2],mi(m[1]));
  if(!date&&(m=cut(/\b(\d{1,2})\/(\d{1,2})\b/)))date=mk(+m[1],+m[2]-1);
  if(!date&&days.length){for(let i=0;i<7;i++){const d=addDays(t0,i);if(days.includes(wd(d))){date=ymd(d);break}}}
  let ws=s.replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
  const bare=w=>w.toLowerCase().replace(/[,;:.!?’']/g,'');
  while(ws.length&&STOP.has(bare(ws[0])))ws.shift();
  while(ws.length&&STOP.has(bare(ws[ws.length-1])))ws.pop();
  const title=cap(ws.join(' ').replace(/^[,;:.\-–\s]+|[,;:.\-–\s]+$/g,''));
  return {title,date,time,allDay,days:rep?days.sort():[],cat:guessCat(title)};
}
function localDump(text){
  const r={tasks:[],events:[],notes:[],log:{},checks:[]};
  for(let p of text.split(/\n|;|,\s|\.\s|\bet puis\b/)){
    p=p.trim();if(!p)continue;
    let m;
    if((m=p.match(/\bbu\b.*?(\d+)\s*verres?/i))){r.log.water=+m[1];continue}
    if((m=p.match(/\b(?:bu|pris)\b.*?(\d+)\s*gorg[ée]es?/i))){r.log.sips=+m[1];continue}
    if((m=p.match(/\blu\b.*?(\d+)\s*pages?/i))){r.log.pages=+m[1];continue}
    if((m=p.match(/^(id[ée]e|note)\s*:\s*(.+)/i))){r.notes.push(m[2]);continue}
    const x=parseLocal(p);
    if(x.allDay&&x.date&&x.title)r.events.push({title:x.title,date:x.date,allDay:true,time:'',cat:x.cat,days:x.days});
    else if(x.time&&x.date&&x.title)r.events.push({title:x.title,date:x.date,time:x.time,dur:60,cat:x.cat,days:x.days});
    else r.tasks.push({title:x.title||cap(p),date:x.date});
  }
  return r;
}
function dumpPrompt(text){
  const d=new Date(),gl=goalsList();
  return `Tu ranges le « brain dump » d’une personne dans son planner.
Aujourd’hui : ${DAYS[wd(d)]} ${today()}. Les jours de la semaine sont numérotés 0 = lundi … 6 = dimanche.
Ses habitudes (id : titre) :
${gl.map(g=>`${g.id} : ${g.title}`).join('\n')||'(aucune)'}

Texte à ranger :
"""
${text}
"""

Réponds uniquement avec un objet JSON de cette forme :
{"tasks":[{"title":"…","date":"AAAA-MM-JJ ou null"}],
"events":[{"title":"…","date":"AAAA-MM-JJ","time":"HH:MM","allDay":false,"dur":60,"cat":"","days":[]}],
"notes":["…"],
"log":{"water":null,"pages":null,"bed":null,"wake":null,"energy":null,"focus":null,"stress":null},
"checks":[]}
Règles :
- Ce qui a une heure précise est un event ; sinon c’est une task (avec sa date si elle est dite, sinon null).
- Exception : ce qui est dit « toute la journée » (fête, congé, voyage…) est un event avec "allDay": true et "time": "". Pour les autres events, "allDay": false.
- Pour un event qui se répète chaque semaine, "days" liste les jours de répétition et "date" est la première occurrence ; sinon "days" vaut [].
- "dur" est en minutes (60 si rien n’est dit).
- "cat" : la clé de la catégorie qui correspond le mieux parmi ${catsList().map(c=>`${c.k} (${c.n})`).join(', ')} ; "" si aucune ne correspond vraiment.
- Les idées, réflexions et infos à garder vont dans "notes".
- "log" ne contient que ce qui est dit pour aujourd’hui, sinon null : water = nombre total de verres d’eau bus, pages = pages lues, bed et wake = heures de coucher et de lever de la nuit dernière, energy, focus et stress de 1 à 5.
- "checks" : les id des habitudes que la personne dit avoir faites aujourd’hui.
- Titres courts, sans la date ni l’heure, dans la langue du texte.`;
}
function setupPrompt(text){
  return `Une personne décrit ce qu’elle veut pour 2027. Transforme-le en planner.
Domaines possibles : ${AREAS.map(a=>`${a.k} (${a.n})`).join(', ')}.

Texte :
"""
${text}
"""

Réponds uniquement avec un objet JSON de cette forme :
{"name":null,"goals":[{"title":"…","area":"corps","daily":true,"freq":"jour"}],"counters":["Sans …"],"supps":[],"water":null,"sleepMin":null,"sleepMax":null,"pages":null,"wheel":{}}
Règles :
- "goals" : 5 à 12 objectifs concrets et courts (« 8 000 pas », « Au lit avant 23 h »). freq = "jour" s’il se coche chaque jour, "semaine" s’il est hebdomadaire ou ponctuel, "mois" s’il se fait une fois par mois (budget, épargne…). daily = true seulement pour "jour".
- "counters" : seulement ce que la personne veut arrêter, formulé « Sans … » (compteurs de jours sans).
- "supps" : seulement les médicaments et compléments alimentaires cités.
- "water" en verres de 250 ml par jour, "sleepMin" et "sleepMax" en heures, "pages" par jour : seulement si c’est dit ou clairement déduit, sinon null.
- "name" : le prénom s’il est donné, sinon null.
- "wheel" : une note de 1 à 10 par domaine (clé = domaine) seulement si la personne décrit où elle en est (sinon null, ou rien).
- Écris dans la langue du texte.`;
}
function applyDump(r){
  const t=today(),added=[],prev=S.days[t]?clone(S.days[t]):null;let nT=0,nE=0,nN=0;
  const addTask=(title,date)=>{const id=uid();put('tasks',id,{title:cap(title),date:isYmd(date)?date:t,done:false,created:Date.now()},true);added.push(['tasks',id]);nT++}; /* sans date dite : pour aujourd'hui */
  for(const x of arr(r.tasks)){const title=str(x&&x.title);if(title)addTask(title,x.date)}
  for(const x of arr(r.events)){
    const title=str(x&&x.title);if(!title)continue;
    const allDay=x.allDay===true&&isYmd(x.date);
    if(!allDay&&!isHm(x.time)){addTask(title,x.date);continue}
    const days=[...new Set(arr(x.days).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<7))].sort();
    const id=uid();put('events',id,{title:cap(title),date:isYmd(x.date)?x.date:t,allDay,time:allDay?'':x.time,dur:allDay?0:Math.max(15,Math.min(720,num(x.dur)||60)),cat:catOf(x.cat)?x.cat:guessCat(title),days,skip:[]},true);added.push(['events',id]);nE++;
  }
  for(const x of arr(r.notes)){const text=str(typeof x==='string'?x:x&&x.text,4000);if(!text)continue;const id=uid();put('notes',id,{text,created:Date.now()},true);added.push(['notes',id]);nN++}
  const lg=r.log&&typeof r.log==='object'?r.log:{},ch=arr(r.checks).filter(id=>typeof id==='string'&&S.goals[id]);
  const D=clone(day(t));D.date=t;let touched=false;
  {const pv=num(lg.pages);if(pv!=null&&pv>=0){D.pages=Math.round(pv);touched=true}}
  {const u=waterU(),wv=num(lg.water),sv=num(lg.sips),ml=sv!=null&&sv>=0?sv*cfg().sip:wv!=null&&wv>=0?wv*cfg().glass:null; /* total du jour, dit en verres ou en gorgées */
   if(ml!=null){D.water=Math.round(ml/u.ml);D.wu=u.ml;touched=true}}
  for(const k of ['bed','wake'])if(isHm(lg[k])){D[k]=lg[k];touched=true}
  for(const k of ['energy','focus','stress']){const v=num(lg[k]);if(v!=null&&v>=1&&v<=5){D[k]=Math.round(v);touched=true}}
  if(ch.length){D.checks={...(D.checks||{})};ch.forEach(id=>{D.checks[id]=true});touched=true}
  if(touched)put('days',t,D,true);
  paint();
  const parts=[nT&&`${nT} tâche${nT>1?'s':''}`,nE&&`${nE} rendez-vous`,nN&&`${nN} note${nN>1?'s':''}`,touched&&'ton suivi du jour'].filter(Boolean);
  if(!parts.length){toast('Je n’ai rien trouvé à ranger. Essaie avec une tâche, un rendez-vous ou une note.');return false}
  toast('Rangé : '+parts.join(', ')+'.',()=>{added.forEach(([c,id])=>put(c,id,undefined,true));if(touched)put('days',t,prev||undefined,true);paint()});
  return true;
}
async function runDump(text,src){
  if(!canWrite()){toast('Encore un instant, ton planner se charge…');return}
  if(rec&&DICT)DICT.stop().catch(()=>{});
  busy=true;paint();
  try{
    let r=null;
    if(AI){
      try{r=await aiJson(dumpPrompt(text),'dump')}
      catch(e){const m=aiErr(e);if(e&&e.code==='unauthorized')toast(m)}
    }
    if(!r||typeof r!=='object')r=localDump(text);
    if(applyDump(r))U.drafts[src]='';
  }finally{busy=false;paint()}
}
function applySetup(r){
  const added=[],prevSet=S.meta.settings?clone(S.meta.settings):null,s=cfg();
  const have=new Set(goalsList().map(g=>String(g.title).toLowerCase()));let order=goalsList().length,ng=0,nc=0;
  for(const g of arr(r.goals)){
    const title=str(g&&g.title,120);if(!title||have.has(title.toLowerCase()))continue;have.add(title.toLowerCase());
    const id=uid();put('goals',id,{title,area:AREA[g.area]?g.area:'evolution',...freqPatch(['jour','semaine','mois'].includes(g.freq)?g.freq:g.daily===false?'semaine':'jour'),order:order++,created:Date.now()},true);added.push(['goals',id]);ng++;
  }
  const hc=new Set(countersList().map(c=>String(c.title).toLowerCase()));
  for(const c of arr(r.counters)){
    const title=str(typeof c==='string'?c:c&&c.title,80);if(!title||hc.has(title.toLowerCase()))continue;hc.add(title.toLowerCase());
    const id=uid();put('counters',id,{title,start:today(),created:Date.now()+nc},true);added.push(['counters',id]);nc++;
  }
  const patch={setup:true},sp=[...s.supps];
  for(const x of arr(r.supps)){const v=str(x,60);if(v&&!sp.some(y=>y.toLowerCase()===v.toLowerCase()))sp.push(v)}
  patch.supps=sp;
  const nm=str(r.name,40);if(nm&&!s.name)patch.name=nm;
  for(const [k,lo,hi] of [['water',1,20],['sleepMin',3,12],['sleepMax',3,12],['pages',1,500]]){const v=num(r[k]);if(v!=null&&v>=lo&&v<=hi)patch[k]=v}
  if(r.wheel&&typeof r.wheel==='object'){const w={...s.wheel};for(const a of AREAS){const v=num(r.wheel[a.k]);if(v!=null&&v>=1&&v<=10)w[a.k]=Math.round(v)}patch.wheel=w}
  putSet(patch);
  toast(ng||nc?`C’est prêt : ${ng} objectif${ng>1?'s':''}${nc?` et ${nc} compteur${nc>1?'s':''}`:''}.`:'Réglages mis à jour.',()=>{added.forEach(([c,id])=>put(c,id,undefined,true));put('meta','settings',prevSet||undefined)});
}

/* ---------- Dictée (seulement dans claude.ai) ---------- */
let dictT='dump',dictBase='';
function initDict(){
  DICT.onPartial(({text})=>{const e=document.getElementById(dictT);if(e)e.value=(dictBase+' '+text).trim()});
  DICT.onFinal(({text})=>{dictBase=(dictBase+' '+text).trim();U.drafts[dictT]=dictBase;const e=document.getElementById(dictT);if(e)e.value=dictBase});
  DICT.onState(({state})=>{const r=state==='listening';if(r!==rec){rec=r;paint()}});
}

/* ---------- Actions ---------- */
/* cocher compte pour le jour affiché sur le Dashboard (une tâche datée compte de toute façon pour sa date) */
function taskDone(id){const x=S.tasks[id];if(!x)return;put('tasks',id,{...x,done:true,doneOn:dk()});toast('Bravo, c’est fait.',()=>put('tasks',id,x))}
function taskLater(id){
  const x=S.tasks[id];if(!x)return;const k=dk(),t=today(),to=laterTo(k);
  put('tasks',id,{...x,date:to});toast(k<t?'Reportée à aujourd’hui.':k===t?'Reportée à demain.':`Reportée au ${fmtDay(to)}.`,()=>put('tasks',id,x));
}
function readStep(d){
  const k=dk(),D=clone(day(k));D.date=k;const before=+D.pages||0;D.pages=Math.max(0,before+d);
  if(!put('days',k,D,true))return false;
  const s=cfg(),a=$('#rv'),b=$('#rp');if(a)a.textContent=D.pages;if(b)b.style.width=Math.min(100,D.pages/s.pages*100).toFixed(1)+'%';
  /* le livre en cours avance d'autant */
  const dd=D.pages-before,bk=dd&&curBook();
  if(bk){const np=bk.pages?clamp(bk.page+dd,0,bk.pages):Math.max(0,bk.page+dd);if(np!==bk.page){put('books',bk.id,{...S.books[bk.id],page:np,updated:Date.now()},true);const e=$('#rbk');if(e)e.textContent=bkPageTxt({...bk,page:np})}}
  return true;
}
const acts={
  close,
  ok:()=>{const f=okFn;close();if(f)f()},
  undo:el=>{const n=NTF.get(el.dataset.id);ntfClose(el.dataset.id);if(n&&n.undo)n.undo()},
  ntfx:el=>ntfClose(el.dataset.id),
  /* Récap */
  recapgo:()=>{U.rcMonth=dk().slice(0,7);U.rcSel=dk();U.rcAnim=true},
  rcmonth:el=>{const n=+el.dataset.n,[y,m]=(U.rcMonth||today().slice(0,7)).split('-').map(Number);U.rcMonth=n?ymd(new Date(y,m-1+n,1)).slice(0,7):today().slice(0,7);U.rcSel=null;U.rcAnim=true;paint()},
  rcday:el=>{const k=el.dataset.k;U.rcSel=U.rcSel===k?null:k;paint()},
  rcclose:()=>{U.rcSel=null;paint()},
  goodedit:()=>openGood(),
  gpset:el=>{const i=$('#gp');if(i)i.value=el.dataset.v;document.querySelectorAll('#modal [data-act=gpset]').forEach(b=>b.classList.toggle('on',b===el))},
  rcopen:el=>{U.dashGo=el.dataset.k;location.hash='aujourdhui'},
  mic:el=>{
    if(!DICT)return;
    if(rec){DICT.stop().catch(()=>{});return}
    dictT=el.dataset.t||'dump';dictBase=(U.drafts[dictT]||'').trim();
    DICT.start().catch(e=>{if(e&&e.code==='not_granted'){DICT=null;paint()}});
  },
  evdone:el=>upDay(dk(),D=>{D.done={...(D.done||{})};tog(D.done,el.dataset.id)}),
  tdone:el=>taskDone(el.dataset.id),
  tlater:el=>taskLater(el.dataset.id),
  tundo:el=>{const x=S.tasks[el.dataset.id];if(x)put('tasks',el.dataset.id,{...x,done:false,doneOn:null})},
  tdel:el=>{const id=el.dataset.id,x=S.tasks[id];if(x&&put('tasks',id,undefined))toast('Tâche supprimée.',()=>put('tasks',id,x))},
  tedit:el=>{if(Date.now()-swEnd<400)return;openTask(el.dataset.id)}, /* pas après un glissé */
  catnew:()=>openCat(null),
  catedit:el=>openCat(el.dataset.k),
  catdel:()=>{
    const k=U.catK,c=catOf(k);close();if(!c)return;
    const prevC=(S.meta.settings||{}).cats,moved=list('events').filter(x=>x.cat===k).map(x=>[x.id,S.events[x.id]]);
    for(const [id,x] of moved)put('events',id,{...x,cat:'',color:c.c},true);
    U.filters=U.filters.filter(f=>f!==k);
    if(putSet({cats:catsList().filter(x=>x.k!==k)}))toast(`Catégorie « ${c.n} » supprimée.`,()=>{for(const [id,x] of moved)put('events',id,x,true);putSet({cats:prevC})});
  },
  cpk:el=>{const id=el.dataset.for;if(el.dataset.v==='')setCol(id,'',null);else{const h=+el.dataset.h;setCol(id,hueHex(h),h)}},
  feelmgr:()=>openFeel(false),
  feeldel:el=>{
    const k=el.dataset.k,f=feelList().find(x=>x.k===k),prev=(S.meta.settings||{}).feel;if(!f)return;
    if(putSet({feel:feelList().filter(x=>x.k!==k)})){refreshFeel();toast(`« ${f.n} » retiré. Tes notes passées restent gardées.`,()=>{putSet({feel:prev});refreshFeel()})}
  },
  bknew:()=>openBook(null),
  bkedit:el=>openBook(el.dataset.id),
  bkst:el=>{U.bk.status=el.dataset.k;document.querySelectorAll('#bk-st [data-act=bkst]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===U.bk.status))},
  bkrate:el=>{const v=+el.dataset.v;U.bk.rating=U.bk.rating===v?0:v;document.querySelectorAll('#bk-r button').forEach(b=>{const on=+b.dataset.v<=U.bk.rating;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})},
  bkdel:()=>{const id=U.bk&&U.bk.id,x=S.books[id];close();if(x&&put('books',id,undefined))toast('Livre supprimé.',()=>put('books',id,x))},
  bkstart:el=>{const id=el.dataset.id,x=S.books[id];if(x&&put('books',id,{...x,status:'cours',start:isYmd(x.start)?x.start:today(),updated:Date.now()}))toast('Bonne lecture !',()=>put('books',id,x))},
  bkdone:el=>{const id=el.dataset.id,x=S.books[id];if(!x)return;const p=Math.max(0,Math.round(+x.pages||0));if(put('books',id,{...x,status:'lu',end:today(),page:p||+x.page||0,updated:Date.now()}))toast(`Bravo, « ${String(x.title||'')} » est fini ! Tu peux le noter dans Mes livres.`,()=>put('books',id,x))},
  gedit:el=>openGoal(el.dataset.id),
  godaily:el=>{U.goalFreq=el.dataset.v;document.querySelectorAll('#go-d [data-act=godaily]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===U.goalFreq))},
  godel:()=>{const id=U.goalId,g=S.goals[id];close();if(g&&put('goals',id,undefined))toast('Objectif supprimé.',()=>put('goals',id,g))},
  tkdate:el=>{const i=$('#tk-d');if(i)i.value=el.dataset.v||''},
  tkdel:()=>{const id=U.taskId,x=S.tasks[id];close();if(x&&put('tasks',id,undefined))toast('Tâche supprimée.',()=>put('tasks',id,x))},
  water:el=>{
    const d=+el.dataset.n||0,u=waterU(),n=waterN(day(dk()),u);
    if(d>0){U.pour=n<u.goal&&n+d>=u.goal?'full':'1';U.pourN=d;if(navigator.vibrate)navigator.vibrate(12)}
    upDay(dk(),D=>{D.water=Math.max(0,waterN(D,u)+d);D.wu=u.ml});
  },
  mood:el=>{const k=el.dataset.k,v=+el.dataset.v;if(feelList().some(f=>f.k===k)&&v>=1&&v<=5)upDay(dk(),D=>{D[k]=+D[k]===v?0:v})},
  supp:el=>{const x=cfg().supps[+el.dataset.i];if(x)upDay(dk(),D=>{D.supps={...(D.supps||{})};tog(D.supps,x)})},
  habit:el=>upDay(dk(),D=>{D.checks={...(D.checks||{})};tog(D.checks,el.dataset.id)}),
  ctrreset:el=>{
    const id=el.dataset.id,c=S.counters[id];if(!c)return;
    confirmBox(`Repartir à zéro pour « ${c.title} » ? Ton record est gardé.`,'Repartir à zéro',()=>{if(put('counters',id,{...c,start:today(),best:Math.max(+c.best||0,daysSince(c.start))}))toast('Compteur remis à zéro.',()=>put('counters',id,c))});
  },
  ctrdel:el=>{const id=el.dataset.id,c=S.counters[id];if(c&&put('counters',id,undefined))toast('Compteur supprimé.',()=>put('counters',id,c))},
  coach:el=>{U.coach=el.dataset.k;if(U.view==='coachs')paint()},
  coachask:el=>{U.coach='cap';const q=el.dataset.q;setTimeout(()=>ask(q),0)},
  cq:el=>{const c=COACH[U.coach]||COACHES[0];ask(c.q[+el.dataset.i])},
  chatclear:()=>{U.chats[U.coach]=[];CHUNDO=null;chatSave();paint()},
  chatundo:()=>{const u=CHUNDO;if(!u)return;CHUNDO=null;u.f();const m=(U.chats[u.k]||[]).find(x=>x.id===u.id);if(m)m.undone=true;chatSave();paint();toast('C’est annulé.')},
  gtab:el=>{U.gtab=el.dataset.k;paint()},
  mtab:el=>{U.mtab=el.dataset.k;paint()},
  gdaily:el=>{const g=S.goals[el.dataset.id];if(!g)return;const i=FREQS.findIndex(f=>f[0]===gFreq(g));put('goals',el.dataset.id,{...g,...freqPatch(FREQS[(i+1)%FREQS.length][0])})},
  gdel:el=>{const id=el.dataset.id,g=S.goals[id];if(g&&put('goals',id,undefined))toast('Objectif supprimé.',()=>put('goals',id,g))},
  tpl:()=>{if(canWrite())applySetup(TEMPLATE);else toast('Encore un instant, ton planner se charge…')},
  skipsetup:()=>putSet({setup:true}),
  wk:el=>{const n=+el.dataset.n;U.week=n===0?0:U.week+n;paint()},
  wkex:el=>{U.drafts.wk=el.dataset.q;paint();setTimeout(()=>{const e=$('#wk');if(e)e.focus()},0)},
  filt:el=>{const k=el.dataset.k;U.filters=U.filters.includes(k)?U.filters.filter(x=>x!==k):[...U.filters,k];paint()},
  slot:(el,e)=>{$('.slot-hover')&&$('.slot-hover').remove();openEv(null,el.dataset.d,hmOf(slotMin(el,e.clientY)))},
  slotday:el=>openEv(null,el.dataset.d,null,true),
  noop:()=>{},
  evallday:el=>{U.ev.allDay=!U.ev.allDay;el.classList.toggle('on',U.ev.allDay);el.setAttribute('aria-pressed',U.ev.allDay);const r=$('#ev-tr');if(r)r.hidden=U.ev.allDay;syncGhost()},
  evnew:()=>openEv(null,U.week?ymd(addDays(monday(new Date()),U.week*7)):today()),
  evedit:el=>openEv(el.dataset.id,el.dataset.d),
  evtoday:()=>{const k=dk(),d=new Date();openEv(null,k,k===today()?hmOf(Math.min(23*60,Math.ceil((d.getHours()*60+d.getMinutes()+1)/30)*30)):'09:00')},
  dash:el=>{const n=+el.dataset.n;U.dash=n?ymd(addDays(fromYmd(dk()),n)):null;if(U.dash===today())U.dash=null;paint()},
  dashpick:()=>{const i=$('#dash-d');if(!i)return;try{i.showPicker()}catch{i.classList.remove('dhide');i.focus()}},
  evday:el=>{const i=+el.dataset.i,d=U.ev.days;if(d.includes(i))d.splice(d.indexOf(i),1);else d.push(i);el.classList.toggle('on',d.includes(i));el.setAttribute('aria-pressed',d.includes(i))},
  evdel:()=>{const id=U.ev.id,x=S.events[id];close();if(x&&put('events',id,undefined))toast('Événement supprimé.',()=>put('events',id,x))},
  mvone:()=>{const m=U.mv;U.mv=null;close();if(m)moveEv(m.id,m.from,m.k,m.patch,'one')},
  mvall:()=>{const m=U.mv;U.mv=null;close();if(m)moveEv(m.id,m.from,m.k,m.patch,'all')},
  evskip:()=>{const {id,k}=U.ev,x=S.events[id];close();if(x&&put('events',id,{...x,skip:[...arr(x.skip),k]}))toast(`Annulé pour le ${fmtDay(k)}.`,()=>put('events',id,x))},
  noteedit:el=>openNote(el.dataset.id),
  notedel:()=>{const id=U.noteId,n=S.notes[id];close();if(n&&put('notes',id,undefined))toast('Note supprimée.',()=>put('notes',id,n))},
  suppdel:el=>{const s=cfg();putSet({supps:s.supps.filter((_,i)=>i!==+el.dataset.i)})},
  /* Apparence */
  preset:el=>{
    const k=el.dataset.k;if(!THEMES.some(x=>x.k===k)&&!customs().some(c=>c.k===k))return;
    const st=tState();if(st.k===k)return;
    const go=()=>{const prev=clone(cfg().theme);if(applyK(k))toast(`Thème ${tName(k)} appliqué.`,()=>putSet({theme:prev}))};
    if(st.dirty)askSave(go);else go();
  },
  tkeep:el=>{const then=el.dataset.then?U.next:null;U.next=null;if(el.dataset.then)close();if(keepChanges()&&then)then()},
  tnew:el=>{const then=el.dataset.then?U.next:null;U.next=null;askName(false,then)},
  tdrop:()=>{const then=U.next;U.next=null;close();if(then)then()},
  thundo:()=>{const st=tState(),prev=clone(cfg().theme);if(applyK(st.k))toast('Changements annulés.',()=>putSet({theme:prev}))},
  thback:()=>{ /* revient à l'état d'avant tes changements de la session ; autoKeep l'enregistre dans le thème */
    const st=tState(),b=thBackOf(st);if(!b)return;
    const prevT=clone(cfg().theme),prevS=clone(tSaved());U.stkSel=null;
    if(putSet({theme:{...pickT({...TDEF,...TND,...b}),preset:st.k,zoom:theme().zoom}}))toast(`Changements annulés : « ${tName(st.k)} » est revenu comme avant.`,()=>putSet({theme:prevT,tsaved:prevS}));
  },
  thlater:()=>{U.later=tState().cur;paint();toast('D’accord. Tu retrouveras ces choix dans Moi → Apparence.')},
  trename:()=>askName(true),
  thdel:()=>{
    const st=tState();if(!isCustom(st.k))return;
    const name=tName(st.k),base=baseOf(st.k),prevS=clone(tSaved()),prevT=clone(cfg().theme),src=tSource(base);
    if(putSet({tsaved:withSaved(st.k),theme:{...pickT(src),preset:base,zoom:theme().zoom}}))toast(`Thème « ${name} » supprimé.`,()=>putSet({tsaved:prevS,theme:prevT}));
  },

  thset:el=>putTheme({[el.dataset.k]:el.dataset.v}),
  unicat:el=>{U.uni=el.dataset.k||'';paint()},
  stkedit:()=>{U.stkEdit=true;U.stkSel=null;if(U.view==='moi')location.hash='aujourdhui';else paint()},
  stksel:el=>{const x=stkList().find(v=>v.id===el.dataset.id);if(!x)return;U.stkEdit=true;U.stkSel=x.id;const pg=x.pg||(U.view==='moi'?'aujourdhui':U.view);if(pg!==U.view)location.hash=pg;else paint();if(x.sc)setTimeout(()=>{const n=stkNode(x.id);if(n)n.scrollIntoView({block:'center'})},150)},
  stkdone:()=>{U.stkEdit=false;U.stkSel=null;paint()},
  stkunsel:()=>{U.stkSel=null;paint()},
  stkadd:()=>openLib('add'),
  stkswap:()=>openLib('swap'),
  stkbg:()=>{if(U.stkEdit){U.stkEdit=false;U.stkSel=null;paint()}openLib('bg')},
  stkpick:el=>pickSrc(el.dataset.src),
  imgf:el=>{U.imgF=el.dataset.k;U.imgSel=null;paint()},
  imgadd:()=>{U.imgAdd=true;U.imgSel=null;paint();main.scrollTop=0;if(!U.isr)setTimeout(()=>{const e=$('#isq');if(e)e.focus()},0)},
  imgaddgo:()=>{U.imgAdd=true;U.imgSel=null;close();if(U.view==='images')paint()},
  imgaddoff:(el,e)=>{if(e)e.preventDefault();U.imgAdd=false;paint();main.scrollTop=0},
  issel:el=>{if(U.isAdd)return;const id=el.dataset.id;if(!U.isSel)U.isSel=new Set();if(U.isSel.has(id))U.isSel.delete(id);else U.isSel.add(id);paint()},
  isnone:()=>{U.isSel=new Set();paint()},
  isadd:()=>isAddSel(),
  imgselmode:()=>{U.imgSel=U.imgSel?null:new Set();paint()},
  imgopen:el=>{const src=el.dataset.src;if(U.imgSel){if(U.imgSel.has(src))U.imgSel.delete(src);else U.imgSel.add(src);paint();return}openImg(src)},
  imgselall:()=>{if(!U.imgSel)return;const q=fold(U.drafts.imgq),L=imgList(libItems(),imgUses()).filter(x=>imgMatch(x,q)),on=L.length&&L.every(x=>U.imgSel.has(x.src));L.forEach(x=>on?U.imgSel.delete(x.src):U.imgSel.add(x.src));paint()},
  imgseldel:()=>{const L=[...(U.imgSel||[])];if(!L.length)return;U.imgSel=null;const undo=imgDelete(L);paint();if(undo)toast(`${nImg(L.length)} supprimée${L.length>1?'s':''}.`,undo)},
  imgselback:()=>{const L=[...(U.imgSel||[])];if(!L.length)return;U.imgSel=null;const undo=imgRestore(L);paint();toast(`${nImg(L.length)} remise${L.length>1?'s':''} dans ta bibliothèque.`,undo)},
  imgrm:()=>{const src=U.imgCur,x=libItems().find(v=>v.src===src);close();const undo=imgDelete([src]);if(undo)toast(`« ${x?x.name:'Image'} » supprimée.`,undo)},
  imgback:()=>{const src=U.imgCur,x=libItems().find(v=>v.src===src);close();const undo=imgRestore([src]);toast(`« ${x?x.name:'Image'} » est de retour dans ta bibliothèque.`,undo)},
  imgplace:()=>{U.lib='add';pickSrc(U.imgCur)},
  imgbg:()=>{U.lib='bg';pickSrc(U.imgCur)},
  stkflip:()=>U.stkSel&&updStk(U.stkSel,x=>({f:!x.f})),
  stklayer:()=>U.stkSel&&updStk(U.stkSel,x=>({l:x.l==='f'?'b':'f'})),
  stkscroll:()=>U.stkSel&&stkScroll(U.stkSel),
  stklock:()=>U.stkSel&&updStk(U.stkSel,x=>({lk:!x.lk})),
  hico:el=>{const v=el.dataset.v,hm=hicoMode(theme());if(v==='one'){openLib('hico');return}if(v==='many'){openLib('hicos');return}if(v==='auto'&&(hm==='auto'||hm==='many'))return;putTheme({hico:v==='off'?'off':'auto'})},
  hicorm:el=>{const t=theme(),L=hicoMode(t)==='many'?hicoArr(t.hico):hicoList();L.splice(+el.dataset.i,1);putTheme({hico:L.length?L:'off'})},
  /* plusieurs images à côté des titres : on coche dans la bibliothèque, dans l'ordre des pages */
  hicotog:el=>{
    const src=el.dataset.src,L=U.hicoSel||(U.hicoSel=[]),i=L.indexOf(src);
    if(i>=0)L.splice(i,1);else if(srcOk(src))L.push(src);
    document.querySelectorAll('#modal [data-act=hicotog]').forEach(b=>{const n=L.indexOf(b.dataset.src);b.classList.toggle('on',n>=0);b.setAttribute('aria-pressed',n>=0);const e=b.querySelector('.hn');if(e)e.textContent=n>=0?n+1:''});
    const ok=$('#hicook');if(ok){ok.textContent=L.length?`Valider (${L.length})`:'Valider';}
  },
  hicook:()=>{const L=hicoArr(U.hicoSel||[]);U.hicoSel=null;close();if(!L.length){toast('Choisis au moins une image.');return}putTheme({hico:L});toast(L.length>1?`${L.length} images à côté des titres, une par page.`:'Cette image est maintenant à côté des titres.')},
  stkpg:()=>U.stkSel&&updStk(U.stkSel,x=>({pg:x.pg?'':U.view})),
  stkdup:()=>{const x=arr(theme().stk).find(v=>v&&v.id===U.stkSel);if(!x)return;const id=uid();setStk([...arr(theme().stk),{...x,id,d:0,x:(+x.x||50)+5,y:(+x.y||50)+5}]);U.stkSel=id;paint()},
  stkdel:()=>{const id=U.stkSel,prev=clone(arr(theme().stk));if(!id)return;U.stkSel=null;setStk(prev.filter(v=>!(v&&v.id===id)));toast('Personnage supprimé.',()=>setStk(prev))},
  stkrm:el=>{const id=el.dataset.id,prev=clone(arr(theme().stk));setStk(prev.filter(v=>!(v&&v.id===id)));toast('Personnage retiré.',()=>setStk(prev))},
  stkreset:()=>{const st=tState(),b=baseOf(st.k),prev=clone(arr(st.t.stk));U.stkSel=null;setStk(clone(arr(factory(b).stk)));toast(`Personnages de « ${tName(b)} » remis à leur place.`,()=>setStk(prev))},
  stkclear:()=>{const prev=clone(arr(theme().stk));U.stkSel=null;setStk([]);toast('Tous les personnages sont retirés.',()=>setStk(prev))},
  bgoff:()=>{const prev=theme().bg;close();putTheme({bg:''});toast('Image de fond retirée.',()=>putTheme({bg:prev}))},

  wunit:el=>putSet({wunit:el.dataset.k==='gorgee'?'gorgee':'verre'}),
  dayview:el=>putSet({dayView:el.dataset.k==='agenda'?'agenda':'liste'}),
  modtog:el=>{const h=new Set(cfg().hidden),k=el.dataset.k;if(h.has(k))h.delete(k);else h.add(k);putSet({hidden:[...h]})},
  /* Données */
  ailogout:()=>{try{localStorage.removeItem(LS_PASS)}catch{}AI=null;paint();toast('Assistant déconnecté de cet appareil.')},
  export:()=>exportFile(),
  snooze:()=>{lsSet(LS_SNOOZE,String(Date.now()+7*864e5));paint()},
  impick:()=>{const i=$('#imp');if(i)i.click()},
  impreplace:()=>doImport(true),
  impmerge:()=>doImport(false),
  copy:()=>{
    try{backupFull().then(b=>navigator.clipboard.writeText(JSON.stringify(b,null,2))).then(()=>toast('Données copiées.'),()=>toast('Le navigateur a refusé la copie.'))}
    catch{toast('Le navigateur a refusé la copie.')}
  },
  wipe:()=>confirmBox('Effacer toutes tes données MyPlanner ? C’est définitif.','Tout effacer',()=>{
    if(!canWrite())return;
    for(const c of COLS)for(const id of Object.keys(S[c]))put(c,id,undefined,true);
    thForget();U.chats={};CHUNDO=null;try{localStorage.removeItem(LS_CHATS)}catch{}
    paint();toast('Toutes tes données ont été effacées.');
  })
};
const forms={
  cat:()=>{
    const n=$('#cat-n').value.trim().slice(0,24),c=$('#cat-c').value;if(!n)return;if(!isCol(c)){toast('Choisis une couleur.');return}
    const L=catsList().map(x=>({...x})),k=U.catK,prev=(S.meta.settings||{}).cats;
    if(k){const i=L.findIndex(x=>x.k===k);if(i<0){close();return}L[i]={...L[i],n,c}}else L.push({k:'cat-'+uid(),n,c});
    close();if(putSet({cats:L}))toast(k?'Catégorie modifiée.':`Catégorie « ${n} » ajoutée.`,()=>putSet({cats:prev}));
  },
  feel:f=>{
    const i=f.querySelector('input'),n=(i&&i.value||'').trim().slice(0,24),fl=feelList();if(!n)return;
    if(fl.some(x=>x.n.toLowerCase()===n.toLowerCase())){toast(`« ${n} » est déjà dans ta liste.`);return}
    if(fl.length>=FEEL_MAX)return;
    const inModal=!!f.closest('#modal');U.drafts[i.dataset.draft]='';
    if(putSet({feel:[...fl,{k:'f-'+uid(),n}]})){if(inModal)refreshFeel(true);else setTimeout(()=>{const e=document.getElementById(i.id);if(e)e.focus()},50)}
  },
  book:()=>{
    const v=id=>$('#'+id).value.trim(),t=v('bk-t').slice(0,120);if(!t)return;
    const id=U.bk.id,old=id?S.books[id]:null,st=U.bk.status;
    const pages=Math.max(0,Math.round(+v('bk-p')||0));let page=Math.max(0,Math.round(+v('bk-c')||0));if(pages)page=Math.min(page,pages);
    let start=isYmd(v('bk-s'))?v('bk-s'):'',end=isYmd(v('bk-e'))?v('bk-e'):'';
    if(st!=='lire'&&!start)start=today();if(st==='lu'&&!end)end=today();if(st==='lu'&&pages)page=pages;
    const o={...(old||{}),title:t,author:v('bk-a').slice(0,80),pages,page,status:st,start,end:st==='lu'?end:'',rating:U.bk.rating,note:$('#bk-n').value.slice(0,4000),created:(old&&old.created)||Date.now(),updated:Date.now()};
    close();if(put('books',id||uid(),o))toast(old?'Livre modifié.':`« ${t} » ajouté.`);
  },
  goale:()=>{
    const id=U.goalId,g=S.goals[id];if(!g){close();return}
    const t=$('#go-t').value.trim().slice(0,120),a=$('#go-a').value;if(!t)return;
    close();if(put('goals',id,{...g,title:t,area:AREA[a]?a:g.area,...freqPatch(U.goalFreq)}))toast('Objectif modifié.',()=>put('goals',id,g));
  },
  tk:()=>{
    const id=U.taskId,x=S.tasks[id];if(!x){close();return}
    const title=$('#tk-t').value.trim().slice(0,200),d=$('#tk-d').value;if(!title)return;
    close();if(put('tasks',id,{...x,title,date:isYmd(d)?d:null}))toast('Tâche modifiée.',()=>put('tasks',id,x));
  },
  tname:()=>{
    const n=str(($('#tname')||{}).value,30).trim(),o=U.tname||{};U.tname=null;
    if(!n){toast('Donne un nom à ton thème.');return}
    close();
    if(o.rename){const v=tSaved()[o.rename];if(v&&putSet({tsaved:withSaved(o.rename,{...v,name:n})}))toast(`Thème renommé en « ${n} ».`);return}
    if(createCustom(n)&&o.then)o.then();
  },
  dump:()=>{const t=(U.drafts.dump||'').trim();if(!t){toast('Écris d’abord ce que tu as en tête.');return}runDump(t,'dump')},
  goodpct:()=>{
    const v=+String(($('#gp')||{}).value||'').replace(',','.');if(!Number.isFinite(v))return;
    const g=Math.round(Math.min(100,Math.max(10,v))),prev=cfg().goodPct;close();
    if(g!==prev&&putSet({goodPct:g}))toast(`Une journée est maintenant réussie à partir de ${g} %.`,()=>putSet({goodPct:prev}));
  },
  task:()=>{const t=(U.drafts.qt||'').trim();if(!t)return;if(put('tasks',uid(),{title:cap(t),date:dk(),done:false,created:Date.now()})){U.drafts.qt='';paint()}}, /* pour le jour affiché */
  wk:()=>{
    const t=(U.drafts.wk||'').trim();if(!t)return;
    const p=parseLocal(t);
    /* un jour sans heure (ou « toute la journée ») = événement sur toute la journée */
    const allDay=!!(p.title&&p.date&&(p.allDay||!p.time));
    if(p.title&&p.date&&(allDay||p.time)){
      const id=uid();
      if(put('events',id,{title:p.title,date:p.date,allDay,time:allDay?'':p.time,dur:allDay?0:60,cat:p.cat,days:p.days,skip:[]})){
        U.drafts.wk='';U.week=Math.round((monday(fromYmd(p.date))-monday(new Date()))/(7*864e5));paint();
        toast(`Ajouté : ${p.title}, ${DAYS[wd(fromYmd(p.date))]} ${fmtDay(p.date)}${allDay?', toute la journée':' à '+p.time}${p.days.length?', chaque semaine':''}.`,()=>put('events',id,undefined));
      }
    }else if(AI)runDump(t,'wk');
    else toast('Précise au moins un jour, par exemple « dentiste mardi 16h30 » ou « Noël 25 décembre toute la journée ».');
  },
  note:()=>{const t=(U.drafts.nn||'').trim();if(!t)return;if(rec&&DICT)DICT.stop().catch(()=>{});if(put('notes',uid(),{text:t,created:Date.now()})){U.drafts.nn='';paint()}},
  ne:()=>{const v=$('#ne').value.trim(),n=S.notes[U.noteId];if(n&&v)put('notes',U.noteId,{...n,text:v});close()},
  ev:()=>{
    const v=id=>document.getElementById(id).value.trim(),t=v('ev-t');if(!t)return;
    const old=U.ev.id?S.events[U.ev.id]:null;
    const a=!!U.ev.allDay;
    if(!a)evTimes('ev-e');
    const o={title:t,date:isYmd(v('ev-d'))?v('ev-d'):today(),allDay:a,time:a?'':isHm(v('ev-h'))?v('ev-h'):'09:00',dur:a?0:Math.max(15,U.evDur||60),cat:catOf(v('ev-c'))?v('ev-c'):'',color:isCol(v('ev-col'))?v('ev-col'):'',days:[...U.ev.days].sort(),skip:arr(old&&old.skip)};
    if(put('events',U.ev.id||uid(),o)){close();toast(old?'Événement modifié.':'Événement ajouté.')}
  },
  goal:()=>{const t=(U.drafts.ng||'').trim();if(!t)return;const a=AREA[U.drafts.nga]?U.drafts.nga:'corps';if(put('goals',uid(),{title:t,area:a,daily:true,order:goalsList().length,created:Date.now()})){U.drafts.ng='';paint()}},
  ctr:()=>{const t=(U.drafts.nc||'').trim();if(!t)return;if(put('counters',uid(),{title:cap(t),start:today(),created:Date.now()})){U.drafts.nc='';paint()}},
  supp:()=>{const t=(U.drafts.ns||'').trim();if(!t)return;const s=cfg();if(s.supps.some(x=>x.toLowerCase()===t.toLowerCase())){U.drafts.ns='';paint();return}if(putSet({supps:[...s.supps,t]})){U.drafts.ns='';paint()}},
  isearch:()=>{const e=$('#isq');isRun(e?e.value:U.drafts.isq)},
  imgpass:async()=>{
    const el=$('#imgp'),v=el?el.value:'';if(!v)return;
    lsSet(LS_PASS,v);
    try{await srvFetch('api/check',{});if(SRV&&SRV.ai)AI=serverAI();paint();toast('Mot de passe enregistré sur cet appareil.');if(str(U.drafts.isq))isRun(U.drafts.isq)}
    catch(e){try{localStorage.removeItem(LS_PASS)}catch{}toast(e&&e.code==='unauthorized'?'Mot de passe incorrect.':(e&&e.message)||'Serveur injoignable.')}
  },
  aipass:async()=>{
    const el=$('#aip'),v=el?el.value:'';if(!v)return;
    lsSet(LS_PASS,v);
    try{await srvFetch('api/check',{});AI=serverAI();paint();toast('Assistant IA connecté sur cet appareil.')}
    catch(e){try{localStorage.removeItem(LS_PASS)}catch{}toast(e&&e.code==='unauthorized'?'Mot de passe incorrect.':(e&&e.message)||'Serveur injoignable.')}
  },
  chat:()=>{const t=(U.drafts.ci||'').trim();if(!t||thinking)return;U.drafts.ci='';ask(t)},
  setup:async()=>{
    const t=(U.drafts.setup||'').trim();
    if(!t){toast('Écris d’abord ce que tu veux pour 2027.');return}
    if(!AI)return;
    if(!canWrite()){toast('Encore un instant, ton planner se charge…');return}
    if(rec&&DICT)DICT.stop().catch(()=>{});
    busy=true;paint();
    try{const r=await aiJson(setupPrompt(t),'setup');if(r&&typeof r==='object'){applySetup(r);U.drafts.setup=''}else toast(`${cap(aiName())} n’a pas pu répondre. Réessaie.`)}
    catch(e){toast(aiErr(e))}
    finally{busy=false;paint()}
  }
};
const chg={
  dash:el=>{if(isYmd(el.value)){U.dash=el.value===today()?null:el.value;paint()}},
  feelname:el=>{const k=el.dataset.k,n=el.value.trim().slice(0,24),fl=feelList();if(!n||!fl.some(f=>f.k===k)){paint();return}putSet({feel:fl.map(f=>f.k===k?{...f,n}:f)})},
  curbk:el=>{const x=S.books[el.value];if(x)put('books',el.value,{...x,updated:Date.now()})},
  stkpage:el=>{if(VIEWS[el.value])location.hash=el.value},
  stkan:el=>{if(U.stkSel)updStk(U.stkSel,()=>({an:ANIMS.some(a=>a[0]===el.value)?el.value:''}))},
  imgname:el=>{const src=U.imgCur||'',id=src.slice(2),a=S.meta[id];if(!src.startsWith('u:')||!a)return;const n=str(el.value,60).trim();if(n&&n!==a.name)put('meta',id,{...a,name:n})},
  imgfile:async el=>{
    const f=el.files&&el.files[0];el.value='';if(!f)return;
    if(mode!=='local'){toast(ADD_ONLY);return}
    if(!/^image\//.test(f.type)){toast('Ce fichier n’est pas une image.');return}
    const bg=U.lib==='bg';
    try{
      const id=await addImage(f,{name:str(f.name,60).replace(/\.[^.]+$/,''),kind:bg?'fond':'perso',photo:bg||undefined});
      if(id){saveNow();pickSrc('u:'+id)}
    }catch(e){toast(e&&e.code==='full'?'Plus assez de place pour cette image : supprime d’anciennes images ou choisis-en une plus petite.':'Impossible de lire cette image.')}
  },
  imgfiles:el=>{
    const L=[...(el.files||[])].filter(f=>/^image\//.test(f.type)).slice(0,40);el.value='';
    if(!L.length){toast('Aucune image dans ces fichiers.');return}
    addMany(L,f=>f,f=>({name:str(f.name,60).replace(/\.[^.]+$/,'')}));
  },
  sleep:el=>{const f=el.dataset.f,v=el.value;upDay(dk(),D=>{if(isHm(v))D[f]=v;else delete D[f]})},
  wheel:el=>{const s=cfg();putSet({wheel:{...s.wheel,[el.dataset.k]:Math.round(clamp(el.value,1,10))}})},
  setf:el=>{
    const f=el.dataset.f;
    if(f==='name'||f==='appName'||f==='tagline'){putSet({[f]:el.value.trim().slice(0,40)});return}
    const v=+String(el.value).replace(',','.');if(!Number.isFinite(v)||v<=0){paint();return}
    const s=cfg(),p={[f]:f==='goodPct'?Math.round(Math.min(100,Math.max(10,v))):v};
    if(f==='sleepMin'&&v>s.sleepMax)p.sleepMax=v;
    if(f==='sleepMax'&&v<s.sleepMin)p.sleepMin=v;
    putSet(p);
  },
  th:el=>{
    const k=el.dataset.th,v=el.type==='range'?+el.value:el.value;
    if(k==='deco'){ /* le nouveau décor apporte son style de cartes et de titres, sauf si tu l'avais changé */
      const t=theme(),p={deco:v};
      if(skinOf(t)===decoSt(t.deco,'skin'))p.skin=decoSt(v,'skin');
      if(hxOf(t)===decoSt(t.deco,'hx'))p.hx=decoSt(v,'hx');
      putTheme(p);return;
    }
    putTheme({[k]:v});
  },
  imp:async el=>{
    const f=el.files&&el.files[0];el.value='';if(!f)return;
    if(f.size>20e6){toast('Ce fichier est trop gros pour être une sauvegarde MyPlanner.');return}
    let p;try{p=parseBackup(await f.text())}catch{toast('Ce fichier n’est pas une sauvegarde MyPlanner.');return}
    pendingImport=p;
    const d=p.at&&!isNaN(new Date(p.at))?new Date(p.at):null;
    modal(`<h2>Importer la sauvegarde</h2><p id="impsum"></p><p class="muted">« Tout remplacer » efface ton planner actuel et met celui du fichier à la place. « Fusionner » ajoute ce qui manque et met à jour ce qui existe déjà. Dans les deux cas, tu pourras annuler juste après.</p><div class="bar"><button class="btn" data-act="impreplace">Tout remplacer</button><button class="btn ghost" data-act="impmerge">Fusionner</button><button class="btn ghost" data-act="close">Annuler</button></div>`);
    $('#impsum').textContent=`${d?`Sauvegarde du ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`:'Sauvegarde'} : ${backupSummary(p.data)}.`;
  }
};

/* ---------- Événements du navigateur ---------- */
document.addEventListener('click',e=>{
  /* Récap : toucher à côté de la bulle la ferme */
  if(U.view==='recap'&&U.rcSel&&view.contains(e.target)&&!e.target.closest('.rtip,.rday')){U.rcSel=null;paint()}
  const el=e.target.closest('[data-act]');
  if(el&&acts[el.dataset.act])acts[el.dataset.act](el,e);
  const h=e.target.closest('[data-hold]');
  if(h&&e.detail===0)readStep(+h.dataset.hold);
});
document.addEventListener('submit',e=>{const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();if(forms[f.dataset.form])forms[f.dataset.form](f)});
document.addEventListener('input',e=>{
  const el=e.target;if(!el.dataset)return;
  if(el.dataset.draft){U.drafts[el.dataset.draft]=el.value;if(el.dataset.live)paint()}
  if(el.id==='imgq')imgFilter();
  if(el.type==='range'&&el.dataset.k){const o=document.getElementById('wo-'+el.dataset.k);if(o)o.textContent=el.value}
  if(/^ev-[hem]$/.test(el.id))evTimes(el.id);
  if(el.id==='ev-c'){const r=$('#ev-colr');if(r)r.hidden=!!el.value}
  if(el.dataset.hue)setCol(el.dataset.hue,hueHex(+el.value),null);
  if(U.ghost&&/^ev-[tdhmce]$/.test(el.id))syncGhost();
  if(el.dataset.th){ /* aperçu en direct, enregistré au relâchement (change) */
    const k=el.dataset.th,v=el.type==='range'?+el.value:el.value;
    applyTheme({...theme(),[k]:v});
    const o=document.getElementById('to-'+k);if(o)o.textContent=fmtTh(k,v);
  }
});
document.addEventListener('change',e=>{if(/^ev-[hem]$/.test(e.target.id))evTimes(e.target.id);if(e.target.id==='ev-c'){const r=$('#ev-colr');if(r)r.hidden=!!e.target.value}if(U.ghost&&/^ev-[tdhmce]$/.test(e.target.id))syncGhost();const el=e.target.closest('[data-chg]');if(el&&chg[el.dataset.chg])chg[el.dataset.chg](el)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#modal').hidden){close();return}
  if(e.key==='Escape'&&U.view==='recap'&&U.rcSel){U.rcSel=null;paint();return}
  if(e.key==='Escape'&&U.stkEdit){U.stkEdit=false;U.stkSel=null;paint();return}
  if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='ci'){e.preventDefault();e.target.form.requestSubmit()}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role=button][data-act]')){e.preventDefault();e.target.click()}
});
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.k)U.open[d.dataset.k]=d.open},true);
document.addEventListener('focusout',()=>{if(pend){pend=false;setTimeout(paint,0)}});
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')close()});
addEventListener('hashchange',route);

/* Appui long sur + / − (lecture) */
let hold=null,holdEnd=0;
const stopHold=()=>{if(hold){clearTimeout(hold);hold=null;paint()}};
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('[data-hold]');if(!b)return;
  e.preventDefault();stopHold();
  const d=+b.dataset.hold;if(!readStep(d))return;
  let n=0;holdEnd=Date.now()+8000;
  hold=setTimeout(function rep(){n++;if(Date.now()>holdEnd||!readStep(d*(n>12?5:1))){stopHold();return}hold=setTimeout(rep,110)},450);
});
['pointerup','pointercancel'].forEach(x=>document.addEventListener(x,stopHold));
addEventListener('blur',stopHold);

/* Survol à la souris dans Ma semaine : zone d'1 h en pointillés sous le curseur */
const dropHover=()=>{const o=$('.slot-hover');if(o)o.remove()};
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||DG)return;
  const db=e.target.closest&&e.target.closest('.db');
  if(!db||e.target.closest('.ev')||!$('#modal').hidden){dropHover();return}
  const m=slotMin(db,e.clientY),[h0,h1]=dbH(db);let el=$('.slot-hover');
  if(!el||el.parentNode!==db){dropHover();el=document.createElement('i');el.className='slot-hover';el.setAttribute('aria-hidden','true');db.appendChild(el)}
  if(el.dataset.m!==String(m)){el.dataset.m=m;el.style.top=`calc(${(m-h0*60)/60} * var(--rh))`;el.style.height=`calc(${Math.min(1,(h1*60-m)/60)} * var(--rh) - 3px)`;el.textContent=`${hmOf(m)} – ${hmOf(m+60)}`}
});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget)dropHover()});

/* Glisser une tâche : à droite fait, à gauche plus tard */
let sw=null,swEnd=0;
document.addEventListener('pointerdown',e=>{
  const r=e.target.closest('.task[data-id]');if(!r||e.target.closest('button'))return;
  sw={r,x:e.clientX,y:e.clientY,id:r.dataset.id,dx:0};
});
document.addEventListener('pointermove',e=>{
  if(!sw)return;
  if(!document.contains(sw.r)){sw=null;return}
  sw.dx=e.clientX-sw.x;
  if(Math.abs(e.clientY-sw.y)>28&&Math.abs(sw.dx)<24){sw.r.style.transform='';sw=null;return}
  sw.r.style.transform=`translateX(${sw.dx}px)`;
  sw.r.classList.toggle('go-r',sw.dx>70);sw.r.classList.toggle('go-l',sw.dx<-70);
});
const endSwipe=()=>{if(!sw)return;const {dx,id,r}=sw;sw=null;if(Math.abs(dx)>8)swEnd=Date.now();r.style.transform='';r.classList.remove('go-r','go-l');if(dx>70)taskDone(id);else if(dx<-70)taskLater(id)};
document.addEventListener('pointerup',endSwipe);
document.addEventListener('pointercancel',()=>{if(sw){sw.r.style.transform='';sw=null}});

/* ----- Glisser-déposer des rendez-vous (Ma semaine et Ma journée en agenda), comme Google Agenda -----
   Souris : appuyer puis bouger. Doigt : appui long (0,35 s) puis glisser ; la page ne défile plus pendant ce temps.
   Le bas d'un bloc sert à changer la durée. Aimantation au quart d'heure. Échap annule.
   Lâché tout en haut du jour (ligne « Journée »), il passe en « toute la journée » ; un événement « toute la journée »
   lâché dans les heures devient un rendez-vous d'1 h.
   Pour un rendez-vous qui se répète, on demande : ce jour-là seulement, ou toute la série. */
let dragEnd=0;
const SNAP=15;
const dayShort=k=>{const d=fromYmd(k);return `${D3[wd(d)]} ${d.getDate()}`};
/* colonne la plus proche du pointeur, horizontalement */
const nearCol=(els,x)=>{let best=null,bd=1e9;for(const c of els){const r=c.getBoundingClientRect(),d=x<r.left?r.left-x:x>r.right?x-r.right:0;if(d<bd){bd=d;best=c}}return best};
function dgStart(){
  DG.on=true;clearTimeout(DG.timer);dropHover();
  DG.el.classList.add('dragging');document.body.classList.add('evdrag');
  if(DG.type==='mouse'&&DG.el.setPointerCapture)try{DG.el.setPointerCapture(DG.pid)}catch{}
  if(DG.type!=='mouse'&&navigator.vibrate)navigator.vibrate(15);
  dgMove();dgAuto();
}
/* zone visée : ligne « toute la journée » du jour (au-dessus de la grille) ou grille des heures */
function dgZone(){
  if(DG.resize){const db=DG.el.closest('.db');return db&&{mode:'tm',db}}
  const db=nearCol([...document.querySelectorAll('.wkg .db, .agc .db')],DG.px);if(!db)return null;
  if(DG.py<db.getBoundingClientRect().top){const ad=[...document.querySelectorAll('.wkg .ad, .agc .agi')].find(x=>x.dataset.d===db.dataset.d);if(ad)return {mode:'ad',ad}}
  return {mode:'tm',db};
}
function dgMove(){
  const x=DG.ev,z=dgZone();if(!z)return;
  const kind=z.mode==='ad'?'ade':'ev';
  if(!DG.pv||DG.pv.dataset.kind!==kind){if(DG.pv)DG.pv.remove();const pv=document.createElement(kind==='ade'?'span':'div');pv.className=kind+' dragpv';pv.dataset.kind=kind;pv.setAttribute('aria-hidden','true');DG.pv=pv}
  DG.mode=z.mode;
  if(z.mode==='ad'){
    DG.k=z.ad.dataset.d;if(DG.pv.parentNode!==z.ad)z.ad.prepend(DG.pv);
    DG.pv.style.cssText=`--c:${evc(x)}`;DG.pv.textContent=x.title||'(Sans titre)';return;
  }
  const db=z.db,[h0,h1]=dbH(db),r=db.getBoundingClientRect(),pm=(h1-h0)*60/r.height; /* minutes par pixel */
  const dur=DG.allDay?60:DG.dur; /* un événement « toute la journée » posé dans les heures dure 1 h */
  let s,e;
  if(DG.resize){s=DG.start;e=clamp(Math.round((h0*60+(DG.py-r.top)*pm)/SNAP)*SNAP,s+SNAP,24*60);DG.dur2=e-s}
  else{s=clamp(Math.round((h0*60+(DG.py-DG.offY-r.top)*pm)/SNAP)*SNAP,h0*60,h1*60-SNAP);e=s+dur;DG.m=s}
  DG.k=db.dataset.d;
  if(DG.pv.parentNode!==db)db.appendChild(DG.pv);
  DG.pv.classList.toggle('one',e-s<=60);
  DG.pv.style.cssText=`${vbox(s,e,h0,h1)};left:3px;right:3px;--c:${evc(x)}`;
  const when=`${hmOf(s)} – ${hmOf(e)}`+(DG.resize?` · ${fmtDur(e-s)}`:'');
  DG.pv.innerHTML=`<b>${esc(x.title||'(Sans titre)')}</b><span>${db.closest('.agc')?'':esc(dayShort(DG.k))+' · '}${when}</span>`;
}
/* près d'un bord, la page (et la grille de la semaine sur petit écran) défile toute seule */
function dgAuto(){
  if(!DG||!DG.on)return;
  const mr=main.getBoundingClientRect(),wk=$('.wk'),E=56;let moved=false;
  const vy=DG.py<mr.top+E?-12:DG.py>mr.bottom-E?12:0;
  if(vy){const b=main.scrollTop;main.scrollTop+=vy;moved=main.scrollTop!==b}
  if(wk&&!DG.resize){const wr=wk.getBoundingClientRect(),vx=DG.px<wr.left+30?-12:DG.px>wr.right-30?12:0;if(vx){const b=wk.scrollLeft;wk.scrollLeft+=vx;moved=moved||wk.scrollLeft!==b}}
  if(moved)dgMove();
  DG.raf=requestAnimationFrame(dgAuto);
}
function dgEnd(){
  const D=DG;DG=null;if(!D)return null;
  clearTimeout(D.timer);cancelAnimationFrame(D.raf);
  if(D.on){dragEnd=Date.now();D.el.classList.remove('dragging');document.body.classList.remove('evdrag');if(D.pv)D.pv.remove()}
  return D;
}
function dgCancel(){const D=dgEnd();if(D&&D.pend)paint()}
function dgDrop(){
  const D=dgEnd();if(!D)return;
  const x=S.events[D.id];if(!x||!D.k||!D.mode){if(D.pend)paint();return}
  const patch={};
  if(D.resize){if(D.dur2&&D.dur2!==D.dur)patch.dur=D.dur2}
  else if(D.mode==='ad'){if(!D.allDay)Object.assign(patch,{allDay:true,time:'',dur:0})}
  else if(D.allDay)Object.assign(patch,{allDay:false,time:hmOf(D.m),dur:60});
  else if(hmOf(D.m)!==(isHm(x.time)?x.time:'09:00'))patch.time=hmOf(D.m);
  if(D.k===D.from&&!Object.keys(patch).length){if(D.pend)paint();return}
  moveEv(D.id,D.from,D.k,patch);
}
/* Applique le déplacement ; pour une série, demande d'abord ce qu'il faut changer */
function moveEv(id,from,k,patch,scope){
  const x=S.events[id];if(!x)return;
  const rep=arr(x.days).length>0,name=String(x.title||'(Sans titre)');
  if(rep&&!scope){
    U.mv={id,from,k,patch};
    modal(`<h2>Rendez-vous qui se répète</h2><p>« ${esc(name)} » revient chaque semaine. Tu veux changer quoi ?</p><div class="bar"><button class="btn" data-act="mvone">Seulement le ${esc(fmtDay(from))}</button><button class="btn ghost" data-act="mvall">Toute la série</button><button class="btn ghost" data-act="close">Annuler</button></div>`);
    return;
  }
  const time=patch.time||x.time,series=rep&&scope==='all',on=k===from?'':series?` le ${DAYS[wd(fromYmd(k))]}`:` le ${dayLong(k).toLowerCase()}`;
  const what=patch.allDay===true?`passe en « toute la journée »${on}`
    :patch.allDay===false?`passe à ${time}${on} (${fmtDur(patch.dur)})`
    :k===from&&!patch.time?`dure maintenant ${fmtDur(patch.dur)}`
    :series&&k!==from?`passe du ${DAYS[wd(fromYmd(from))]} au ${DAYS[wd(fromYmd(k))]}${x.allDay?'':' à '+time}`
    :`déplacé ${k===from?'à '+time:'au '+dayLong(k).toLowerCase()+(x.allDay?'':' à '+time)}`;
  if(!rep||scope==='all'){
    const o={...x,...patch};
    if(k!==from){
      if(rep){const a=wd(fromYmd(from)),b=wd(fromYmd(k));o.days=[...new Set(arr(x.days).map(d=>d===a?b:d))].sort((p,q)=>p-q);if(isYmd(x.date)&&k<x.date)o.date=k}
      else o.date=k;
    }
    if(put('events',id,o))toast(`« ${name} » ${what}${rep?' (toute la série)':''}.`,()=>put('events',id,x));
  }else{ /* ce jour-là seulement : on le retire de la série et on crée un rendez-vous à part */
    const nid=uid(),one={...x,...patch,date:k,days:[],skip:[]};
    put('events',id,{...x,skip:[...arr(x.skip),from]},true);
    if(put('events',nid,one))toast(`« ${name} » ${what} (ce jour-là seulement).`,()=>{put('events',nid,undefined,true);put('events',id,x)});
  }
}
document.addEventListener('pointerdown',e=>{
  if(e.button>0||DG||!$('#modal').hidden)return;
  const el=e.target.closest&&e.target.closest('.wkg .ev[data-act=evedit], .agc .ev[data-act=evedit], .wkg .ade[data-act=evedit], .agc .ade[data-act=evedit]');if(!el)return;
  const x=S.events[el.dataset.id];if(!x)return;
  const r=el.getBoundingClientRect(),allDay=el.classList.contains('ade'),mouse=e.pointerType==='mouse';
  const rz=Math.min(mouse?8:14,r.height/3); /* bande du bas qui sert à étirer */
  DG={id:el.dataset.id,ev:x,el,from:el.dataset.d,allDay,resize:!allDay&&e.clientY>r.bottom-rz,
    x0:e.clientX,y0:e.clientY,px:e.clientX,py:e.clientY,offY:e.clientY-r.top,pid:e.pointerId,type:e.pointerType,on:false,
    dur:Math.max(15,+x.dur||60),start:isHm(x.time)?hm2m(x.time):540};
  if(!mouse)DG.timer=setTimeout(()=>{if(DG&&!DG.on)dgStart()},350);
});
document.addEventListener('pointermove',e=>{
  if(!DG||e.pointerId!==DG.pid)return;
  DG.px=e.clientX;DG.py=e.clientY;
  if(!DG.on){
    const d=Math.hypot(DG.px-DG.x0,DG.py-DG.y0);
    if(DG.type==='mouse'){if(d>5)dgStart()}
    else if(d>10){clearTimeout(DG.timer);DG=null} /* le doigt bouge avant l'appui long : on laisse défiler la page */
    return;
  }
  dgMove();
});
document.addEventListener('pointerup',e=>{if(DG&&e.pointerId===DG.pid){if(DG.on)dgDrop();else dgEnd()}});
document.addEventListener('pointercancel',e=>{if(DG&&e.pointerId===DG.pid)dgCancel()});
document.addEventListener('touchmove',e=>{if(DG&&DG.on&&e.cancelable)e.preventDefault()},{passive:false}); /* pendant le glisser au doigt, la page ne défile pas */
document.addEventListener('contextmenu',e=>{if(DG||(e.target.closest&&e.target.closest('.wkg .ev, .agc .ev, .wkg .ade, .agc .ade')))e.preventDefault()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&DG&&DG.on){e.stopPropagation();dgCancel()}},true);
addEventListener('blur',()=>{if(DG)dgCancel()});
/* juste après un glisser, le clic qui suit n'ouvre rien */
addEventListener('click',e=>{if(Date.now()-dragEnd<400){e.stopPropagation();e.preventDefault()}},true);


/* ---------- Icônes des nouveautés ---------- */
Object.assign(IC,{
  cake:'<path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7"/><path d="M5 16.5c1.2.9 2.3.9 3.5 0s2.3-.9 3.5 0 2.3.9 3.5 0 2.3-.9 3.5 0"/><path d="M8 12V9.5M12 12V8.5M16 12V9.5"/><path d="M12 5.8c-.9-.8-.9-1.9 0-3.3.9 1.4.9 2.5 0 3.3z"/>',
  cloud:'<path d="M7 18.5h10.5a4 4 0 0 0 .4-8 6 6 0 0 0-11.5-1.2A4.6 4.6 0 0 0 7 18.5z"/>',
  gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13M12 8c-1.5-3-5-4.2-5.6-2.2S9 8 12 8zM12 8c1.5-3 5-4.2 5.6-2.2S15 8 12 8z"/>',
  play:'<path d="M7 4.5v15l12-7.5z"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  shoe:'<path d="M3 16V8.5l3.2-1.2 2 3 4 1.2 5.6 1.8a3.4 3.4 0 0 1 2.2 3.2V16zM3 19h18"/><path d="M9.5 12.2 11 10M12.5 13.1 14 11"/>',
  rings:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2"/>',
  film:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  tv:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="m8.5 2.5 3.5 3.5 3.5-3.5M8 22h8"/>',
  pad:'<path d="M7.5 7h9a5 5 0 0 1 4.9 6l-.8 3.9a2.6 2.6 0 0 1-4.5 1.2L14.6 16H9.4l-1.5 2.1a2.6 2.6 0 0 1-4.5-1.2L2.6 13A5 5 0 0 1 7.5 7z"/><path d="M7.5 10v3M6 11.5h3M15.5 11h.01M17.5 13h.01"/>',
});

/* ---------- Mes anneaux du jour : un anneau de points lumineux par élément du jour ----------
   Les éléments du score (habitudes, médicaments, eau, lecture, tâches), puis les pas et le sommeil.
   Chaque anneau s'allume depuis le haut, dans le sens des aiguilles d'une montre, à mesure qu'on avance. */
const RCOL={Habitudes:'#ff4fd8',Médicaments:'#b46bff',Eau:'#2ec8ff',Lecture:'#ffab2e','Tâches rapides':'#35f5a0',Pas:'#ff6a4d','Météo du matin':'#ffe94a',Sommeil:'#7f8cff'};
function ringData(k){
  const D=day(k),P=scoreParts(k).map(p=>({n:p.n,v:p.v,t:p.t}));
  if(vis('sleep')){const h=sleepH(D);P.push({n:'Sommeil',v:h==null?0:sleepGold(h),t:h==null?'pas encore noté':`${fmtH(h)} de nuit`})}
  return P.slice(0,8).map(p=>({...p,c:RCOL[p.n]||'#9fb3c8'}));
}
function cardRings(){
  const k=dk(),P=ringData(k);
  if(!P.length)return '';
  const anim=U.ringK!==k;U.ringK=k; /* les points s'allument un par un seulement quand on arrive sur le jour */
  const C=120,R0=108,STEP=Math.min(16,(R0-24)/Math.max(1,P.length-1)),DR=Math.min(4.6,STEP*.33),full=P.filter(p=>p.v>=.999).length; /* jusqu'à 8 anneaux */
  let dots='',seq=0;
  P.forEach((p,i)=>{
    const R=R0-i*STEP,N=Math.max(12,Math.round(2*Math.PI*R/(DR*2.6))),lit=Math.round(Math.min(1,p.v)*N);
    let g=`<g class="rg" style="--c:${p.c}"><title>${esc(p.n)} : ${Math.round(p.v*100)} % (${esc(p.t)})</title>`;
    for(let j=0;j<N;j++){
      const a=j/N*2*Math.PI-Math.PI/2,x=(C+R*Math.cos(a)).toFixed(1),y=(C+R*Math.sin(a)).toFixed(1);
      g+=j<lit?`<circle class="rd on" cx="${x}" cy="${y}" r="${DR.toFixed(2)}" style="--d:${(seq++*10+i*40)}ms"/>`:`<circle class="rd" cx="${x}" cy="${y}" r="${(DR*.74).toFixed(2)}"/>`;
    }
    dots+=g+'</g>';
  });
  const sc=Math.round(score(k)*100);
  return `<article class="card ringc c-rings"><div class="ch"><h3>${ic('rings')} Mes anneaux du jour</h3><span class="pill">${full?`${full} bouclé${full>1?'s':''} sur ${P.length}`:`${P.length} anneaux`}</span></div>
  <div class="rings${anim?' anim':''}"><div class="rsvg"><svg viewBox="0 0 240 240" role="img" aria-label="Mes anneaux du jour">${dots}</svg><div class="rctr"><b class="dot">${sc}%</b><small>score</small></div></div>
  <ul class="rgl">${P.map(p=>`<li style="--c:${p.c}"${p.v>=.999?' class="full"':''}><i></i><b>${esc(p.n)}</b><small>${esc(p.t)}</small><em class="dot">${Math.round(p.v*100)}%</em></li>`).join('')}</ul></div></article>`;
}


/* =====================================================================================================
   Nouveautés : météo du matin, nombre de pas, sommeil à glisser, anniversaires, loisirs (films, séries,
   animés, jeux vidéo) et assistant vocal.
   ===================================================================================================== */

/* ---------- Comment je me sens ce matin : une météo de 1 (orage) à 5 (grand soleil), dans day.sky ---------- */
const SKY=[null,
  {n:'Orageux',d:'Journée difficile : vas-y doucement avec toi'},
  {n:'Pluvieux',d:'Un peu maussade ce matin'},
  {n:'Nuageux',d:'Ni bien ni mal, tranquille'},
  {n:'Éclaircies',d:'Ça va plutôt bien'},
  {n:'Grand soleil',d:'En pleine forme aujourd’hui'}];
/* icônes dessinées pour l'app (nuages faits de cercles, dégradés doux) ; s = taille en px */
function wx(n,s=58){
  const lg=(id,a,b,y1,y2)=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const cloud=(f,tr='')=>`<g class="wcl" fill="${f}"${tr?` transform="${tr}"`:''}><circle cx="22" cy="38" r="10"/><circle cx="34" cy="30" r="13"/><circle cx="46" cy="39" r="9"/><rect x="22" y="36" width="24" height="12"/></g>`;
  const sun=(cx,cy,r)=>`<g class="wrays" style="transform-origin:${cx}px ${cy}px" stroke="#ffc847" stroke-width="3.2" stroke-linecap="round">${[...Array(8)].map((_,i)=>{const a=i*Math.PI/4,c=Math.cos(a),si=Math.sin(a);return `<line x1="${(cx+c*(r+4.5)).toFixed(1)}" y1="${(cy+si*(r+4.5)).toFixed(1)}" x2="${(cx+c*(r+9)).toFixed(1)}" y2="${(cy+si*(r+9)).toFixed(1)}"/>`}).join('')}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#wxs)"/>`;
  const sunG='<radialGradient id="wxs" cx=".38" cy=".34" r=".8"><stop offset="0" stop-color="#fff8d6"/><stop offset=".5" stop-color="#ffd25a"/><stop offset="1" stop-color="#f6a019"/></radialGradient>';
  const drop=(x,i)=>`<path class="wdrop" style="animation-delay:${i*.35}s" d="M${x} 49c-1.7 2.7-2.5 4.1-2.5 5.2a2.5 2.5 0 0 0 5 0c0-1.1-.8-2.5-2.5-5.2z" fill="#74c4ff"/>`;
  const body=[null,
    `<defs>${lg('wx1','#9aa3b6','#4a5368',14,44)}</defs>${cloud('url(#wx1)','translate(0 -5)')}<path class="wbolt" d="M35 39 27 52h6l-3 10 11-15h-6l4-8z" fill="#ffd54a" stroke="#f1a514" stroke-width="1" stroke-linejoin="round"/>`,
    `<defs>${lg('wx2','#e4ebf5','#8d9db7',14,44)}</defs>${cloud('url(#wx2)','translate(0 -5)')}${[24,33,42].map(drop).join('')}`,
    `<defs>${lg('wx3b','#b4bfd0','#7f8ca3',12,40)}${lg('wx3','#ffffff','#c5d0e1',17,48)}</defs>${cloud('url(#wx3b)','translate(14 -9) scale(.72)')}${cloud('url(#wx3)','translate(-3 2)')}`,
    `<defs>${sunG}${lg('wx4','#ffffff','#d2dbe9',17,48)}</defs>${sun(41,23,9)}${cloud('url(#wx4)','translate(-5 4)')}`,
    `<defs>${sunG}</defs>${sun(32,32,13)}`][n]||'';
  return `<svg class="wx w${n}" width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
}
function cardSky(){
  const k=dk(),v=+day(k).sky||0,t=k===today(),wk=[...Array(7)].map((_,i)=>ymd(addDays(fromYmd(k),i-6)));
  return `<article class="card skyc c-sky"><div class="ch"><h3>${ic('cloud')} ${t?'Comment je me sens ce matin ?':'Comment je me sentais ce matin-là ?'}</h3></div>
  <div class="sky" role="group" aria-label="Ma météo du matin">${[1,2,3,4,5].map(n=>`<button class="skb${v===n?' on':''}" data-act="sky" data-v="${n}" aria-pressed="${v===n}" aria-label="${SKY[n].n}" title="${SKY[n].n}">${wx(n)}</button>`).join('')}</div>
  <div class="skyt">${v?`<b>${SKY[v].n}</b><span>${SKY[v].d}</span>`:'<b>Touche la météo qui te ressemble</b><span>Du gros orage au grand soleil</span>'}</div>
  <div class="skyw" title="Ma météo des 7 derniers jours">${wk.map(p=>{const x=+(S.days[p]||{}).sky||0;return `<span class="${p===k?'cur':''}">${x?wx(x,24):'<i></i>'}<small>${D1[wd(fromYmd(p))]}</small></span>`}).join('')}</div></article>`;
}

/* ---------- Nombre de pas (day.steps) : anneau à faire glisser, + 1 000, remise à zéro ---------- */
const fmtInt=n=>Math.round(+n||0).toLocaleString('fr-FR');
const stepsInfo=n=>n?`≈ ${fmtN((n*0.00075).toFixed(1))} km · ${fmtInt(n*0.04)} kcal`:'Pas encore de pas ce jour-là.';
function stepRing(f){
  const R=78,c=2*Math.PI*R,a=Math.min(1,f)*2*Math.PI-Math.PI/2;
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><circle class="srt" cx="100" cy="100" r="${R}"/><circle class="srf" cx="100" cy="100" r="${R}" stroke-dasharray="${(Math.min(1,f)*c).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 100 100)"/><circle class="srk" cx="${(100+R*Math.cos(a)).toFixed(1)}" cy="${(100+R*Math.sin(a)).toFixed(1)}" r="11"/></svg>`;
}
function cardSteps(){
  const k=dk(),n=Math.max(0,Math.round(+day(k).steps||0)),g=cfg().stepsGoal;
  return `<article class="card stc c-steps"><div class="ch"><h3>${ic('shoe')} Pas</h3><span class="pill" id="stp">${n>=g?ic('check',14)+' Objectif atteint':'Objectif '+fmtInt(g)}</span></div>
  <div class="steps"><div class="sring${n>=g?' full':''}" id="sring" data-k="${k}" role="slider" tabindex="0" aria-label="Nombre de pas (flèches : 100 de plus ou de moins)" aria-valuemin="0" aria-valuemax="${g}" aria-valuenow="${n}">${stepRing(n/g)}<div class="srv"><span class="dot num" id="stv">${fmtInt(n)}</span><small>sur ${fmtInt(g)}</small></div></div>
  <div class="sside"><button class="btn ghost" data-act="steps" data-n="1000">${ic('plus',16)} 1 000</button><button class="btn ghost" data-act="stepsreset"${n?'':' disabled'}>${ic('undo',16)} Remettre à zéro</button><p class="muted sm" id="stx">${stepsInfo(n)}</p><p class="muted sm">Fais glisser l’anneau ou touche + 1 000.</p></div></div></article>`;
}
function stepsShow(box,n){ /* mise à jour pendant le glissement, sans tout redessiner */
  const g=cfg().stepsGoal;box.querySelector('svg').outerHTML=stepRing(n/g);box.classList.toggle('full',n>=g);box.setAttribute('aria-valuenow',n);
  const a=$('#stv'),b=$('#stx');if(a)a.textContent=fmtInt(n);if(b)b.textContent=stepsInfo(n);
}
const stepsSet=(k,n)=>upDay(k,D=>{n=Math.max(0,Math.min(200000,Math.round(n)));if(n)D.steps=n;else delete D.steps});
let STP=null;
const ringF=(el,e)=>{const r=el.getBoundingClientRect();let a=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)+Math.PI/2;if(a<0)a+=2*Math.PI;return a/(2*Math.PI)};
document.addEventListener('pointerdown',e=>{
  const box=e.target.closest&&e.target.closest('#sring');if(!box||e.button>0)return;
  e.preventDefault();try{box.setPointerCapture(e.pointerId)}catch{}
  const g=cfg().stepsGoal,n0=Math.round(+day(box.dataset.k).steps||0);
  STP={box,k:box.dataset.k,g,f:Math.min(1,n0/g),n:n0,moved:false};stepsMove(e);
});
function stepsMove(e){
  if(!STP)return;let f=ringF(STP.box,e);
  if(STP.f>.8&&f<.2)f=1;else if(STP.f<.2&&f>.8)f=0; /* pas de saut d'un tour complet en passant par le haut */
  STP.f=f;STP.moved=true;STP.n=Math.round(f*STP.g/100)*100;stepsShow(STP.box,STP.n);
}
document.addEventListener('pointermove',e=>{if(STP)stepsMove(e)});
const stepsEnd=()=>{if(!STP)return;const x=STP;STP=null;if(x.moved)stepsSet(x.k,x.n)};
['pointerup','pointercancel'].forEach(x=>document.addEventListener(x,stepsEnd));
document.addEventListener('keydown',e=>{
  if(e.target.id!=='sring')return;const d={ArrowUp:100,ArrowRight:100,ArrowDown:-100,ArrowLeft:-100,PageUp:1000,PageDown:-1000}[e.key];if(!d)return;
  e.preventDefault();const k=e.target.dataset.k;stepsSet(k,(+day(k).steps||0)+d);requestAnimationFrame(()=>{const s=$('#sring');if(s)s.focus()});
});

/* ---------- Sommeil : cadran de 24 h, la lune (coucher) et le soleil (lever) se font glisser ----------
   Les chiffres se dorent à mesure que la nuit approche de l'objectif (tout dorés dans l'objectif). */
const hmMin=t=>{const[h,m]=t.split(':').map(Number);return h*60+m};
const sleepQ=h=>{const s=cfg();return h==null?'Fais glisser la lune et le soleil':h<s.sleepMin-1.5?'Nuit courte':h<s.sleepMin?'Un peu juste':h<=s.sleepMax?'Dans l’objectif':'Nuit longue'};
function sleepGold(h){const s=cfg();if(h==null)return 0;const d=h<s.sleepMin?s.sleepMin-h:h>s.sleepMax?h-s.sleepMax:0;return Math.max(0,1-d/3)}
const sleepCenter=h=>{const g=sleepGold(h);return `<span class="dot num sdv${g>=1?' gold':''}" style="--g:${g.toFixed(2)}">${h==null?'–:––':fmtH(h)}</span><small>${esc(sleepQ(h))}</small>`};
function dialInner(bed,wake){
  const C=120,R=92,pt=(m,r=R)=>{const a=m/1440*2*Math.PI-Math.PI/2;return [C+r*Math.cos(a),C+r*Math.sin(a)]};
  const b=hmMin(bed),w=hmMin(wake),d=(w-b+1440)%1440,[x1,y1]=pt(b),[x2,y2]=pt(w),s=cfg();
  let t='';
  for(let h=0;h<24;h++){const [a1,b1]=pt(h*60,h%6?68:64),[a2,b2]=pt(h*60,72);t+=`<line class="sdk${h%6?'':' mj'}" x1="${a1.toFixed(1)}" y1="${b1.toFixed(1)}" x2="${a2.toFixed(1)}" y2="${b2.toFixed(1)}"/>`}
  const lb=[[0,'0 h'],[360,'6 h'],[720,'12 h'],[1080,'18 h']].map(([m,l])=>{const [x,y]=pt(m,52);return `<text class="sdl" x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}">${l}</text>`}).join('');
  /* repère de l'objectif : où devrait sonner le réveil pour dormir sleepMin à sleepMax heures */
  const g1=(b+s.sleepMin*60)%1440,g2=(b+s.sleepMax*60)%1440,[gx1,gy1]=pt(g1,108),[gx2,gy2]=pt(g2,108),gd=(g2-g1+1440)%1440;
  const hd=(m,cls,i)=>{const [x,y]=pt(m);return `<g class="sdh ${cls}" data-h="${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="17"/><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(-9 -9) scale(.75)">${IC[i]}</g></g>`};
  return `<defs><linearGradient id="sdg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f9bff"/><stop offset="1" stop-color="#ffcf5c"/></linearGradient></defs>
  <circle class="sdtr" cx="${C}" cy="${C}" r="${R}"/>${t}${lb}
  <path class="sdgo" d="M${gx1.toFixed(1)} ${gy1.toFixed(1)}A108 108 0 ${gd>720?1:0} 1 ${gx2.toFixed(1)} ${gy2.toFixed(1)}"/>
  ${d?`<path class="sdarc" d="M${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 ${d>720?1:0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`:''}
  ${hd(b,'bed','moon')}${hd(w,'wake','sun')}`;
}
function cardSleep(){
  const s=cfg(),k=dk(),D=day(k),h=sleepH(D);
  const bed=isHm(D.bed)?D.bed:'23:00',wake=isHm(D.wake)?D.wake:'07:00';
  return `<article class="card c-sleep"><div class="ch"><h3>${ic('moon')} Sommeil</h3>${coachPill('sommeil')}</div>
  <div class="sdial${h==null?' ghost':''}" id="sdial" data-k="${k}"><svg viewBox="0 0 240 240" role="img" aria-label="Cadran du sommeil : coucher ${bed}, lever ${wake}">${dialInner(bed,wake)}</svg><div class="sdc" id="sdc">${sleepCenter(h)}</div></div>
  <div class="two sdt"><label><span>${ic('moon',16)} Coucher</span><input type="time" id="sl-bed" data-chg="sleep" data-f="bed" value="${esc(isHm(D.bed)?D.bed:'')}"></label><label><span>${ic('sun',16)} Lever</span><input type="time" id="sl-wake" data-chg="sleep" data-f="wake" value="${esc(isHm(D.wake)?D.wake:'')}"></label></div>
  <p class="muted sm" style="margin:0">Objectif : ${fmtN(s.sleepMin)} à ${fmtN(s.sleepMax)} h · le trait doré montre l’heure de lever idéale.</p></article>`;
}
let SD=null;
const dialMin=(svg,e)=>{const r=svg.getBoundingClientRect();let a=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)+Math.PI/2;if(a<0)a+=2*Math.PI;return Math.round(a/(2*Math.PI)*1440/5)*5%1440};
const cDist=(a,b)=>{const d=Math.abs(a-b)%1440;return Math.min(d,1440-d)};
document.addEventListener('pointerdown',e=>{
  const svg=e.target.closest&&e.target.closest('#sdial svg');if(!svg||e.button>0)return;
  const box=svg.parentNode,k=box.dataset.k,D=day(k),m=dialMin(svg,e);
  const bed=hmMin(isHm(D.bed)?D.bed:'23:00'),wake=hmMin(isHm(D.wake)?D.wake:'07:00');
  const h=e.target.closest('[data-h]');
  const which=h?h.dataset.h:e.target.closest('.sdarc')?'both':cDist(m,bed)<=cDist(m,wake)?'bed':'wake';
  e.preventDefault();try{svg.setPointerCapture(e.pointerId)}catch{}
  SD={svg,box,k,bed,wake,which,m0:m,b0:bed,w0:wake,moved:false};
  if(which!=='both')sdMove(m);
});
function sdMove(m){
  if(SD.which==='bed'){if(m!==SD.wake)SD.bed=m}
  else if(SD.which==='wake'){if(m!==SD.bed)SD.wake=m}
  else{const d=m-SD.m0;SD.bed=(SD.b0+d+1440)%1440;SD.wake=(SD.w0+d+1440)%1440}
  SD.moved=true;
  const b=hmOf(SD.bed),w=hmOf(SD.wake);
  SD.svg.innerHTML=dialInner(b,w);SD.box.classList.remove('ghost');
  const c=SD.box.querySelector('.sdc');if(c)c.innerHTML=sleepCenter(((SD.wake-SD.bed+1440)%1440||1440)/60);
  const i1=$('#sl-bed'),i2=$('#sl-wake');if(i1)i1.value=b;if(i2)i2.value=w;
}
document.addEventListener('pointermove',e=>{if(SD)sdMove(dialMin(SD.svg,e))});
const sdEnd=()=>{if(!SD)return;const x=SD;SD=null;if(x.moved)upDay(x.k,D=>{D.bed=hmOf(x.bed);D.wake=hmOf(x.wake)})};
['pointerup','pointercancel'].forEach(x=>document.addEventListener(x,sdEnd));


/* ---------- Anniversaires (collection people) ----------
   {first, last, nick, rel ('moi' | 'famille' | 'ami' | 'collegue' | 'autre'), m (mois 1-12), d (jour), y (année, facultative),
    gifts (idées cadeaux), created}. Mon anniversaire est une fiche « moi » (une seule). */
const RELS=[['famille','Famille'],['ami','Ami·e'],['collegue','Collègue'],['autre','Autre']];
const RELN={moi:'Moi',famille:'Famille',ami:'Ami·e',collegue:'Collègue',autre:'Autre'};
function peopleList(){
  const yy=new Date().getFullYear();
  return list('people').map(p=>({...p,first:str(p.first,40),last:str(p.last,40),nick:str(p.nick,30),rel:RELN[p.rel]?p.rel:'autre',m:Math.round(+p.m||0),d:Math.round(+p.d||0),y:+p.y>=1900&&+p.y<=yy?Math.round(+p.y):null,gifts:str(p.gifts,1000)}))
    .filter(p=>p.m>=1&&p.m<=12&&p.d>=1&&p.d<=new Date(2024,p.m,0).getDate()&&(p.rel==='moi'||p.first||p.nick||p.last));
}
const pName=p=>p.rel==='moi'?(cfg().name||'Moi'):[p.first,p.last].filter(Boolean).join(' ')||p.nick;
const pShort=p=>p.rel==='moi'?'toi':p.nick||p.first||p.last;
const nameHue=s=>{let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
const avatar=(p,cls)=>{const n=pName(p),w=n.split(/[\s-]+/).filter(Boolean);return `<span class="av${cls?' '+cls:''}" style="--h:${nameHue(n)}" aria-hidden="true">${esc(((w[0]||'?')[0]+(w[1]?w[1][0]:'')).toUpperCase())}</span>`};
const isLeap=y=>new Date(y,1,29).getDate()===29;
const bdDate=(p,y)=>new Date(y,p.m-1,p.m===2&&p.d===29&&!isLeap(y)?28:p.d); /* né un 29 février : fêté le 28 les autres années */
function nextBd(p){
  const t=fromYmd(today());let d=bdDate(p,t.getFullYear());if(d<t)d=bdDate(p,t.getFullYear()+1);
  const prev=bdDate(p,d.getFullYear()-1),days=Math.round((d-t)/864e5);
  return {d,k:ymd(d),days,age:p.y?d.getFullYear()-p.y:null,f:Math.min(1,Math.max(0,(t-prev)/(d-prev)))};
}
const upcoming=()=>peopleList().map(p=>({p,...nextBd(p)})).sort((a,b)=>a.days-b.days||pName(a.p).localeCompare(pName(b.p)));
const bdaysOn=k=>{const d=fromYmd(k);return peopleList().filter(p=>{const b=bdDate(p,d.getFullYear());return b.getMonth()===d.getMonth()&&b.getDate()===d.getDate()})};
const ageOn=(p,k)=>p.y?fromYmd(k).getFullYear()-p.y:null;
const inDays=n=>n===0?'aujourd’hui':n===1?'demain':n===2?'après-demain':`dans ${n} jours`;
const bdWhen=x=>`${cap(D3[wd(x.d)].toLowerCase())}. ${x.d.getDate()} ${MONTHS[x.d.getMonth()]}`;
/* compte à rebours jusqu'à minuit du jour J (mis à jour chaque seconde par le minuteur plus bas) */
function cdParts(ts){let s=Math.max(0,Math.floor((ts-Date.now())/1000));const d=Math.floor(s/86400);s%=86400;return [d,Math.floor(s/3600),Math.floor(s%3600/60),s%60]}
const cdHtml=ts=>{const [d,h,m,s]=cdParts(ts);return [[d,d>1?'jours':'jour'],[h,'heures'],[m,'min'],[s,'sec']].map(([v,l],i)=>`<span class="cdu${i===3?' sec':''}"><b class="dot">${i?pad(v):v}</b><small>${l}</small></span>`).join('')};
const cdBlock=(ts,cls)=>`<div class="cd${cls?' '+cls:''}" data-cd="${ts}" aria-hidden="true">${cdHtml(ts)}</div>`;
/* chrono d'une partie de jeu en cours (data-up = début) */
const upTxt=ts=>{const s=Math.max(0,Math.floor((Date.now()-ts)/1000));return `${Math.floor(s/3600)}:${pad(Math.floor(s%3600/60))}:${pad(s%60)}`};
setInterval(()=>{
  let z=false;
  document.querySelectorAll('[data-cd]').forEach(el=>{const ts=+el.dataset.cd;if(ts<=Date.now())z=true;else el.innerHTML=cdHtml(ts)});
  document.querySelectorAll('[data-up]').forEach(el=>{el.textContent=upTxt(+el.dataset.up)});
  if(z)paint();
},1000);
const confetti=()=>`<div class="confetti" aria-hidden="true">${[...Array(18)].map((_,i)=>`<i style="--i:${i};--x:${(i*37)%100}%;--h:${(i*47)%360}"></i>`).join('')}</div>`;
const bdLine=x=>[RELN[x.p.rel],x.age!=null?(x.days?`aura ${x.age} ans`:`${x.age} ans aujourd’hui`):''].filter(Boolean).join(' · ');

function vBirthdays(){
  const all=upcoming(),me=all.find(x=>x.p.rel==='moi'),others=all.filter(x=>x.p.rel!=='moi'),f=RELN[U.bdF]&&U.bdF!=='moi'?U.bdF:'tous',q=fold(U.drafts.bdq||'');
  const L=others.filter(x=>(f==='tous'||x.p.rel===f)&&(!q||fold(pName(x.p)+' '+x.p.nick).includes(q)));
  const tdy=others.filter(x=>x.days===0),nx=others.find(x=>x.days>0),month=others.filter(x=>x.d.getMonth()===new Date().getMonth()&&x.d.getFullYear()===new Date().getFullYear()).length;
  let hero='';
  if(tdy.length)hero=`<article class="card bdhero party">${confetti()}<div class="bdh">${tdy.map(x=>avatar(x.p,'lg')).join('')}</div><div class="bdhi"><p class="kick">${ic('cake',18)} C’est aujourd’hui !</p><h2>Joyeux anniversaire ${esc(tdy.map(x=>pShort(x.p)).join(' et '))} !</h2><p class="muted">${tdy.map(x=>esc(bdLine(x))).filter(Boolean).join(' — ')||'Pense à lui souhaiter.'}</p>${tdy.some(x=>x.p.gifts)?`<p class="gifts">${ic('gift',16)} ${esc(tdy.map(x=>x.p.gifts).filter(Boolean).join(' · '))}</p>`:''}</div></article>`;
  if(nx)hero+=`<article class="card bdhero"><div class="bdglow" aria-hidden="true"></div><div class="bdh">${avatar(nx.p,'lg')}</div><div class="bdhi"><p class="kick">${tdy.length?'Ensuite':'Prochain anniversaire'}</p><h2>${esc(pName(nx.p))}${nx.p.nick&&nx.p.first?` <em>« ${esc(nx.p.nick)} »</em>`:''}</h2><p class="muted">${esc(bdWhen(nx))} · ${esc(inDays(nx.days))}${bdLine(nx)?' · '+esc(bdLine(nx)):''}</p>
    ${cdBlock(fromYmd(nx.k).getTime(),'big')}<div class="bdbar" title="Le chemin depuis son dernier anniversaire"><i style="width:${(nx.f*100).toFixed(1)}%"></i></div>${nx.p.gifts?`<p class="gifts">${ic('gift',16)} ${esc(nx.p.gifts)}</p>`:''}</div></article>`;
  if(!hero)hero=`<article class="card bdhero empty"><div class="bdglow" aria-hidden="true"></div><div class="bdhi"><p class="kick">${ic('cake',18)} Anniversaires</p><h2>N’oublie plus aucun anniversaire</h2><p class="muted">Ajoute ta famille, tes amis, tes collègues : tu verras le compte à rebours du prochain, ici et sur le Dashboard.</p><div class="bar"><button class="btn" data-act="bdnew">${ic('plus',18)} Ajouter un anniversaire</button></div></div></article>`;
  const mine=me?`<div class="bdme"><span class="dot num">${me.days}</span><div><b>${me.days?`jour${me.days>1?'s':''} avant ton anniversaire`:'C’est ton anniversaire, joyeux anniversaire !'}</b><small>${esc(bdWhen(me))}${me.age!=null?` · tu ${me.days?'auras':'as'} ${me.age} ans`:''}</small></div><button class="ib sm" data-act="bdedit" data-id="${esc(me.p.id)}" aria-label="Modifier mon anniversaire">${ic('edit',18)}</button></div>`
    :`<p class="muted" style="margin:0">Indique ta date pour voir le compte à rebours jusqu’à ton anniversaire.</p><div class="bar"><button class="btn ghost sm" data-act="bdme">${ic('cake',16)} Ajouter mon anniversaire</button></div>`;
  /* liste à venir, rangée par mois (en commençant par le mois en cours) */
  let cur='',rows='';
  for(const x of L){
    const mk=x.d.getFullYear()+'-'+x.d.getMonth();
    if(mk!==cur){cur=mk;rows+=`<h4 class="bdm">${cap(MONTHS[x.d.getMonth()])}${x.d.getFullYear()!==new Date().getFullYear()?' '+x.d.getFullYear():''}</h4>`}
    rows+=`<button class="bdr${x.days===0?' tdy':x.days<=7?' soon':''}" data-act="bdedit" data-id="${esc(x.p.id)}">${avatar(x.p)}<span class="bdn"><b>${esc(pName(x.p))}${x.p.nick&&x.p.first?` <em>« ${esc(x.p.nick)} »</em>`:''}</b><small>${esc(bdWhen(x))}${x.age!=null?` · ${x.days?'aura':'a'} ${x.age} ans`:''}${x.p.gifts?` · ${ic('gift',13)} idées cadeaux`:''}</small></span><span class="pill rel r-${x.p.rel}">${esc(RELN[x.p.rel])}</span><span class="bdd"><b class="dot">${x.days}</b><small>${x.days===0?'aujourd’hui':x.days===1?'jour':'jours'}</small></span></button>`;
  }
  return `<header class="vh"><div><p class="sub">${others.length?`${others.length} anniversaire${others.length>1?'s':''}${month?` · ${month} ce mois-ci`:''}`:'Famille, amis, collègues'}</p><h1>Anniversaires</h1></div><button class="btn" data-act="bdnew">${ic('plus',18)} Ajouter</button></header>
  <section class="bdtop">${hero}<article class="card"><div class="ch"><h3>${ic('cake')} Mon anniversaire</h3></div>${mine}</article></section>
  ${others.length?`<article class="card"><div class="ch"><h3>${ic('cal')} À venir</h3><div class="chr"><input type="search" id="bdq" data-draft="bdq" data-live="1" placeholder="Chercher un prénom…" value="${esc(U.drafts.bdq||'')}" aria-label="Chercher un anniversaire" autocomplete="off"></div></div>
  <div class="chips">${[['tous','Tous'],...RELS].map(([k,n])=>`<button class="chip${f===k?' on':''}" data-act="bdf" data-k="${k}" aria-pressed="${f===k}">${n}${k==='tous'?'':` <small>${others.filter(x=>x.p.rel===k).length}</small>`}</button>`).join('')}</div>
  ${rows||'<p class="muted" style="margin:0">Personne ne correspond.</p>'}</article>`:''}`;
}
/* Carte du Dashboard : d'abord mon anniversaire (compte à rebours), puis celui d'un proche choisi dans un menu
   (par défaut : le prochain à venir ; le choix est gardé dans settings.bdPick) */
function cardBday(){
  const all=upcoming(),me=all.find(x=>x.p.rel==='moi'),others=all.filter(x=>x.p.rel!=='moi');
  const pk=cfg().bdPick,chosen=others.find(x=>x.p.id===pk),fr=chosen||others[0]||null;
  const party=(me&&me.days===0)||(fr&&fr.days===0);
  const head=`<div class="ch"><h3>${ic('cake')} Anniversaires</h3><a class="pill" href="#anniversaires">${others.length?'Tous':'Ajouter'} ${ic('chevR',14)}</a></div>`;
  const mine=me?(me.days===0
    ?`<div class="bdmine party"><div class="bdml"><span class="kick">${ic('cake',15)} Mon anniversaire</span><b>Joyeux anniversaire${cfg().name?' '+esc(cfg().name):''} !</b><small>${me.age!=null?`${me.age} ans aujourd’hui`:'C’est aujourd’hui'}</small></div></div>`
    :`<div class="bdmine"><div class="bdml"><span class="kick">${ic('cake',15)} Mon anniversaire</span><small>${esc(bdWhen(me))}${me.age!=null?` · tu auras ${me.age} ans`:''}</small></div>${cdBlock(fromYmd(me.k).getTime(),'mini')}</div>`)
    :`<div class="bdmine empty"><div class="bdml"><span class="kick">${ic('cake',15)} Mon anniversaire</span><small>Indique ta date pour voir le compte à rebours.</small></div><button class="btn sm" data-act="bdme">${ic('plus',16)} Ajouter</button></div>`;
  if(!others.length)return `<article class="card bdc c-bday${party?' party':''}">${party?confetti():''}${head}${mine}<p class="muted sm bdnone">Ajoute les anniversaires de ta famille et de tes amis pour suivre le prochain ici.</p></article>`;
  const opt=(x,on)=>`<button type="button" class="ddo${on?' on':''}" role="option" aria-selected="${on}" data-act="bdpick" data-id="${esc(x.p.id)}">${avatar(x.p,'sm')}<span class="ddn"><b>${esc(pName(x.p))}</b><small>${esc(bdWhen(x))}</small></span><em>${x.days===0?'aujourd’hui':x.days===1?'demain':`${x.days} j`}</em></button>`;
  const dd=`<div class="ddw${U.bdDD?' open':''}"><button type="button" class="dd" data-act="bddd" aria-haspopup="listbox" aria-expanded="${U.bdDD}" aria-label="Choisir l’anniversaire affiché">${avatar(fr.p,'sm')}<span class="ddn"><b>${esc(pName(fr.p))}${fr.p.nick&&fr.p.first?` <i>« ${esc(fr.p.nick)} »</i>`:''}</b><small>${chosen?esc(RELN[fr.p.rel]):'Le prochain à venir'}</small></span>${ic('chevD',18)}</button>
  ${U.bdDD?`<div class="ddl" role="listbox" aria-label="Anniversaire affiché"><button type="button" class="ddo auto${chosen?'':' on'}" role="option" aria-selected="${!chosen}" data-act="bdpick" data-id=""><span class="av sm ddauto">${ic('sparkle',16)}</span><span class="ddn"><b>Le prochain à venir</b><small>Change tout seul</small></span></button>${others.map(x=>opt(x,!!chosen&&x.p.id===chosen.p.id)).join('')}</div>`:''}</div>`;
  const friend=fr.days===0
    ?`<div class="bdtd">${avatar(fr.p)}<div><b>C’est l’anniversaire de ${esc(pShort(fr.p))} !</b><small>${esc(bdLine(fr)||'Aujourd’hui')}</small></div></div>`
    :`<div class="bdfr"><small class="muted">${esc(bdWhen(fr))} · ${esc(inDays(fr.days))}${fr.age!=null?` · aura ${fr.age} ans`:''}</small>${cdBlock(fromYmd(fr.k).getTime(),'mini')}${fr.p.gifts?`<p class="gifts">${ic('gift',15)} ${esc(fr.p.gifts)}</p>`:''}</div>`;
  return `<article class="card bdc c-bday${party?' party':''}">${party?confetti():''}${head}${mine}<div class="bdsep"></div><div class="bdpk"><span class="kick">Et pour</span>${dd}</div>${friend}</article>`;
}
const bdRow=(p,k)=>{const a=ageOn(p,k);return `<a class="row bdrow" href="#anniversaires"><span class="ck bdi">${ic('cake',14)}</span><span class="tt">${p.rel==='moi'?'Ton anniversaire':'Anniversaire de '+esc(pShort(p))}</span>${a!=null?`<span class="muted sm">${a} ans</span>`:''}</a>`};
const bdChip=(p,k)=>`<a class="ade bdchip" href="#anniversaires" title="${p.rel==='moi'?'Ton anniversaire':'Anniversaire de '+esc(pName(p))}">${ic('cake',12)} ${esc(p.rel==='moi'?'Toi':pShort(p))}</a>`;
function openPerson(id,rel){
  const p=id?peopleList().find(x=>x.id===id):null;if(id&&!p)return;
  const r=p?p.rel:rel||'famille',moi=r==='moi';
  U.pr={id:p?id:null,rel:r};
  const yy=new Date().getFullYear();
  modal(`<form data-form="person"><h2>${moi?'Mon anniversaire':p?'Modifier l’anniversaire':'Ajouter un anniversaire'}</h2>
  ${moi?'':`<div class="two"><label>Prénom<input id="pr-f" maxlength="40" autocomplete="off" placeholder="Ex : Léa"></label><label>Nom<input id="pr-l" maxlength="40" autocomplete="off" placeholder="Facultatif"></label></div>
  <label>Pseudo<input id="pr-n" maxlength="30" autocomplete="off" placeholder="Facultatif (ex : Lili)"></label>
  <fieldset><legend>Lien</legend><div class="seg" id="pr-r">${RELS.map(([k,n])=>`<button type="button" data-act="prrel" data-k="${k}" aria-pressed="${r===k}">${n}</button>`).join('')}</div></fieldset>`}
  <div class="tri"><label>Jour<select id="pr-d">${[...Array(31)].map((_,i)=>`<option value="${i+1}"${p&&p.d===i+1?' selected':''}>${i+1}</option>`).join('')}</select></label><label>Mois<select id="pr-m">${MONTHS.map((m,i)=>`<option value="${i+1}"${p&&p.m===i+1?' selected':''}>${m}</option>`).join('')}</select></label><label>Année<input type="number" id="pr-y" min="1900" max="${yy}" inputmode="numeric" placeholder="Facultatif" value="${p&&p.y?p.y:''}"></label></div>
  <p class="muted sm" style="margin-top:-4px">Avec l’année, tu vois l’âge qu’${moi?'tu auras':'il ou elle aura'}.</p>
  ${moi?'':'<label>Idées cadeaux<textarea id="pr-g" rows="2" maxlength="1000" placeholder="Ex : un livre de cuisine, des places de concert…"></textarea></label>'}
  <div class="bar"><button class="btn">Enregistrer</button>${p?'<button type="button" class="btn ghost" data-act="prdel">Supprimer</button>':''}<button type="button" class="btn ghost" data-act="close">Fermer</button></div></form>`);
  if(!moi){$('#pr-f').value=p?p.first:'';$('#pr-l').value=p?p.last:'';$('#pr-n').value=p?p.nick:'';$('#pr-g').value=p?p.gifts:''}
  if(!p){const t=new Date();$('#pr-d').value=String(t.getDate());$('#pr-m').value=String(t.getMonth()+1)}
}


/* ---------- Loisirs : films, séries, animés, jeux vidéo (collection media) ----------
   {type, title, year, img ('img-…' : l'affiche, rangée avec les images de l'appareil), status, rating (0 à 5, par demi-étoiles),
    fav, review (mon avis), genres (liste : un film peut être action et science-fiction), where (plateformes, liste),
    season, ep (séries, animés), hours, play (début d'une partie en cours),
    date (vu ou terminé le), added, updated} */
const MT=[{k:'film',n:'Films',one:'film',ic:'film'},{k:'serie',n:'Séries',one:'série',ic:'tv'},{k:'anime',n:'Animés',one:'animé',ic:'sparkle'},{k:'jeu',n:'Jeux vidéo',one:'jeu vidéo',ic:'pad'}];
const MTK=Object.fromEntries(MT.map(x=>[x.k,x]));
const MST={
  film:[['avoir','À voir'],['vu','Vu']],
  serie:[['avoir','À voir'],['cours','En cours'],['vu','Terminée'],['pause','En pause'],['stop','Abandonnée']],
  anime:[['avoir','À voir'],['cours','En cours'],['vu','Terminé'],['pause','En pause'],['stop','Abandonné']],
  jeu:[['avoir','À jouer'],['cours','En cours'],['vu','Terminé'],['cent','100 %'],['stop','Abandonné']]};
const stName=(t,s)=>((MST[t]||[]).find(x=>x[0]===s)||[0,''])[1];
const mDone=x=>x.status==='vu'||x.status==='cent';
const MWHERE={film:['Cinéma','Netflix','Prime Video','Disney+','Canal+','Apple TV+','Max','Paramount+','TV','DVD / Blu-ray'],serie:['Netflix','Prime Video','Disney+','Canal+','Apple TV+','Max','Paramount+','TV'],anime:['Crunchyroll','ADN','Netflix','Prime Video','Disney+'],jeu:['PC','PlayStation 5','PlayStation 4','Xbox Series','Nintendo Switch','Nintendo Switch 2','Steam Deck','Mobile']};
const MGENRE={film:['Action','Animation','Aventure','Comédie','Documentaire','Drame','Familial','Fantastique','Historique','Horreur','Policier','Romance','Science-fiction','Thriller'],jeu:['Action','Aventure','Combat','Course','FPS','Gestion','Horreur','Monde ouvert','Party game','Plateforme','Réflexion','RPG','Simulation','Sport','Stratégie']};
MGENRE.serie=MGENRE.film;MGENRE.anime=['Shōnen','Shōjo','Seinen','Isekai','Action','Aventure','Comédie','Drame','Fantasy','Mecha','Mystère','Romance','Science-fiction','Slice of life','Sport'];
/* liste de mots sans doublon (accents et majuscules ignorés) ; un ancien texte seul devient une liste d'un élément */
const mTags=(v,max)=>{const a=(Array.isArray(v)?v:typeof v==='string'&&v?[v]:[]).map(s=>str(s,40)).filter(Boolean),seen=new Set();return a.filter(s=>{const k=fold(s);if(seen.has(k))return false;seen.add(k);return true}).slice(0,max)};
const mList=(a,n=2)=>a.length>n?a.slice(0,n).join(', ')+' +'+(a.length-n):a.join(', ');
function mediaList(){
  return list('media').map(x=>{
    const type=MTK[x.type]?x.type:'film',st=(MST[type].find(s=>s[0]===x.status)||MST[type][0])[0];
    return {...x,type,status:st,title:str(x.title,120)||'Sans titre',year:+x.year>=1870&&+x.year<=2100?Math.round(+x.year):null,rating:Math.round(clamp(x.rating,0,5)*2)/2,fav:!!x.fav,review:str(x.review,4000),genres:mTags(x.genres!=null?x.genres:x.genre,8),where:mTags(x.where,6),
      season:Math.max(0,Math.round(+x.season||0)),ep:Math.max(0,Math.round(+x.ep||0)),hours:Math.max(0,Math.round((+x.hours||0)*100)/100),play:+x.play>0?+x.play:0,img:typeof x.img==='string'&&x.img.startsWith('img-')&&imgOk(x.img)?x.img:'',date:isYmd(x.date)?x.date:''};
  });
}
const fmtHours=h=>{const m=Math.round(h*60);return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?' '+pad(m%60):''}`};
/* étoiles en lecture seule (demi-étoiles possibles) */
const starsRO=(r,s=14)=>`<span class="srs" aria-label="${fmtN(r)} sur 5">${[1,2,3,4,5].map(i=>`<i class="sx${r>=i?' on':r>=i-.5?' half':''}">${ic('star',s)}${ic('star',s)}</i>`).join('')}</span>`;
/* note à toucher : moitié gauche d'une étoile = demi-étoile */
const starsRW=r=>`<div class="hrate" id="m-r">${[1,2,3,4,5].map(i=>`<span class="sx${r>=i?' on':r>=i-.5?' half':''}">${ic('star',30)}${ic('star',30)}<button type="button" data-act="mrate" data-v="${i-.5}" aria-label="${fmtN(i-.5)} sur 5"></button><button type="button" data-act="mrate" data-v="${i}" aria-label="${i} sur 5"></button></span>`).join('')}<b id="m-rv">${r?fmtN(r)+' / 5':'Pas noté'}</b></div>`;
const mPoster=(x,cls)=>`<span class="mposter${cls?' '+cls:''}" style="--h:${nameHue(x.title)}">${x.img?`<img src="${esc(imgUrl(x.img))}" alt="" loading="lazy" decoding="async">`:`<span class="mph">${ic(MTK[x.type].ic,22)}<b>${esc(x.title)}</b></span>`}</span>`;
const mSub=x=>x.type==='jeu'?[x.hours?fmtHours(x.hours):'',mList(x.where)].filter(Boolean).join(' · '):(x.type!=='film'&&x.status!=='avoir'&&(x.season||x.ep))?`S${x.season||1} · É${x.ep||0}`:[x.year,mList(x.genres)].filter(Boolean).join(' · ');
function vMedia(){
  const t=MTK[U.mt]?U.mt:'film',all=mediaList(),L=all.filter(x=>x.type===t),y=String(new Date().getFullYear());
  const f=U.mf==='tous'||U.mf==='fav'||MST[t].some(s=>s[0]===U.mf)?U.mf:'tous',q=fold(U.drafts.mq||''),so=['recent','note','titre','annee'].includes(U.ms)?U.ms:'recent';
  /* genres de cette liste, du plus courant au plus rare : filtre « Tous les genres » */
  const GC=new Map();for(const x of L)for(const v of x.genres){const k=fold(v),e=GC.get(k);GC.set(k,e?[e[0],e[1]+1]:[v,1])}
  const gl=[...GC.values()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fr')),g=U.mg&&GC.has(fold(U.mg))?U.mg:'';
  const R=L.filter(x=>(f==='tous'||(f==='fav'?x.fav:x.status===f))&&(!q||fold(x.title).includes(q))&&(!g||x.genres.some(v=>fold(v)===fold(g)))).sort(
    so==='note'?(a,b)=>b.rating-a.rating||(b.updated||0)-(a.updated||0):so==='titre'?(a,b)=>a.title.localeCompare(b.title,'fr'):so==='annee'?(a,b)=>(b.year||0)-(a.year||0):(a,b)=>(b.updated||b.added||0)-(a.updated||a.added||0));
  const done=L.filter(mDone),rated=L.filter(x=>x.rating>0),avg=rated.length?rated.reduce((n,x)=>n+x.rating,0)/rated.length:0,doneY=done.filter(x=>String(x.date||'').startsWith(y)).length;
  const stats=t==='jeu'?[[fmtHours(L.reduce((n,x)=>n+x.hours,0)).replace(' min',' min'),'de jeu en tout'],[L.filter(x=>x.status==='cours').length,'en cours'],[done.length,`terminé${done.length>1?'s':''}`],[avg?fmtN(avg.toFixed(1)):'–','note moyenne']]
    :[[doneY,`${t==='film'?'vu':'terminé'}${t==='serie'?'e':''}${doneY>1?'s':''} en ${y}`],[L.filter(x=>x.status==='avoir').length,'à voir'],[t==='film'?L.filter(x=>x.fav).length:L.filter(x=>x.status==='cours').length,t==='film'?'coups de cœur':'en cours'],[avg?fmtN(avg.toFixed(1)):'–','note moyenne']];
  const cur=t==='film'?[]:L.filter(x=>x.status==='cours').sort((a,b)=>(b.play-a.play)||(b.updated||0)-(a.updated||0));
  const curCard=x=>`<div class="mcur">${mPoster(x,'sm')}<div class="mci"><b>${esc(x.title)}</b>${t==='jeu'?`<small>${x.hours?fmtHours(x.hours)+' de jeu':'Pas encore d’heures notées'}${x.where.length?' · '+esc(mList(x.where)):''}</small>
    <div class="bar">${x.play?`<button class="btn sm live" data-act="mplay" data-id="${esc(x.id)}">${ic('stop',16)} Stop <span data-up="${x.play}">${upTxt(x.play)}</span></button>`:`<button class="btn sm" data-act="mplay" data-id="${esc(x.id)}">${ic('play',16)} Lancer le chrono</button>`}<button class="btn ghost sm" data-act="mhour" data-id="${esc(x.id)}">${ic('plus',14)} 1 h</button></div>`
    :`<small>Saison ${x.season||1} · épisode ${x.ep||0}${x.where.length?' · '+esc(mList(x.where)):''}</small><div class="bar"><button class="btn sm" data-act="mep" data-id="${esc(x.id)}">${ic('plus',14)} 1 épisode</button><button class="btn ghost sm" data-act="mseason" data-id="${esc(x.id)}">Saison suivante</button></div>`}</div><button class="ib sm" data-act="medit" data-id="${esc(x.id)}" aria-label="Modifier « ${esc(x.title)} »">${ic('edit',18)}</button></div>`;
  return `<header class="vh"><div><p class="sub">Films, séries, animés et jeux vidéo · <a href="#livres">mes livres</a></p><h1>Loisirs</h1></div><button class="btn" data-act="mnew">${ic('plus',18)} Ajouter</button></header>
  <div class="seg mtabs" role="tablist">${MT.map(m=>`<button role="tab" aria-selected="${t===m.k}" data-act="mtype" data-k="${m.k}">${ic(m.ic,18)} ${m.n} <small>${all.filter(x=>x.type===m.k).length}</small></button>`).join('')}</div>
  <section class="mstats">${stats.map(([v,l])=>`<div class="card"><b class="dot">${v}</b><small>${l}</small></div>`).join('')}</section>
  ${cur.length?`<article class="card"><div class="ch"><h3>${ic(t==='jeu'?'pad':'play')} En cours</h3></div><div class="mcurs">${cur.map(curCard).join('')}</div></article>`:''}
  <article class="card"><div class="mbar"><div class="chips">${[['tous','Tous'],...MST[t],['fav','Coups de cœur']].map(([k,n])=>`<button class="chip${f===k?' on':''}" data-act="mfilt" data-k="${k}" aria-pressed="${f===k}">${k==='fav'?ic('heart',14)+' ':''}${n}</button>`).join('')}</div>
  <div class="mtools"><input type="search" id="mq" data-draft="mq" data-live="1" placeholder="Chercher un titre…" aria-label="Chercher un titre" value="${esc(U.drafts.mq||'')}" autocomplete="off">${gl.length?`<select data-chg="mgenre" aria-label="Filtrer par genre"><option value="">Tous les genres</option>${gl.map(([n,c])=>`<option value="${esc(n)}"${g&&fold(n)===fold(g)?' selected':''}>${esc(n)} (${c})</option>`).join('')}</select>`:''}<select data-chg="msort" aria-label="Trier">${[['recent','Récents'],['note','Mieux notés'],['titre','Titre (A → Z)'],['annee','Année']].map(([k,n])=>`<option value="${k}"${so===k?' selected':''}>${n}</option>`).join('')}</select></div></div>
  ${R.length?`<div class="mgrid">${R.map(x=>`<button class="mcard" data-act="medit" data-id="${esc(x.id)}">${mPoster(x)}${x.fav?`<i class="mfav">${ic('heart',16)}</i>`:''}<span class="mst s-${x.status}">${esc(stName(x.type,x.status))}</span><b class="mt">${esc(x.title)}</b><small>${x.rating?starsRO(x.rating,12):''}${mSub(x)?`<span class="msub">${esc(mSub(x))}</span>`:x.rating?'':' '}</small></button>`).join('')}</div>`
    :`<p class="muted mempty">${L.length?'Rien ne correspond à ce filtre.':`Ta liste de ${MTK[t].n.toLowerCase()} est vide. Touche « Ajouter » : cherche le titre, l’affiche arrive toute seule.`}</p>`}</article>`;
}
/* fenêtre : ajouter ou modifier un titre ; U.md garde l'état pendant qu'elle est ouverte */
function openMedia(id){
  const x=id?mediaList().find(v=>v.id===id):null;if(id&&!x)return;
  const t=x?x.type:MTK[U.mt]?U.mt:'film';
  U.md={id:x?id:null,type:t,status:x?x.status:'avoir',rating:x?x.rating:0,fav:x?x.fav:false,img:x?x.img:'',genres:x?[...x.genres]:[],where:x?[...x.where]:[],tmp:[],res:null,busy:false};
  modal(`<form data-form="media" class="mform"><h2 id="m-h">${x?'Modifier':'Ajouter'}</h2><div id="m-body">${mFormBody(x)}</div>
  <div class="bar"><button class="btn">Enregistrer</button>${x?'<button type="button" class="btn ghost" data-act="mdel">Supprimer</button>':''}<button type="button" class="btn ghost" data-act="close">Fermer</button></div></form>`,'wide');
  for(const [k,v] of [['m-t',x?x.title:''],['m-y',x&&x.year?x.year:''],['m-n',x?x.review:'']]){const e=document.getElementById(k);if(e)e.value=v}
  mHead();
}
function mHead(){const h=$('#m-h');if(h&&U.md)h.textContent=`${U.md.id?'Modifier':'Ajouter'} ${MTK[U.md.type].one==='film'?'un film':MTK[U.md.type].one==='série'?'une série':MTK[U.md.type].one==='animé'?'un animé':'un jeu vidéo'}`}
function mFormBody(x){
  const m=U.md,t=m.type,ser=t==='serie'||t==='anime';
  const pv=m.img&&imgOk(m.img)?`<img src="${esc(imgUrl(m.img))}" alt="">`:`<span class="mph">${ic(MTK[t].ic,26)}<b>Pas d’affiche</b></span>`;
  return `${m.id?'':`<div class="seg" id="m-type">${MT.map(v=>`<button type="button" data-act="mtyp" data-k="${v.k}" aria-pressed="${t===v.k}">${ic(v.ic,16)} ${v.n}</button>`).join('')}</div>`}
  <div class="mtop"><div class="mposter big" style="--h:${nameHue(x?x.title:'')}" id="m-pv">${pv}</div><div class="mtf">
    <label>Titre<input id="m-t" required maxlength="120" autocomplete="off" placeholder="${t==='jeu'?'Ex : Zelda Breath of the Wild':t==='film'?'Ex : Dune':t==='serie'?'Ex : Stranger Things':'Ex : One Piece'}"></label>
    <div class="bar"><button type="button" class="btn ghost sm" data-act="mfind">${ic('search',16)} Chercher l’affiche</button><label class="btn ghost sm filebtn">${ic('image',16)} Depuis l’appareil<input type="file" accept="image/*" id="m-file" data-chg="mfile"></label>${m.img?`<button type="button" class="btn ghost sm" data-act="mpnone">Retirer l’affiche</button>`:''}</div>
    <button type="button" class="chip${m.fav?' on':''}" data-act="mfav" aria-pressed="${m.fav}">${ic('heart',16)} Coup de cœur</button>
  </div></div>
  <div id="m-res">${mResHtml()}</div>
  <fieldset><legend>Où j’en suis</legend><div class="seg" id="m-st">${MST[t].map(([k,n])=>`<button type="button" data-act="mstat" data-k="${k}" aria-pressed="${m.status===k}">${n}</button>`).join('')}</div></fieldset>
  <fieldset><legend>Ma note</legend>${starsRW(m.rating)}</fieldset>
  ${ser?`<div class="two"><label>Saison<input type="number" id="m-s" min="0" max="99" inputmode="numeric" value="${x&&x.season?x.season:''}"></label><label>Épisode<input type="number" id="m-e" min="0" max="5000" inputmode="numeric" value="${x&&x.ep?x.ep:''}"></label></div>`:''}
  ${t==='jeu'?`<label>Heures de jeu<input type="number" id="m-hr" min="0" max="100000" step="0.5" inputmode="decimal" value="${x&&x.hours?x.hours:''}"></label>`:''}
  ${mPick('genres')}${mPick('where')}
  <div class="two"><label>Année<input type="number" id="m-y" min="1870" max="2100" inputmode="numeric"></label><label>${t==='film'?'Vu le':'Terminé le'}<input type="date" id="m-d" value="${x&&x.date?x.date:''}"></label></div>
  <label>Mon avis<textarea id="m-n" rows="3" maxlength="4000" placeholder="Ce que j’ai aimé, ou pas…"></textarea></label>`;
}
/* genres et plateformes : plusieurs choix, une liste toute prête par type, et « Autre… » pour ajouter le sien */
const MPK={genres:{n:()=>'Genres',max:8,L:t=>MGENRE[t]},where:{n:t=>t==='jeu'?'Plateformes':'Où je regarde',max:6,L:t=>MWHERE[t]}};
/* Ce qu'on ajoute avec « Autre… » rejoint une liste générale (settings.mTags), proposée ensuite pour tous les titres du même
   groupe : films, séries et animés ensemble, jeux vidéo à part (« Steam Deck » n'a rien à faire pour un film). */
const mGrp=t=>t==='jeu'?'jeu':'ecran';
const mPresetsG=(k,g)=>(g==='jeu'?['jeu']:['film','serie','anime']).flatMap(t=>MPK[k].L(t));
const mIsPreset=(k,g,v)=>mPresetsG(k,g).some(p=>fold(p)===fold(v));
function mCustom(k,t){
  const g=mGrp(t),T=(S.meta.settings||{}).mTags,saved=T&&T[k]&&Array.isArray(T[k][g])?T[k][g]:[];
  const used=mediaList().filter(x=>mGrp(x.type)===g).flatMap(x=>x[k]); /* ceux déjà donnés à des titres (avant cette liste) */
  return mTags([...saved,...used],60).filter(s=>!mIsPreset(k,g,s)).sort((a,b)=>a.localeCompare(b,'fr'));
}
function mCustomAdd(k,t,v){
  const g=mGrp(t);if(mIsPreset(k,g,v))return;
  const st=S.meta.settings||{},T=clone(st.mTags&&typeof st.mTags==='object'?st.mTags:{});
  const L=Array.isArray(T[k]&&T[k][g])?T[k][g]:[];if(L.some(s=>fold(s)===fold(v)))return;
  T[k]={...(T[k]||{}),[g]:mTags([...L,v],60)};put('meta','settings',{...st,mTags:T},true);
}
/* × d'un mot ajouté : il quitte la liste générale et les titres qui l'avaient (« Annuler » remet tout) */
function mTagDel(k,v){
  const m=U.md;if(!m||!MPK[k])return;
  const g=mGrp(m.type),fv=fold(v),st=S.meta.settings||{},prevT=clone(st.mTags||{}),T=clone(st.mTags||{});
  if(T[k]&&Array.isArray(T[k][g]))T[k]={...T[k],[g]:T[k][g].filter(s=>fold(s)!==fv)};
  const cur=x=>mTags(k==='genres'?(x.genres!=null?x.genres:x.genre):x.where,k==='genres'?8:6);
  const hit=Object.entries(S.media).filter(([,x])=>x&&mGrp(x.type)===g&&cur(x).some(s=>fold(s)===fv)),prev=hit.map(([id,x])=>[id,clone(x)]);
  for(const [id,x] of hit){const nx={...x,[k]:cur(x).filter(s=>fold(s)!==fv)};if(k==='genres')delete nx.genre;put('media',id,nx,true)}
  put('meta','settings',{...(S.meta.settings||{}),mTags:T},true);
  const was=m[k].some(s=>fold(s)===fv);m[k]=m[k].filter(s=>fold(s)!==fv);
  mPickRedraw(k);paint();
  toast(`« ${v} » retiré de la liste${prev.length?` et de ${prev.length} titre${prev.length>1?'s':''}`:''}.`,()=>{
    for(const [id,x] of prev)put('media',id,x,true);
    put('meta','settings',{...(S.meta.settings||{}),mTags:prevT},true);
    if(U.md===m&&was&&!m[k].some(s=>fold(s)===fv))m[k].push(v);
    mPickRedraw(k);paint();
  });
}
function mPick(k){
  const m=U.md,t=m.type,d=MPK[k],sel=m[k],pre=d.L(t),nm=d.n(t),has=v=>sel.some(s=>fold(s)===fold(v)),inL=(L,v)=>L.some(p=>fold(p)===fold(v));
  const cus=mCustom(k,t).filter(c=>!inL(pre,c)),all=[...pre,...cus,...sel.filter(s=>!inL(pre,s)&&!inL(cus,s))];
  const chip=v=>{const on=has(v),b=`<button type="button" class="chip${on?' on':''}" data-act="mtag" data-f="${k}" data-v="${esc(v)}" aria-pressed="${on}">${on?ic('check',14):''}${esc(v)}</button>`;
    return inL(cus,v)?`<span class="mcus">${b}<button type="button" class="mx" data-act="mtagdel" data-f="${k}" data-v="${esc(v)}" aria-label="Retirer « ${esc(v)} » de la liste" title="Retirer de la liste">${ic('x',12)}</button></span>`:b};
  return `<fieldset class="mpick" id="m-pk-${k}"><legend>${nm} <small>${sel.length?`${sel.length} choisi${sel.length>1?'s':''}`:'plusieurs choix possibles'}</small></legend><div class="chips">${all.map(chip).join('')}<span class="madd"><input id="m-${k}-n" maxlength="40" placeholder="Autre…" aria-label="Ajouter : ${esc(nm.toLowerCase())}" autocomplete="off" data-madd="${k}" enterkeyhint="done"><button type="button" class="ib sm" data-act="mtagadd" data-f="${k}" aria-label="Ajouter">${ic('plus',16)}</button></span></div></fieldset>`;
}
function mPickRedraw(k,focusV){
  const f=document.getElementById('m-pk-'+k);if(!f||!U.md)return;
  const w=document.createElement('div');w.innerHTML=mPick(k);f.replaceWith(w.firstElementChild);
  if(focusV!=null){const b=[...document.querySelectorAll(`#m-pk-${k} [data-act=mtag]`)].find(b=>b.dataset.v===focusV);if(b)b.focus()}
}
/* ajoute un mot à la liste (orthographe de la liste toute prête si elle le connaît) ; false si c'est plein */
function mTagPush(k,v){
  const m=U.md,d=MPK[k];v=str(v,40);if(!m||!d||!v)return true;
  if(m[k].some(s=>fold(s)===fold(v)))return true;
  if(m[k].length>=d.max){toast(`${d.max} au maximum.`);return false}
  const pre=d.L(m.type).find(s=>fold(s)===fold(v))||mCustom(k,m.type).find(s=>fold(s)===fold(v)),val=pre||v.charAt(0).toUpperCase()+v.slice(1);
  m[k].push(val);if(!pre)mCustomAdd(k,m.type,val);return true;
}
function mTagToggle(k,v){const m=U.md;if(!m||!MPK[k])return;const i=m[k].findIndex(s=>fold(s)===fold(v));if(i>=0)m[k].splice(i,1);else mTagPush(k,v);mPickRedraw(k,v)}
function mTagAdd(k){
  const inp=document.getElementById(`m-${k}-n`);if(!U.md||!inp||!MPK[k])return;
  if(!str(inp.value,40)){inp.focus();return}
  if(!mTagPush(k,inp.value))return;
  mPickRedraw(k);const n=document.getElementById(`m-${k}-n`);if(n)n.focus();
}
/* Entrée dans « Autre… » ajoute le mot au lieu d'enregistrer la fenêtre */
document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Enter'&&t&&t.matches&&t.matches('[data-madd]')){e.preventDefault();mTagAdd(t.dataset.madd)}},true);
function mResHtml(){
  const m=U.md;if(!m)return '';
  if(m.busy)return '<p class="muted sm mres-st">Je cherche l’affiche…</p>';
  if(!m.res)return '';
  if(m.res.err)return `<p class="muted sm mres-st">${esc(m.res.err)}</p>`;
  if(!m.res.list.length)return '<p class="muted sm mres-st">Aucune affiche trouvée : essaie le titre en anglais, ou ajoute une image depuis l’appareil.</p>';
  return `<p class="muted sm mres-st">Touche la bonne affiche :</p><div class="mres">${m.res.list.map((r,i)=>`<button type="button" data-act="mpick" data-i="${i}" title="${esc(r.title+(r.desc?' — '+r.desc:''))}"><img src="${esc(r.thumb)}" alt="" loading="lazy"><small>${esc(r.title)}</small></button>`).join('')}</div>`;
}
/* garde ce qui est tapé dans la fenêtre quand on la redessine (changement de type, d'affiche…) */
function mKeep(){const o={};for(const k of ['m-t','m-y','m-genres-n','m-where-n','m-n','m-s','m-e','m-hr','m-d']){const e=document.getElementById(k);if(e)o[k]=e.value}return o}
function mRedraw(){
  const b=$('#m-body');if(!b||!U.md)return;const v=mKeep(),x=U.md.id?mediaList().find(y=>y.id===U.md.id):null;
  b.innerHTML=mFormBody(x);for(const [k,val] of Object.entries(v)){const e=document.getElementById(k);if(e)e.value=val}mHead();
}
async function posterFind(q,t){
  if(isSrv()){
    const r=await fetch('api/img/poster?'+new URLSearchParams({q,t}),{cache:'no-store',headers:{'x-app-password':lsGet(LS_PASS)||''}});
    if(r.status===401)throw Object.assign(new Error('pass'),{code:'pass'});
    if(r.status===429)throw Object.assign(new Error('rate'),{code:'rate'});
    if(!r.ok)throw new Error('serveur');
    const j=await r.json();
    return arr(j&&j.results).filter(x=>x&&PROXY_IMG.test(String(x.thumb))&&PROXY_IMG.test(String(x.full))).map(x=>({title:str(x.title,100),desc:str(x.desc,140),year:+x.year||null,thumb:x.thumb,full:x.full}));
  }
  /* sans le serveur : Wikipédia directement depuis le navigateur */
  const hint={film:['film','film'],serie:['série télévisée','TV series'],anime:['anime','anime'],jeu:['jeu vidéo','video game']}[t]||['',''];
  const one=async(lang,h)=>{
    const r=await fetch(`https://${lang}.wikipedia.org/w/api.php?`+new URLSearchParams({origin:'*',action:'query',format:'json',formatversion:'2',generator:'search',gsrsearch:(q+' '+h).trim(),gsrnamespace:'0',gsrlimit:'10',prop:'pageimages|description',piprop:'thumbnail',pithumbsize:'600',pilicense:'any'}),{credentials:'omit'});
    const j=await r.json();return arr(j&&j.query&&j.query.pages).sort((a,b)=>(a.index||0)-(b.index||0)).filter(p=>p.thumbnail&&WEB_IMG.test(String(p.thumbnail.source)));
  };
  const [a,b]=await Promise.allSettled([one('fr',hint[0]),one('en',hint[1])]);
  const L=[a,b].map(s=>s.status==='fulfilled'?s.value:[]),out=[],seen=new Set();
  for(let i=0;i<10;i++)for(const p of [L[0][i],L[1][i]]){if(!p)continue;const u=p.thumbnail.source,f=u.split('?')[0].split('/').pop().replace(/^\d+px-/,'');if(seen.has(f))continue;seen.add(f);const y=(String(p.description||'').match(/\b(18[89]\d|19\d\d|20\d\d)\b/)||[])[1];out.push({title:str(p.title,100),desc:str(p.description,140),year:y?+y:null,thumb:u,full:u})}
  if(!out.length&&a.status==='rejected'&&b.status==='rejected')throw new Error('net');
  return out.slice(0,12);
}
/* une affiche choisie (ou une image de l'appareil) devient une image de l'appareil marquée « affiche » (hors de « Mes images ») */
async function mSetPoster(blob,name){
  const m=U.md;if(!m)return;
  if(mode!=='local'){toast(ADD_ONLY);return}
  try{
    const id=await addImage(blob,{kind:'affiche',name,max:600,photo:true});
    if(!id||!U.md||U.md!==m){if(id)put('meta',id,undefined,true);return}
    m.tmp.push(id);m.img=id;m.res=null;mRedraw();
  }catch(e){toast(e&&e.code==='full'?FULL_MSG:'Impossible de récupérer cette image. Essaie-en une autre.')}
}
/* fenêtre fermée sans enregistrer : on retire les affiches téléchargées pour rien */
function mDiscard(keep){
  const m=U.md;U.md=null;if(!m)return;
  for(const id of m.tmp)if(id!==keep&&S.meta[id])put('meta',id,undefined,true);
}
function mediaSave(){
  const m=U.md;if(!m)return;
  const v=id=>{const e=document.getElementById(id);return e?e.value:''};
  const title=str(v('m-t'),120);if(!title){toast('Donne un titre.');return}
  for(const k of ['genres','where'])mTagPush(k,v(`m-${k}-n`)); /* un mot tapé dans « Autre… » sans toucher + compte aussi */
  const old=m.id?S.media[m.id]:null,id=m.id||uid(),now=Date.now();
  const x={...(old||{}),type:m.type,title,status:m.status,rating:m.rating,fav:m.fav,img:m.img||'',year:num(v('m-y'))||null,genres:mTags(m.genres,8),where:mTags(m.where,6),review:str(v('m-n'),4000),date:isYmd(v('m-d'))?v('m-d'):'',updated:now,added:old&&old.added||now};
  delete x.genre; /* ancien champ : un seul genre */
  if(m.type==='serie'||m.type==='anime'){x.season=Math.max(0,Math.round(+v('m-s')||0));x.ep=Math.max(0,Math.round(+v('m-e')||0))}else{delete x.season;delete x.ep}
  if(m.type==='jeu')x.hours=Math.max(0,Math.round((+String(v('m-hr')).replace(',','.')||0)*100)/100);else{delete x.hours;delete x.play}
  if(mDone(x)&&!x.date&&!(old&&mDone(old)))x.date=today(); /* fini aujourd'hui, si rien n'est dit */
  const prev=old?clone(old):undefined,oldImg=old&&old.img&&old.img!==x.img?old.img:'',oldMeta=oldImg?clone(S.meta[oldImg]):null;
  put('media',id,x,true);
  if(oldImg&&S.meta[oldImg])put('meta',oldImg,undefined,true); /* ancienne affiche remplacée */
  mDiscard(x.img);close();paint();
  toast(old?'Enregistré.':`« ${title} » ajouté${m.type==='serie'?'e':''} à tes ${MTK[m.type].n.toLowerCase()}.`,()=>{put('media',id,prev,true);if(oldImg&&oldMeta)put('meta',oldImg,oldMeta,true);if(!old&&x.img)put('meta',x.img,undefined,true);paint()});
}
function mediaStep(id,f,msg){const x=S.media[id];if(!x)return;const prev=clone(x);put('media',id,{...x,...f(x),updated:Date.now()});if(msg)toast(msg,()=>put('media',id,prev))}


/* ---------- Assistant vocal ----------
   On parle (ou on écrit) : « ajoute 2 gorgées d'eau et ajoute que j'ai gym à 19h demain ».
   L'IA du serveur (Gemini, Groq, Mistral, Ollama ou Claude) transforme la phrase en actions ; sans IA, l'app comprend
   elle-même les demandes les plus courantes. Toutes les actions sont vérifiées ici, puis annulables d'un seul geste. */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition||null;
const srOk=()=>!!SR&&window.isSecureContext;
const V={open:false,st:'idle',text:'',lines:[],reply:'',undo:null,undone:false,by:'',warn:'',err:''};
let REC=null;
const VEX=['Ajoute 2 gorgées d’eau','J’ai gym à 19 h demain','J’ai fait 8 000 pas','Je me sens en pleine forme','Je me suis couché à 23 h et levé à 7 h','Ajoute le film Dune à voir','J’ai joué 2 heures à Zelda','L’anniversaire de Léa est le 12 mars','Rappelle-moi d’acheter du pain'];
function aiName(){
  if(!AI)return 'l’IA';if(!AI.server)return 'Claude';
  const L=SRV&&arr(SRV.engines),k=cfg().aiEng,e=L.find(x=>x.k===k)||L.find(x=>x.k===SRV.engine)||L[0];
  return e?e.s:'l’IA';
}
const vEngTxt=()=>V.by==='ai'?`Compris par ${aiName()}`:V.by==='local'?'Compris par l’app, sans IA':'';
function vfabSync(){
  let b=document.getElementById('vfab');
  const on=cfg().voiceFab&&mode!=='loading';
  if(!b&&on){
    b=document.createElement('button');b.id='vfab';b.className='vfab';b.type='button';b.dataset.act='voice';b.setAttribute('aria-label','Assistant vocal : dis ce que tu veux faire');b.title='Assistant vocal';
    b.innerHTML=`<span class="vfx" aria-hidden="true"></span><span class="vfi"><span class="vfo">${ic('mic',22)}</span><span class="vfw" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="vft">Parle-moi</span></span>`;
    document.body.append(b);
  }
  if(b){const r=V.open&&V.st==='listen';b.hidden=!on;b.classList.toggle('rec',r);const t=b.querySelector('.vft');if(t)t.textContent=r?'J’écoute…':'Parle-moi'}
}
function vRender(){
  let el=document.getElementById('vsheet');
  if(!V.open){if(el)el.remove();vfabSync();return}
  if(!el){el=document.createElement('div');el.id='vsheet';el.className='vsheet';el.addEventListener('click',e=>{if(e.target===el)vClose()});document.body.append(el)}
  const st=V.st,keep=document.activeElement&&document.activeElement.id==='vin';
  const head={listen:'Je t’écoute…',think:'Je m’en occupe…',done:V.undone?'C’est annulé.':'C’est fait !',none:'Je n’ai pas compris',error:'Le micro ne marche pas ici',type:'Dis-moi ce que tu veux faire',idle:'Dis-moi ce que tu veux faire'}[st]||'';
  const body=st==='done'||st==='none'?`${V.reply&&!V.undone?`<p class="vrep">${esc(V.reply)}</p>`:''}${V.lines.length?`<ul class="vres${V.undone?' off':''}">${V.lines.map(l=>`<li class="${l.ok?'':'ko'}">${ic(l.ic||'check',18)}<span>${esc(l.t)}</span></li>`).join('')}</ul>`:`<p class="muted">Essaie par exemple : « ajoute 2 gorgées d’eau », « j’ai dentiste mardi à 16 h », « note : idée de cadeau pour Léa ».</p>`}`
    :st==='error'?`<p class="muted">${esc(V.err)}</p>`:'';
  const ex=st==='listen'||st==='think'?'':`<div class="vex">${(st==='none'||st==='idle'||st==='type'||st==='error'?VEX:[]).slice(0,6).map(t=>`<button type="button" class="chip" data-act="vex" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
  el.innerHTML=`<div class="vpanel" role="dialog" aria-modal="true" aria-label="Assistant vocal">
  <button class="ib sm vx" data-act="vclose" aria-label="Fermer">${ic('x',20)}</button>
  <button type="button" class="vorb s-${st}" data-act="${st==='listen'?'vstop':st==='think'?'noop':'vagain'}" aria-label="${st==='listen'?'J’ai fini de parler':st==='think'?'Je réfléchis':'Parler'}"${srOk()||DICT?'':' disabled'}><i></i><i></i><i></i><span>${ic(st==='done'&&!V.undone?'check':'mic',30)}</span></button>
  <h2 class="vh2">${head}</h2>
  ${V.text?`<p class="vtxt" id="vtxt">« ${esc(V.text)} »</p>`:st==='listen'?'<p class="vtxt muted" id="vtxt">Parle normalement, je note tout.</p>':''}
  ${V.warn?`<p class="hint">${esc(V.warn)}</p>`:''}
  ${body}
  ${st==='listen'||st==='think'?'':`<form data-form="vtext" class="add vform"><input id="vin" data-draft="vin" placeholder="Ou écris : ajoute 2 gorgées d’eau…" autocomplete="off" aria-label="Écris ta demande" value="${esc(U.drafts.vin||'')}" maxlength="600"><button class="ib" aria-label="Envoyer">${ic('chevR')}</button></form>`}
  ${ex}
  <div class="vfoot">${st==='done'&&V.undo&&!V.undone?`<button class="btn ghost sm" data-act="vundo">${ic('undo',16)} Annuler</button>`:''}<span class="muted sm">${esc(st==='done'||st==='none'?vEngTxt():AI&&cfg().vEng!=='local'?`Compris par ${aiName()}`:'Compris par l’app, sans IA')}</span></div></div>`;
  if(keep||st==='type'||st==='error'){const i=document.getElementById('vin');if(i&&(keep||!coarse))i.focus({preventScroll:true})}
  vfabSync();
}
function vOpen(){V.open=true;V.st='idle';V.text='';V.lines=[];V.reply='';V.undo=null;V.undone=false;V.warn='';V.err='';vRender();vListen()}
function vClose(){V.open=false;try{if(REC)REC.abort()}catch{}REC=null;if(DICT&&rec&&dictT==='vin')DICT.stop().catch(()=>{});vRender()}
function vListen(){
  if(!canWrite()){V.st='error';V.err='Encore un instant, ton planner se charge…';vRender();return}
  V.text='';V.lines=[];V.reply='';V.undo=null;V.undone=false;V.warn='';
  if(DICT){ /* dans claude.ai : la dictée de Claude */
    dictT='vin';dictBase='';U.drafts.vin='';V.st='listen';vRender();
    DICT.start().catch(()=>{V.st='type';vRender()});return;
  }
  if(!srOk()){
    V.st='error';
    V.err=!SR?'Ce navigateur ne sait pas écouter. Écris ta demande ci-dessous, ou touche le micro du clavier pour la dicter.':'Le micro de l’assistant a besoin d’une adresse sécurisée (https:// ou localhost). Écris ta demande ci-dessous, ou dicte-la avec le micro du clavier.';
    vRender();return;
  }
  const r=new SR();r.lang='fr-FR';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
  let fin='',bad='';
  r.onresult=e=>{let it='';for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];if(x.isFinal)fin+=x[0].transcript+' ';else it+=x[0].transcript}V.text=(fin+it).replace(/\s+/g,' ').trim();const t=document.getElementById('vtxt');if(t){t.classList.remove('muted');t.textContent=`« ${V.text} »`}};
  r.onerror=e=>{bad=e.error||'x'};
  r.onend=()=>{
    if(REC!==r)return;REC=null;
    if(V.st!=='listen'||!V.open)return;
    const t=fin.trim()||V.text.trim();
    if(t&&bad!=='not-allowed'){voiceGo(t);return}
    V.st='error';V.err=bad==='not-allowed'||bad==='service-not-allowed'?'Le micro est bloqué : autorise-le pour MyPlanner dans les réglages du navigateur, ou écris ta demande.':bad==='network'?'La reconnaissance vocale a besoin d’internet. Écris ta demande ci-dessous.':bad==='audio-capture'?'Aucun micro trouvé. Écris ta demande ci-dessous.':'Je n’ai rien entendu. Touche le micro pour réessayer, ou écris ta demande.';
    vRender();
  };
  try{r.start();REC=r;V.st='listen';vRender()}catch{V.st='error';V.err='Le micro ne répond pas. Écris ta demande ci-dessous.';vRender()}
}
function vStop(){if(REC){try{REC.stop()}catch{}}else if(DICT&&rec){DICT.stop().then(()=>{const t=(U.drafts.vin||'').trim();if(t){U.drafts.vin='';voiceGo(t)}else{V.st='type';vRender()}}).catch(()=>{})}}

/* consigne donnée à l'IA : tout ce qu'il faut savoir du planner, et la forme exacte de la réponse */
/* ce que l'IA doit savoir pour agir dans le planner : assistant vocal et coachs */
function actCtx(){
  const d=new Date(),s=cfg(),u=waterU();
  const dates=[...Array(8)].map((_,i)=>{const x=addDays(d,i);return `${DAYS[wd(x)]} ${ymd(x)}`}).join(', ');
  const gl=goalsList().filter(g=>g.daily),med=mediaList().filter(x=>x.status==='cours'||x.status==='avoir').slice(0,40);
  return `Maintenant : ${DAYS[wd(d)]} ${today()}, ${pad(d.getHours())}:${pad(d.getMinutes())}. Les 8 prochains jours : ${dates}.
Eau : la personne compte en ${u.many} (1 gorgée = ${s.sip} ml, 1 verre = ${s.glass} ml).
Habitudes du jour (id : titre) : ${gl.map(g=>`${g.id} : ${g.title}`).join(' ; ')||'aucune'}.
Médicaments : ${s.supps.join(', ')||'aucun'}.
Catégories d’événements (clé : nom) : ${catsList().map(c=>`${c.k} : ${c.n}`).join(', ')}.
Films, séries, animés et jeux suivis : ${med.map(x=>`${x.title} (${x.type})`).join(', ')||'aucun'}.`;
}
const ACT_TYPES=`Chaque action a TOUS ces champs ; un champ qui ne sert pas vaut "" (texte), 0 (nombre) ou false :
{"type":"","mode":"","n":0,"unit":"","title":"","date":"","time":"","allDay":false,"dur":0,"cat":"","bed":"","wake":"","v":0,"id":"","name":"","last":"","nick":"","rel":"","kind":"","status":"","rating":0,"hours":0,"season":0,"ep":0,"page":""}
Types :
- "water" : eau bue aujourd’hui. n = quantité, unit = "gorgee", "verre", "ml", "bouteille" (50 cl) ou "litre". mode = "add" (en plus, par défaut), "set" (le total du jour, si la personne dit « en tout ») ou "remove".
- "steps" : nombre de pas aujourd’hui. n ; mode "set" (« j’ai fait 8000 pas ») ou "add" (« ajoute 2000 pas »).
- "pages" : pages lues aujourd’hui. n ; mode "add" ou "set".
- "sleep" : la nuit dernière, bed et wake en "HH:MM".
- "sky" : comment la personne se sent ce matin, v de 1 à 5 (1 orage, 2 pluie, 3 nuages, 4 éclaircies, 5 grand soleil).
- "event" : rendez-vous avec une heure : title, date "AAAA-MM-JJ", time "HH:MM", dur en minutes (60 si rien n’est dit ; « de 19 h à 20 h » → 60), cat (une clé ci-dessus ou ""). Pour « toute la journée » : allDay true et time "".
- "task" : chose à faire sans heure : title, date "AAAA-MM-JJ" si elle est dite, sinon "".
- "note" : idée ou info à garder : title = le texte de la note.
- "supp" : médicament pris aujourd’hui : id = son nom exact dans la liste ; mode "remove" s’il n’est finalement pas pris.
- "habit" : habitude faite aujourd’hui : id = son id ; mode "remove" pour la décocher.
- "birthday" : anniversaire : name (prénom), last (nom), nick (pseudo), rel ("famille", "ami", "collegue", "autre", ou "moi" pour son propre anniversaire), date "AAAA-MM-JJ" (année de naissance si elle est dite, sinon "0000-MM-JJ").
- "media" : film, série, animé ou jeu vidéo : kind ("film", "serie", "anime", "jeu"), title (le titre exact, bien orthographié), status ("avoir" à voir ou à jouer, "cours" en cours, "vu" vu ou terminé, "pause", "stop" abandonné, "cent" jeu fini à 100 %, ou ""), rating de 0 à 5 (demi-points possibles), hours = heures de jeu avec mode "add" ou "set", season et ep pour une série ou un animé.
- "nav" : ouvrir une page : page parmi aujourdhui (Dashboard), semaine, notes, coachs, objectifs, moi (réglages), anniversaires, loisirs, livres, recap, images.
Règles :
- Une demande peut contenir plusieurs actions : garde-les toutes, dans l’ordre.
- « demain », « mardi », « dans 3 jours » : calcule la date exacte. Sans date pour un rendez-vous : aujourd’hui si l’heure n’est pas passée, sinon demain.
- Titres courts, avec une majuscule, sans la date ni l’heure (« j’ai gym à 19h demain » → event "Gym").`;
function voicePrompt(text){
  return `Tu es l’assistant vocal d’un planner. Transforme la demande en actions.
${actCtx()}

Demande (dictée à voix haute, il peut y avoir des fautes) :
"""
${text}
"""

Réponds uniquement avec un objet JSON : {"actions":[…],"reply":"…"}.
${ACT_TYPES}
- "reply" : une phrase courte et chaleureuse en français qui dit ce qui a été fait.
- Si rien n’est compréhensible : "actions" vaut [] et "reply" explique gentiment pourquoi.`;
}

/* ----- Compréhension sans IA : les demandes courantes, en français ----- */
const VNUM={zero:0,un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,trente:30,quarante:40,cinquante:50,soixante:60,cent:100};
function vNorm(t){
  let s=' '+String(t).replace(/[’`]/g,"'").replace(/\u00a0|\u202f/g,' ')+' ';
  /* fautes de frappe courantes : « aujourd'ui », « événément », « jusqu'a », « gym a 19h » */
  s=s.replace(/(?<!\p{L})aujou?rd'?\s?h?ui(?!\p{L})/giu,"aujourd'hui").replace(/(?<!\p{L})(?:ajd|auj)(?!\p{L})/giu,"aujourd'hui")
    .replace(/(?<!\p{L})[eéè]v[eéè]n[eéè]?m[eéè]?nt(s?)(?!\p{L})/giu,'événement$1').replace(/(?<!\p{L})rdv(?!\p{L})/giu,'rendez-vous')
    .replace(/(?<!\p{L})jusqu'?\s?a(?!\p{L})/giu,"jusqu'à").replace(/(?<!\p{L})a(?=\s+\d{1,2}\s*(?:h|:|heures?)(?![\p{L}\d]))/giu,'à');
  s=s.replace(/(\d)\s(?=\d{3}\b)/g,'$1'); /* 8 000 → 8000 */
  s=s.replace(/\b(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante|cent)\b(?=\s+(?:et demie?\s+)?(?:gorg|verre|bouteille|litre|page|pas\b|heure|h\b|épisode|episode|étoile|etoile|mille|sur))/gi,(m,w)=>String(VNUM[w.toLowerCase()]));
  s=s.replace(/(\d+)\s*mille\b/gi,(m,n)=>String(+n*1000)).replace(/\bmille\b/gi,'1000');
  s=s.replace(/(\d+)\s+et demie?\b/gi,(m,n)=>n+',5').replace(/\bun demi[- ]litre\b/gi,'0,5 litre');
  return s.replace(/\s+/g,' ').trim();
}
const VERB='ajoute|rajoute|mets|met|note|notes|inscris|programme|planifie|prévois|prevois|crée|cree|rappelle|enlève|enleve|retire|supprime|coche|décoche|decoche|va|ouvre|affiche|montre|j\'ai|je|il faut|faut|demain|ce soir|marque';
function vSplit(t){
  return t.split(new RegExp(`[;!?]\\s*|[,.]\\s+|\\s(?:puis|ensuite|et puis|et aussi|et ensuite)\\s|\\set\\s(?=(?:${VERB})\\b)`,'i')).map(x=>x&&x.trim()).filter(Boolean);
}
const vF=s=>fold(String(s).replace(/œ/g,'oe').replace(/Œ/g,'Oe').replace(/æ/g,'ae')).replace(/[’']/g,"'");
const vNum=s=>+String(s).replace(',','.');
const VNAV=[[/dashboard|accueil|aujourd'?hui|tableau de bord/,'aujourdhui'],[/semaine|agenda|calendrier/,'semaine'],[/\bnotes?\b/,'notes'],[/coach/,'coachs'],[/objectif/,'objectifs'],[/reglage|parametre|profil|\bmoi\b/,'moi'],[/anniv/,'anniversaires'],[/loisir|film|serie|anime|jeux|jeu video/,'loisirs'],[/livre|lecture/,'livres'],[/recap/,'recap'],[/image|photo/,'images']];
const VREL=[[/\b(maman|mere|papa|pere|soeur|frere|cousine?|oncle|tante|tonton|tata|mamie|papi|papy|grand-?mere|grand-?pere|grands?-?parents?|fils|fille|neveu|niece|mari|femme|epouse|epoux|beau-?frere|belle-?soeur|belle-?mere|beau-?pere|parrain|marraine|filleule?)\b/,'famille'],[/\b(amie?|pote|copine?|copain|meilleure? amie?|meilleur pote)\b/,'ami'],[/\b(collegue|boss|chef|manager|patron|patronne)\b/,'collegue']];
const VMONTH=['jan','fev','mar','avr','mai','juin','juil','aou','sep','oct','nov','dec'];
function vBdDate(f){ /* « 12 mars 1998 », « 1er avril » → [jour, mois, année] */
  const m=f.match(/\b(\d{1,2})(?:er)?\s+(janv\w*|fevr?\w*|mars|avr\w*|mai|juin|juil\w*|aout|sept?\w*|oct\w*|nov\w*|dec\w*)(?:\s+(\d{4}))?/);
  if(!m)return null;const mo=VMONTH.findIndex(p=>m[2].startsWith(p));
  return mo<0?null:[+m[1],mo+1,m[3]?+m[3]:0];
}
function vSky(f){
  const n=f.match(/\b([1-5])\s*(?:sur|\/)\s*5\b/);if(n)return +n[1];
  if(/orage|horrible|terrible|nul\b|catastroph|epuise|tres mal|au bout du rouleau|deprim/.test(f))return 1;
  if(/pluie|pluvieu|triste|maussade|bof|fatigue|pas (?:tres |trop )?bien|pas top|crev/.test(f))return 2;
  if(/tres bien|super|genial|top|pleine forme|en forme|excellent|parfait|grand soleil|soleil|heureu|incroyable|au taquet/.test(f))return 5;
  if(/eclaircie|plutot bien|assez bien|\bbien\b|ca va bien/.test(f))return 4;
  if(/nuage|moyen|ca va|tranquille|neutre|normal|correct|comme d'habitude/.test(f))return 3;
  return 0;
}
const vClean=s=>cap(String(s).replace(/^[\s,;:.'"«»\-–]+|[\s,;:.'"«»\-–]+$/g,'').replace(/\s+/g,' '));
function vMediaParse(c,f){ /* film, série, animé, jeu vidéo */
  let m;
  if((m=c.match(/j'?\s?ai\s+jou[ée]\s+(\d+(?:[.,]\d+)?)\s*(?:h|heures?)(?:\s*(\d{1,2}))?\s+(?:à|a|au|aux)\s+(.+)/i)))
    return {type:'media',kind:'jeu',title:vClean(m[3]),hours:vNum(m[1])+(m[2]?+m[2]/60:0),mode:'add',status:'cours'};
  const km=f.match(/\b(film|series?|anime|animes|manga|jeu video|jeux video|jeu)\b/);if(!km)return null;
  const kind=/film/.test(km[1])?'film':/serie/.test(km[1])?'serie':/anime|manga/.test(km[1])?'anime':'jeu';
  const i=f.indexOf(km[0]),tail=c.slice(i+km[0].length);
  let title=tail.replace(/^\s*(?:vid[ée]o\s+)?/i,'').split(/\s(?:à voir|a voir|à regarder|a regarder|à jouer|a jouer|dans (?:ma|mes|la) liste|en cours|que j'?\s?ai|qui|avec|je (?:l'|le |la )?(?:ai|mets|donne)|note|vu|fini|termin\w*|commenc\w*|abandonn\w*|en pause|\d+(?:[.,]5)?\s*(?:étoiles?|etoiles?|sur 5|\/5))(?:\s|$)|,/i)[0];
  title=vClean(title.replace(/^(?:le|la|les|l'|du|de|des|d')\s*/i,''));
  if(!title)return null;
  const st=/a voir|a regarder|a jouer|voir plus tard|liste/.test(f)?'avoir':/abandonn/.test(f)?'stop':/pause/.test(f)?'pause':/100 ?%|platine|a fond/.test(f)&&kind==='jeu'?'cent':/(?:j'?\s?ai|je viens d'?)\s*(?:vu|fini|termine|regarde)|\bvu\b|\bfini\b|termine/.test(f)?'vu':/en cours|je regarde|je commence|commence|je joue/.test(f)?'cours':'';
  const r=f.match(/(\d(?:[.,]5)?)\s*(?:etoiles?|sur 5|\/5)/),se=f.match(/saison\s*(\d+)/),ep=f.match(/episode\s*(\d+)/);
  return {type:'media',kind,title,status:st,rating:r?vNum(r[1]):0,season:se?+se[1]:0,ep:ep?+ep[1]:0};
}
function voiceLocal(text){
  const out=[],segs=vSplit(vNorm(text));
  /* « mets un événement aujourd'hui, gym à 19 h » : le premier morceau annonce seulement le suivant */
  for(let i=0;i<segs.length-1;i++){
    const m=vF(segs[i]).match(/^(?:(?:ajoute|rajoute|mets?|cree|programme|planifie|prevois|note|inscris)(?:[- ]moi)?\s+)?(?:un |une |le |la |l')?(?:nouvel?\s+|nouvelle\s+)?(?:evenement|rendez-vous|tache)s?\b\s*(?:pour\s+|:\s*)?(.*)$/);
    if(m&&(!m[1]||!parseLocal(m[1]).title)){segs[i+1]+=m[1]?' '+m[1]:'';segs.splice(i,1);i--}
  }
  for(const c of segs){
    const f=vF(c);let m;
    /* aller sur une page */
    if((m=f.match(/^(?:va|aller|ouvre|affiche|montre)(?:[- ]moi)?\s+(?:sur |a |dans |vers )?(?:la page |l'onglet |mes |mon |ma |le |la |les )?(.+)/))){const p=VNAV.find(([re])=>re.test(m[1]));if(p){out.push({type:'nav',page:p[1]});continue}}
    /* anniversaire (avec une date en toutes lettres, sans heure) */
    if(/anniv/.test(f)&&!/\d{1,2}\s*h\b/.test(f)){
      const dt=vBdDate(f);
      if(dt){
        const moi=/\b(mon|mien)\s+anniv|\bje suis ne|\bma date de naissance/.test(f);
        let rel=moi?'moi':'autre';if(!moi){const r=VREL.find(([re])=>re.test(f));if(r)rel=r[1]}
        let who='';
        if(!moi){
          const a=c.match(/anniv\w*\s+(?:de|d'|du)\s*(.+)/i)||c.match(/^(?:ajoute|note|mets?)\s+(?:que\s+)?(.+?)\s+(?:est né|est née|fête|fete|a son anniv)/i);
          if(a){who=a[1].split(/\s(?:est|c'est|tombe|le|au|ce sera|:)\s|\s\d/i)[0];who=vClean(who.split(/\s+/).filter(w=>!/^(?:mon|ma|mes|notre|nos|la|le|les|l'|de|d'|du|chère|cher|meilleur|meilleure)$/i.test(w)&&!VREL.some(([re])=>re.test(vF(w)))).join(' '))}
        }
        if(moi||who){const w=who.split(' ');out.push({type:'birthday',rel,name:w[0]||'',last:w.slice(1).join(' '),date:`${dt[2]?dt[2]:'0000'}-${pad(dt[1])}-${pad(dt[0])}`});continue}
      }
    }
    /* film, série, animé, jeu vidéo (pas un rendez-vous avec une heure) */
    if(!/\b\d{1,2}\s*h\s*\d{0,2}\b/.test(f)||/jou[ée]\s+\d/.test(f)){const x=vMediaParse(c,f);if(x){out.push(x);continue}}
    /* eau */
    if(/\beau\b|gorg[ée]e|\bverres?\b|\bbouteilles?\b|\blitres?\b|\bbu\b/.test(f)&&!/\bverres? de (?:vin|biere|jus|soda|coca|lait)/.test(f)){
      const q=f.match(/(\d+(?:[.,]\d+)?)\s*(gorgees?|verres?|bouteilles?|litres?|l\b|ml\b|cl\b|centilitres?|millilitres?)/)||(f.match(/\b(?:un|une)\s+(gorgee|verre|bouteille|litre)/)?[0,1,f.match(/\b(?:un|une)\s+(gorgee|verre|bouteille|litre)/)[1]]:null);
      if(q){
        const w=String(q[2]),unit=/gorg/.test(w)?'gorgee':/verre/.test(w)?'verre':/bouteille/.test(w)?'bouteille':/^cl|centi/.test(w)?'cl':/^ml|milli/.test(w)?'ml':'litre';
        let n=vNum(q[1]);const un=unit==='cl'?'ml':unit;if(unit==='cl')n*=10;
        out.push({type:'water',n,unit:un,mode:/enleve|retire|supprime|\bmoins\b|en trop/.test(f)?'remove':/en tout|au total|total/.test(f)?'set':'add'});continue;
      }
    }
    /* pas */
    if((m=f.match(/(\d+)\s*pas\b/))){out.push({type:'steps',n:+m[1],mode:/ajoute|rajoute|encore|de plus|en plus|\+/.test(f)?'add':'set'});continue}
    /* pages lues */
    if((m=f.match(/(\d+)\s*pages?\b/))&&/\blu\b|lire|lecture|ajoute|rajoute|page/.test(f)){out.push({type:'pages',n:+m[1],mode:/en tout|au total|total/.test(f)?'set':'add'});continue}
    /* sommeil */
    {
      const hm=re=>{const x=f.match(re);return x?`${pad(+x[1])}:${pad(+(x[2]||0))}`:''};
      const bed=hm(/(?:couche|endormi|dodo|au lit)\w*\s+(?:a|vers|a partir de)?\s*(\d{1,2})\s*(?:h|:|heures?)\s*(\d{2})?/),wake=hm(/(?:leve|reveille|debout)\w*\s+(?:a|vers)?\s*(\d{1,2})\s*(?:h|:|heures?)\s*(\d{2})?/);
      const rg=f.match(/dormi\s+de\s+(\d{1,2})\s*(?:h|:|heures?)\s*(\d{2})?\s*(?:a|jusqu'a)\s*(\d{1,2})\s*(?:h|:|heures?)\s*(\d{2})?/);
      if(rg){out.push({type:'sleep',bed:`${pad(+rg[1])}:${pad(+(rg[2]||0))}`,wake:`${pad(+rg[3])}:${pad(+(rg[4]||0))}`});continue}
      if(bed||wake){out.push({type:'sleep',bed,wake});continue}
    }
    /* comment je me sens ce matin */
    if(/je me sens|je suis|ce matin|humeur|meteo|moral|j'ai la peche|forme/.test(f)&&!/\d{1,2}\s*h\b/.test(f)){const v=vSky(f);if(v){out.push({type:'sky',v});continue}}
    /* médicaments */
    {const s=cfg().supps.find(x=>fold(x).length>2&&f.includes(fold(x)));if(s&&/pris|prendre|coche|avale|fait|oublie|decoche|enleve|retire/.test(f)){out.push({type:'supp',id:s,mode:/pas pris|oublie|decoche|enleve|retire/.test(f)?'remove':'set'});continue}}
    /* habitudes du jour */
    {
      const g=goalsList().filter(x=>x.daily).find(x=>{const t=fold(x.title);if(t.length>2&&f.includes(t))return true;const w=t.split(/[^a-z0-9]+/).filter(v=>v.length>3);return w.length>0&&w.every(v=>f.includes(v))});
      if(g&&/fait|coche|valide|termine|fini|reussi|decoche|enleve/.test(f)){out.push({type:'habit',id:g.id,mode:/decoche|enleve|pas fait/.test(f)?'remove':'set'});continue}
    }
    /* note */
    if((m=c.match(/^(?:note|idée|idee|prends note)\s*(?::|que|qu')?\s*(.+)/i))&&!/\b\d{1,2}\s*h\b|demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche/.test(f)){out.push({type:'note',title:vClean(m[1])});continue}
    /* rendez-vous ou tâche */
    const verb=/^(?:ajoute|rajoute|mets?|note|inscris|programme|planifie|prevois|cree|rappelle|il faut|faut|je dois|j'ai|n'oublie pas)/.test(f);
    let rest=c.replace(/^(?:ajoute|rajoute|mets?|note|inscris|programme|planifie|prévois|prevois|crée|cree)(?:[- ]moi)?\s+(?:dans (?:mon|l')\s*agenda\s+)?/i,'')
      .replace(/^(?:rappelle[- ]moi|n'oublie pas|pense à|pense a)\s+(?:de |d'|qu'|que )?/i,'')
      .replace(/^(?:que |qu')/i,'').replace(/^(?:j'\s?ai|je dois|il faut que je|faut que je|il faut|je vais)\s+/i,'')
      .replace(/^(?:une |un |le |la |l')?(?:tâche|tache|rendez-vous|rdv|événement|evenement)(?!\s+avec\b)\s*(?::|pour|de|d'|chez)?\s*/i,'');
    /* durée : « de 19 h à 20 h », « 19h-20h30 », « jusqu'à 20 h », « entre 9 h et 10 h », « pendant 2 h », « pendant 45 min » */
    let dur=0,t1='';
    {
      const T='([01]?\\d|2[0-3])\\s*(?:h|:|heures?)\\s*([0-5]\\d)?';
      const r=rest.match(new RegExp(`(?:(?:de|entre)\\s+)?${T}\\s*(?:-|–|jusqu'à|jusque|à|a|et)\\s*${T}`,'i'));
      if(r){const a=+r[1]*60+(+r[2]||0),b=+r[3]*60+(+r[4]||0);t1=`${pad(+r[1])}:${pad(+r[2]||0)}`;dur=(b-a+1440)%1440||60;rest=rest.replace(r[0],' ')}
      const d=rest.match(/(?:pendant|durant)\s+(\d+(?:[.,]\d+)?)\s*(?:h|heures?)\s*(\d{1,2})?|(?:pendant|durant|pour)\s+(\d+)\s*(?:min|minutes?)(?![a-z])/i);
      if(d){dur=d[3]?+d[3]:Math.round(vNum(d[1])*60+(+d[2]||0));rest=rest.replace(d[0],' ')}
    }
    const x=parseLocal(rest);if(t1&&!x.time)x.time=t1;
    const title=x.title&&!/^(?:et|ça|ca|ok|oui|non|merci)$/i.test(x.title)?x.title:'';
    if(!title)continue;
    if(x.time){const tt=x.date||(x.time>hmOf(new Date().getHours()*60+new Date().getMinutes())?today():ymd(addDays(new Date(),1)));out.push({type:'event',title,date:tt,time:x.time,allDay:false,dur:dur||60,cat:x.cat});continue}
    if(x.allDay&&x.date){out.push({type:'event',title,date:x.date,allDay:true,time:'',cat:x.cat});continue}
    if(verb||x.date)out.push({type:'task',title,date:x.date||''});
  }
  return out;
}

/* ----- Applique les actions (de l'IA ou de l'app), en vérifiant tout ; un seul « Annuler » pour l'ensemble ----- */
function runActions(list){
  const t=today(),snap=new Map(),lines=[],s=cfg();
  const keep=(c,id)=>{const k=c+'\u0000'+id;if(!snap.has(k))snap.set(k,[c,id,S[c][id]!==undefined?clone(S[c][id]):undefined])};
  const dayDo=f=>{keep('days',t);const D=clone(day(t));D.date=t;f(D);put('days',t,D,true)};
  const ok=(icn,txt)=>lines.push({ok:true,ic:icn,t:txt}),ko=txt=>lines.push({ok:false,ic:'info',t:txt});
  const S1=v=>typeof v==='string'?v.trim():'',N=v=>{const n=+v;return Number.isFinite(n)?n:0};
  let nav='';
  for(const a of arr(list).slice(0,20)){
    if(!a||typeof a!=='object')continue;
    const ty=S1(a.type),mo=['add','set','remove'].includes(a.mode)?a.mode:'';
    if(ty==='water'){
      const n=N(a.n);if(n<=0||n>100000){ko('Quantité d’eau pas comprise.');continue}
      const unit=['gorgee','verre','ml','bouteille','litre'].includes(a.unit)?a.unit:'';
      const u=waterU(),ml=unit==='gorgee'?n*s.sip:unit==='verre'?n*s.glass:unit==='ml'?n:unit==='bouteille'?n*500:unit==='litre'?n*1000:n*u.ml;
      if(ml>20000){ko('Ça fait beaucoup d’eau : je n’ai rien noté.');continue}
      let tot=0;
      dayDo(D=>{const cur=waterMl(D),v=Math.max(0,mo==='set'?ml:mo==='remove'?cur-ml:cur+ml);tot=v;if(v%u.ml===0){D.water=v/u.ml;D.wu=u.ml}else{D.water=Math.round(v);D.wu=1}});
      const nm=unit==='gorgee'?`${fmtN(n)} gorgée${n>1?'s':''}`:unit==='verre'?`${fmtN(n)} verre${n>1?'s':''}`:unit==='bouteille'?`${fmtN(n)} bouteille${n>1?'s':''}`:unit==='litre'?fmtL(n):unit==='ml'?`${fmtInt(n)} ml`:`${fmtN(n)} ${n>1?u.many:u.one}`;
      ok('drop',`${mo==='set'?'Eau du jour : ':mo==='remove'?'Eau : − ':'Eau : + '}${mo==='set'?fmtL(tot/1000):nm}${mo==='set'?'':` · ${fmtL(tot/1000)} aujourd’hui`} (objectif ${fmtL(u.goalMl/1000)})`);
    }else if(ty==='steps'){
      const n=Math.round(N(a.n));if(n<=0||n>200000){ko('Nombre de pas pas compris.');continue}
      let tot=0;dayDo(D=>{tot=Math.min(200000,mo==='add'?(+D.steps||0)+n:mo==='remove'?Math.max(0,(+D.steps||0)-n):n);if(tot)D.steps=tot;else delete D.steps});
      ok('shoe',`${fmtInt(tot)} pas aujourd’hui${tot>=s.stepsGoal?' : objectif atteint, bravo !':` (objectif ${fmtInt(s.stepsGoal)})`}`);
    }else if(ty==='pages'){
      const n=Math.round(N(a.n));if(n<=0||n>2000){ko('Nombre de pages pas compris.');continue}
      let before=0,tot=0;dayDo(D=>{before=+D.pages||0;tot=Math.max(0,mo==='set'?n:mo==='remove'?before-n:before+n);D.pages=tot});
      const bk=curBook(),dd=tot-before;
      if(bk&&dd){keep('books',bk.id);const np=bk.pages?clamp(bk.page+dd,0,bk.pages):Math.max(0,bk.page+dd);put('books',bk.id,{...S.books[bk.id],page:np,updated:Date.now()},true)}
      ok('book',`${tot} page${tot>1?'s':''} lue${tot>1?'s':''} aujourd’hui${bk&&dd?` (« ${bk.title} » avance)`:''}`);
    }else if(ty==='sleep'){
      const b=isHm(a.bed)?a.bed:'',w=isHm(a.wake)?a.wake:'';if(!b&&!w){ko('Heures de sommeil pas comprises.');continue}
      let h=null;dayDo(D=>{if(b)D.bed=b;if(w)D.wake=w;h=sleepH(D)});
      ok('moon',`Sommeil : ${b?'couché à '+b.replace(':',' h '):''}${b&&w?', ':''}${w?'levé à '+w.replace(':',' h '):''}${h!=null?` · ${fmtH(h)} de nuit`:''}`);
    }else if(ty==='sky'){
      const v=Math.round(N(a.v));if(v<1||v>5){ko('Météo du matin pas comprise.');continue}
      dayDo(D=>{D.sky=v});ok('cloud',`Ce matin : ${SKY[v].n.toLowerCase()} (${SKY[v].d.toLowerCase()})`);
    }else if(ty==='event'){
      const title=cap(str(a.title,120));if(!title){ko('Rendez-vous sans titre : ignoré.');continue}
      const date=isYmd(a.date)?a.date:t,allDay=a.allDay===true;
      if(!allDay&&!isHm(a.time)){const id=uid();keep('tasks',id);put('tasks',id,{title,date,done:false,created:Date.now()},true);ok('check',`Tâche « ${title} » ${date===t?'pour aujourd’hui':'le '+fmtDay(date)}`);continue}
      const id=uid(),cat=catOf(a.cat)?a.cat:guessCat(title);keep('events',id);
      const dur=allDay?0:Math.max(15,Math.min(720,Math.round(N(a.dur))||60));
      put('events',id,{title,date,allDay,time:allDay?'':a.time,dur,cat,days:[],skip:[]},true);
      const hh=v=>v.replace(':',' h ').replace(/ 00$/,''),em=allDay?0:hmMin(a.time)+dur,end=`${pad(Math.floor(em/60)%24)}:${pad(em%60)}`;
      ok('cal',`« ${title} » ${date===t?'aujourd’hui':date===ymd(addDays(new Date(),1))?'demain':'le '+fmtDay(date)}${allDay?' (toute la journée)':` de ${hh(a.time)} à ${hh(end)}`}`);
    }else if(ty==='task'){
      const title=cap(str(a.title,120));if(!title)continue;
      const date=isYmd(a.date)?a.date:t,id=uid();keep('tasks',id);
      put('tasks',id,{title,date,done:false,created:Date.now()},true);
      ok('check',`Tâche « ${title} » ${date===t?'pour aujourd’hui':date===ymd(addDays(new Date(),1))?'pour demain':'le '+fmtDay(date)}`);
    }else if(ty==='note'){
      const text=str(a.title||a.name,4000);if(!text)continue;const id=uid();keep('notes',id);
      put('notes',id,{text,created:Date.now()},true);ok('note',`Note : « ${text.length>60?text.slice(0,58)+'…':text} »`);
    }else if(ty==='supp'){
      const x=s.supps.find(v=>fold(v)===fold(a.id))||s.supps.find(v=>fold(a.id)&&(fold(v).includes(fold(a.id))||fold(a.id).includes(fold(v))));
      if(!x){ko(`Je ne trouve pas le médicament « ${str(a.id,40)} » dans ta liste.`);continue}
      dayDo(D=>{D.supps={...(D.supps||{})};if(mo==='remove')delete D.supps[x];else D.supps[x]=true});
      ok('pill',`${x} : ${mo==='remove'?'décoché':'pris aujourd’hui'}`);
    }else if(ty==='habit'){
      const G=goalsList(),g=G.find(v=>v.id===a.id)||G.find(v=>fold(v.title)===fold(a.id||a.title));
      if(!g){ko('Je ne trouve pas cette habitude.');continue}
      dayDo(D=>{D.checks={...(D.checks||{})};if(mo==='remove')delete D.checks[g.id];else D.checks[g.id]=true});
      ok('check',`« ${g.title} » ${mo==='remove'?'décochée':'cochée pour aujourd’hui'}`);
    }else if(ty==='birthday'){
      const dm=String(a.date||'').match(/^(\d{4})-(\d{2})-(\d{2})$/)||String(a.date||'').match(/^()(\d{2})-(\d{2})$/);
      const mm=dm?+dm[2]:0,dd=dm?+dm[3]:0,yy=dm&&+dm[1]>=1900&&+dm[1]<=new Date().getFullYear()?+dm[1]:null;
      if(!(mm>=1&&mm<=12&&dd>=1&&dd<=new Date(2024,mm,0).getDate())){ko('Date d’anniversaire pas comprise.');continue}
      const rel=RELN[a.rel]?a.rel:'autre',first=cap(str(a.name,40)),last=cap(str(a.last,40)),nick=str(a.nick,30);
      if(rel!=='moi'&&!first&&!nick){ko('Anniversaire sans prénom : ignoré.');continue}
      const P=peopleList(),ex=rel==='moi'?P.find(p=>p.rel==='moi'):P.find(p=>p.rel!=='moi'&&fold(p.first)===fold(first)&&(!last||!p.last||fold(p.last)===fold(last)));
      const id=ex?ex.id:uid();keep('people',id);
      const old=S.people[id]||{};
      put('people',id,{...old,first:rel==='moi'?'':first||old.first||'',last:rel==='moi'?'':last||old.last||'',nick:nick||old.nick||'',rel:ex&&rel==='autre'?old.rel:rel,m:mm,d:dd,y:yy||old.y||null,gifts:old.gifts||'',created:old.created||Date.now()},true);
      ok('cake',`${rel==='moi'?'Ton anniversaire':'Anniversaire de '+(first||nick)} : ${dd} ${MONTHS[mm-1]}${yy?' '+yy:''}${ex?' (mis à jour)':''}`);
    }else if(ty==='media'){
      const kind=MTK[a.kind]?a.kind:'film',title=cap(str(a.title,120));if(!title){ko('Titre pas compris.');continue}
      const ex=mediaList().find(x=>fold(x.title)===fold(title)&&(!MTK[a.kind]||x.type===kind));
      const id=ex?ex.id:uid(),type=ex?ex.type:kind;keep('media',id);
      const x={...(ex?S.media[id]:{type,title,status:'avoir',added:Date.now()}),updated:Date.now()};
      const st=MST[type].some(v=>v[0]===a.status)?a.status:'';if(st)x.status=st;
      const r=N(a.rating);if(r>0&&r<=5)x.rating=Math.round(r*2)/2;
      if(type==='jeu'){const h=N(a.hours);if(h>0&&h<100000){x.hours=Math.round(((mo==='set'?0:+x.hours||0)+h)*100)/100;if(!st&&x.status==='avoir')x.status='cours'}}
      if(type==='serie'||type==='anime'){const se=Math.round(N(a.season)),e=Math.round(N(a.ep));if(se>0)x.season=se;if(e>0)x.ep=e;if((se||e)&&!st&&x.status==='avoir')x.status='cours'}
      if(mDone(x)&&!x.date)x.date=t;
      put('media',id,x,true);
      const sn=stName(type,x.status).toLowerCase();
      ok(MTK[type].ic,`${MTK[type].one==='film'?'Film':MTK[type].one==='série'?'Série':MTK[type].one==='animé'?'Animé':'Jeu'} « ${title} »${ex?'':' ajouté'} : ${sn}${x.rating&&r>0?` · ${fmtN(x.rating)}/5`:''}${type==='jeu'&&N(a.hours)>0?` · ${fmtHours(x.hours)} de jeu`:''}${(type==='serie'||type==='anime')&&(x.season||x.ep)?` · S${x.season||1} É${x.ep||0}`:''}`);
    }else if(ty==='nav'){
      if(VIEWS[a.page]&&!nav){nav=a.page;ok('chevR',`J’ouvre ${{aujourdhui:'le Dashboard',semaine:'Ma semaine',notes:'Mes notes',coachs:'les coachs',objectifs:'Mes objectifs',moi:'Moi',anniversaires:'les anniversaires',loisirs:'Mes loisirs',livres:'Mes livres',recap:'Mon récap',images:'Mes images'}[a.page]}`)}
    }
  }
  paint();
  if(nav&&location.hash!=='#'+nav)location.hash='#'+nav;
  const undo=snap.size?()=>{for(const [c,id,v] of snap.values())put(c,id,v,true);paint()}:null;
  return {lines,undo,nav};
}
async function voiceGo(text){
  text=str(text,600);if(!text)return;
  if(!canWrite()){toast('Encore un instant, ton planner se charge…');return}
  try{if(REC)REC.abort()}catch{}REC=null;
  V.open=true;V.text=text;V.st='think';V.warn='';V.lines=[];V.reply='';V.undo=null;V.undone=false;vRender();
  let r=null,by='local';
  if(AI&&cfg().vEng!=='local'){
    try{r=await aiJson(voicePrompt(text),'voice');by='ai'}
    catch(e){V.warn=e&&e.code==='quota'?aiErr(e):`${aiErr(e)} J’ai essayé de comprendre sans IA.`}
  }
  let L=r&&Array.isArray(r.actions)?r.actions:null;
  if(!L||!L.length){const l=voiceLocal(text);if(l.length||!L){if(l.length)by='local';L=l}}
  const res=runActions(L||[]);
  V.lines=res.lines;V.undo=res.undo;V.by=by;V.reply=by==='ai'&&r&&typeof r.reply==='string'?str(r.reply,300):'';
  V.st=res.lines.some(l=>l.ok)?'done':'none';
  if(V.st==='none'&&!V.reply&&by==='local'&&!AI)V.warn=V.warn||'Sans IA, je comprends les demandes simples. Pour tout comprendre, branche une IA gratuite (Gemini) : voir Moi → Assistant IA.';
  vRender();
  if(res.nav&&res.lines.length===1)setTimeout(()=>{if(V.st==='done'&&V.lines.length===1)vClose()},900);
}

/* ---------- Réglages : moteur d'IA et assistant vocal (dans Moi) ---------- */
function aiEngines(){
  const L=SRV&&arr(SRV.engines);if(!AI||!AI.server||!L||L.length<2)return '';
  const cur=L.some(x=>x.k===cfg().aiEng)?cfg().aiEng:SRV.engine;
  return `<label>Moteur d’IA<select data-chg="aieng">${L.map(x=>`<option value="${esc(x.k)}"${x.k===cur?' selected':''}>${esc(x.n)}${x.free?' (gratuit)':''}</option>`).join('')}</select></label>`;
}
function voiceCard(){
  const s=cfg();
  return `<article class="card"><div class="ch"><h3>${ic('mic')} Assistant vocal</h3></div>
  <p class="muted sm" style="margin-top:0">Touche le micro rond en bas de l’écran et dis ce que tu veux : « ajoute 2 gorgées d’eau et j’ai gym à 19 h demain ».</p>
  <fieldset><legend>Comprendre ce que je dis avec</legend><div class="seg">${[['auto',AI?`${aiName()} (IA)`:'L’IA si elle est branchée'],['local','L’app seulement (sans IA)']].map(([k,n])=>`<button type="button" aria-pressed="${s.vEng===k}" data-act="veng" data-k="${k}">${esc(n)}</button>`).join('')}</div></fieldset>
  <button type="button" class="chip${s.voiceFab?' on':''}" data-act="vfabset" aria-pressed="${s.voiceFab}">${ic('mic',14)} Bouton micro sur toutes les pages</button>
  <p class="hint" style="margin-bottom:0">${srOk()?'Le micro de ton navigateur est prêt.':!SR?'Ce navigateur ne sait pas écouter : tu pourras écrire ta demande (ou la dicter avec le clavier).':'Pour le micro, ouvre MyPlanner en https:// ou sur localhost ; sinon tu peux écrire ta demande.'} Dans Chrome, ce que tu dis est transcrit par Google ; dans Safari, par Apple.</p></article>`;
}

/* ---------- Gestes (boutons, formulaires et réglages des nouveautés) ---------- */
Object.assign(acts,{
  sky:el=>{const v=+el.dataset.v;if(v>=1&&v<=5)upDay(dk(),D=>{if(+D.sky===v)delete D.sky;else D.sky=v})},
  steps:el=>{const k=dk();stepsSet(k,(+day(k).steps||0)+(+el.dataset.n||0))},
  stepsreset:()=>{const k=dk(),n=+day(k).steps||0;if(!n)return;stepsSet(k,0);toast('Pas remis à zéro.',()=>stepsSet(k,n))},
  bdnew:()=>openPerson(null,'famille'),
  bdme:()=>{const me=peopleList().find(p=>p.rel==='moi');openPerson(me?me.id:null,'moi')},
  bdedit:el=>openPerson(el.dataset.id),
  bdf:el=>{U.bdF=el.dataset.k;paint()},
  prrel:el=>{if(!U.pr)return;U.pr.rel=el.dataset.k;document.querySelectorAll('#pr-r [data-act=prrel]').forEach(b=>b.setAttribute('aria-pressed',b===el))},
  prdel:()=>{const id=U.pr&&U.pr.id,p=id&&S.people[id];close();if(p&&put('people',id,undefined))toast('Anniversaire supprimé.',()=>put('people',id,p))},
  mtype:el=>{if(MTK[el.dataset.k]){U.mt=el.dataset.k;U.mf='tous';paint()}},
  mfilt:el=>{U.mf=el.dataset.k;paint()},
  mnew:()=>openMedia(),
  medit:el=>openMedia(el.dataset.id),
  mtyp:el=>{const m=U.md;if(!m||!MTK[el.dataset.k])return;m.type=el.dataset.k;if(!MST[m.type].some(s=>s[0]===m.status))m.status='avoir';mRedraw()},
  mstat:el=>{if(!U.md)return;U.md.status=el.dataset.k;document.querySelectorAll('#m-st [data-act=mstat]').forEach(b=>b.setAttribute('aria-pressed',b===el))},
  mrate:el=>{const m=U.md;if(!m)return;const v=+el.dataset.v;m.rating=m.rating===v?0:v;const r=$('#m-r');if(r)r.outerHTML=starsRW(m.rating)},
  mtag:el=>mTagToggle(el.dataset.f,el.dataset.v),
  mtagadd:el=>mTagAdd(el.dataset.f),
  mtagdel:el=>mTagDel(el.dataset.f,el.dataset.v),
  mfav:el=>{const m=U.md;if(!m)return;m.fav=!m.fav;el.classList.toggle('on',m.fav);el.setAttribute('aria-pressed',m.fav)},
  mfind:async()=>{
    const m=U.md,q=(($('#m-t')||{}).value||'').trim();if(!m)return;
    if(!q){toast('Écris d’abord le titre.');const i=$('#m-t');if(i)i.focus();return}
    if(m.busy)return;m.busy=true;m.res=null;const box=$('#m-res');if(box)box.innerHTML=mResHtml();
    try{m.res={list:await posterFind(q,m.type)}}
    catch(e){m.res={err:e&&e.code==='pass'?'Entre d’abord le mot de passe du serveur dans Mes images (recherche internet).':e&&e.code==='rate'?'Trop de recherches d’un coup : réessaie dans une minute.':'Recherche impossible pour le moment (connexion ?). Tu peux ajouter une image depuis l’appareil.'}}
    m.busy=false;if(U.md===m){const b=$('#m-res');if(b)b.innerHTML=mResHtml()}
  },
  mpick:async el=>{
    const m=U.md,r=m&&m.res&&m.res.list&&m.res.list[+el.dataset.i];if(!r)return;
    el.classList.add('busy');
    try{const blob=await fetchImg([r.full,r.thumb]);await mSetPoster(blob,r.title);const y=$('#m-y');if(y&&!y.value&&r.year)y.value=r.year}
    catch{toast('Impossible de récupérer cette affiche. Essaie-en une autre.');el.classList.remove('busy')}
  },
  mpnone:()=>{if(U.md){U.md.img='';mRedraw()}},
  mdel:()=>{
    const id=U.md&&U.md.id,x=id&&S.media[id];if(!x)return;
    const img=x.img&&S.meta[x.img]?x.img:'',im=img?clone(S.meta[img]):null;
    mDiscard();close();put('media',id,undefined,true);if(img)put('meta',img,undefined,true);paint();
    toast(`« ${x.title} » supprimé.`,()=>{put('media',id,x,true);if(img&&im)put('meta',img,im,true);paint()});
  },
  mep:el=>mediaStep(el.dataset.id,x=>({ep:(+x.ep||0)+1,season:+x.season||1})),
  mseason:el=>mediaStep(el.dataset.id,x=>({season:(+x.season||1)+1,ep:0}),'Saison suivante.'),
  mhour:el=>mediaStep(el.dataset.id,x=>({hours:Math.round(((+x.hours||0)+1)*100)/100})),
  mplay:el=>{
    const x=S.media[el.dataset.id];if(!x)return;
    if(+x.play>0){const h=Math.max(0,(Date.now()-x.play)/36e5);mediaStep(el.dataset.id,v=>({play:0,hours:Math.round(((+v.hours||0)+h)*100)/100}),`Partie enregistrée : ${fmtHours(h)}.`)}
    else mediaStep(el.dataset.id,v=>({play:Date.now(),status:v.status==='avoir'?'cours':v.status}));
  },
  voice:()=>{if(V.open&&V.st==='listen'){vStop();return}vOpen()},
  vclose:()=>vClose(),
  vagain:()=>vListen(),
  vstop:()=>vStop(),
  vex:el=>voiceGo(el.dataset.t),
  vundo:()=>{if(V.undo&&!V.undone){V.undo();V.undone=true;vRender()}},
  noop:()=>{},
  veng:el=>putSet({vEng:el.dataset.k==='local'?'local':'auto'}),
  vfabset:()=>putSet({voiceFab:!cfg().voiceFab}),
});
Object.assign(forms,{
  person:()=>{
    const r=U.pr;if(!r)return;const moi=r.rel==='moi',v=id=>{const e=document.getElementById(id);return e?e.value:''};
    const first=cap(str(v('pr-f'),40)),last=cap(str(v('pr-l'),40)),nick=str(v('pr-n'),30),d=+v('pr-d'),m=+v('pr-m'),yy=new Date().getFullYear(),y=+v('pr-y');
    if(!moi&&!first&&!nick&&!last){toast('Donne au moins un prénom ou un pseudo.');return}
    if(!(m>=1&&m<=12&&d>=1&&d<=new Date(2024,m,0).getDate())){toast('Cette date n’existe pas.');return}
    if(v('pr-y')&&!(y>=1900&&y<=yy)){toast(`Année entre 1900 et ${yy}, ou rien.`);return}
    const id=r.id||uid(),old=S.people[id];
    const p={...(old||{}),first:moi?'':first,last:moi?'':last,nick:moi?'':nick,rel:r.rel,m,d,y:y||null,gifts:moi?'':str(v('pr-g'),1000),created:old&&old.created||Date.now()};
    if(!put('people',id,p))return;close();
    toast(old?'Anniversaire enregistré.':moi?'Ton anniversaire est noté.':`Anniversaire de ${first||nick||last} ajouté.`,old?()=>put('people',id,old):()=>put('people',id,undefined));
  },
  media:()=>mediaSave(),
  vtext:()=>{const t=(U.drafts.vin||'').trim();if(!t)return;U.drafts.vin='';voiceGo(t)},
});
Object.assign(chg,{
  msort:el=>{U.ms=el.value;paint()},
  mgenre:el=>{U.mg=el.value;paint()},
  mfile:el=>{const f=el.files&&el.files[0];el.value='';if(f)mSetPoster(f,f.name.replace(/\.[^.]+$/,''))},
  aieng:el=>putSet({aiEng:str(el.value,20)}),
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&V.open){e.stopPropagation();vClose()}},true);


/* ---------- Dashboard sans trous ----------
   Les cartes du bas vont une à une dans la colonne la plus courte (de 1 à 3 colonnes selon la largeur),
   puis chaque colonne s'étire jusqu'en bas : toutes finissent à la même hauteur. */
const masonN=m=>Math.max(1,Math.min(3,Math.floor(((m.clientWidth||view.clientWidth)+16)/(290+16))));
function masonLayout(){
  view.querySelectorAll('.mason').forEach(m=>{
    const cards=[...m.querySelectorAll(':scope > .card, :scope > .mcol > .card')];
    cards.forEach((c,i)=>{if(c.dataset.mi==null)c.dataset.mi=String(i)});
    cards.sort((a,b)=>a.dataset.mi-b.dataset.mi);
    const n=masonN(m),cols=[...Array(n)].map(()=>{const d=document.createElement('div');d.className='mcol';return d});
    m.classList.add('js','measure');m.dataset.n=String(n);m.replaceChildren(...cols);
    const h=new Array(n).fill(0);
    for(const c of cards){let j=0;for(let i=1;i<n;i++)if(h[i]<h[j]-1)j=i;cols[j].append(c);h[j]=cols[j].offsetHeight}
    m.classList.remove('measure');
  });
}
let mzT=0;
addEventListener('resize',()=>{clearTimeout(mzT);mzT=setTimeout(()=>{const m=view.querySelector('.mason');if(m&&String(masonN(m))!==m.dataset.n)masonLayout()},120)});

Object.assign(IC,{chevD:'<path d="m6 9 6 6 6-6"/>'});
Object.assign(acts,{
  bddd:()=>{U.bdDD=!U.bdDD;paint();if(U.bdDD){const o=view.querySelector('.ddl .ddo.on')||view.querySelector('.ddl .ddo');if(o)o.focus({preventScroll:true})}},
  bdpick:el=>{U.bdDD=false;putSet({bdPick:el.dataset.id||''})},
  neonset:()=>putSet({neon:!cfg().neon}),
});
/* le menu des anniversaires se ferme en touchant ailleurs, avec Échap, et se parcourt avec les flèches */
document.addEventListener('click',e=>{if(U.bdDD&&!(e.target.closest&&e.target.closest('.ddw'))){U.bdDD=false;paint()}});
document.addEventListener('keydown',e=>{
  if(!U.bdDD)return;
  if(e.key==='Escape'){e.stopPropagation();U.bdDD=false;paint();const b=view.querySelector('.dd');if(b)b.focus();return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){const L=[...view.querySelectorAll('.ddl .ddo')],i=L.indexOf(document.activeElement);if(!L.length)return;e.preventDefault();L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length].focus()}
},true);

/* ---------- Démarrage ---------- */
document.querySelectorAll('[data-i]').forEach(el=>{el.innerHTML=ic(el.dataset.i,18)});
function route(){const h=location.hash.slice(1);if(VIEWS[h]){if(h==='aujourdhui'&&U.view!=='aujourdhui'){U.dash=U.dashGo&&U.dashGo!==today()?U.dashGo:null}U.dashGo=null;if(h!=='images'){U.imgSel=null;U.imgAdd=false}if(h==='recap'&&U.view!=='recap')U.rcAnim=true;U.view=h}render();main.scrollTop=0;rcPlace()}
const HOT=window.claude&&window.claude.hot;
if(HOT&&HOT.snapshot)HOT.snapshot(()=>({U:{view:U.view,week:U.week,gtab:U.gtab,mtab:U.mtab,coach:U.coach,chats:U.chats,drafts:U.drafts,filters:U.filters,open:U.open}}));
function start(d){
  chatsLoad();
  if(d&&d.U&&typeof d.U==='object'){for(const k of Object.keys(U))if(k in d.U)U[k]=d.U[k]}
  status();route();boot();loadFolder();
}
if(HOT&&HOT.ready)HOT.ready(start);else start((HOT&&HOT.data)||{});
}
