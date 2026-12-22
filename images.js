/* MyPlanner : recherche d'images pour la bibliothèque (utilisé par server.js).
   Le navigateur n'a pas le droit de lire pngmart, pngall ou pngimg (ces sites ne l'autorisent pas) : le serveur le fait à sa place.
   - searchImages(q) : interroge les sources en parallèle et renvoie des résultats avec vignette ;
   - serveImage() : ne relaie QUE des adresses d'images que le serveur a lui-même trouvées (jeton signé, valable quelques heures),
     jamais une adresse choisie par le navigateur. Les images sont réduites avec sharp (vignette ~256 px, image ~900 px) ;
     si sharp n'est pas installé, l'image d'origine est renvoyée telle quelle.
   Ces sites n'ont pas de service de recherche officiel : le serveur lit leurs pages de résultats comme un visiteur.
   S'ils changent leurs pages, la source concernée renvoie simplement zéro résultat (les autres continuent). */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const UA_WEB = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36';
const UA_API = 'MyPlanner/1.0 (application personnelle)'; // Wikimedia demande un nom d'application
const SECRET = crypto.randomBytes(32);
const TOKEN_MS = 6 * 3600e3;
const PER_SOURCE = 24;

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { /* sans sharp : pas de réduction côté serveur */ }
export const hasSharp = () => !!sharp;

/* ---------- Adresses autorisées ---------- */
const HOSTS = {
  'www.pngmart.com': (p) => p.startsWith('/files/'),
  'www.pngall.com': (p) => p.startsWith('/wp-content/uploads/'),
  'pngimg.com': (p) => p.startsWith('/uploads/'),
  'raw.githubusercontent.com': (p) => p.startsWith('/PokeAPI/sprites/master/sprites/pokemon/'),
  'upload.wikimedia.org': (p) => /^\/wikipedia\/(commons|en|fr)\//.test(p), // Commons, et affiches de Wikipédia (anglais, français)
};
function okImageUrl(u) {
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:' || x.username || x.password || x.port || !HOSTS[x.hostname]?.(x.pathname)) return null;
    if (!/\.(png|jpe?g|webp|gif)$/i.test(x.pathname) || x.pathname.includes('..')) return null;
    return x.href;
  } catch { return null; }
}
const sign = (u, exp) => crypto.createHmac('sha256', SECRET).update(u + '|' + exp).digest('base64url');
function token(u) { const exp = Date.now() + TOKEN_MS; return exp + '.' + sign(u, exp); }
function tokenOk(u, t) {
  const [exp, sig] = String(t || '').split('.');
  if (!exp || !sig || !(+exp > Date.now())) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(u, exp));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const proxied = (u, size) => `api/img/get?s=${size}&u=${encodeURIComponent(u)}&k=${token(u)}`;

/* ---------- Téléchargement prudent : délai, taille maximale, redirections vérifiées ---------- */
async function fetchLimited(url, { max, ua = UA_WEB, accept = '*/*', allow }) {
  let u = url;
  for (let hop = 0; hop < 4; hop++) {
    const r = await fetch(u, { headers: { 'user-agent': ua, accept }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
    const loc = r.status >= 300 && r.status < 400 && r.headers.get('location');
    if (loc) { u = new URL(loc, u).href; if (!allow(u)) throw new Error('redirection refusée'); continue; }
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status });
    const len = Number(r.headers.get('content-length'));
    if (len > max) throw new Error('trop gros');
    const chunks = []; let size = 0;
    for await (const c of r.body) { size += c.length; if (size > max) throw new Error('trop gros'); chunks.push(c); }
    return { buf: Buffer.concat(chunks), url: u };
  }
  throw new Error('trop de redirections');
}
const sameSite = (base) => (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === new URL(base).hostname; } catch { return false; } };
const page = async (u, ua) => (await fetchLimited(u, { max: 3e6, ua, accept: 'text/html,application/json', allow: sameSite(u) })).buf.toString('utf8');

/* ---------- Outils de lecture des pages ---------- */
const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&#0?39;|&#8217;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&#8211;|&ndash;/g, '–').replace(/&[a-z]+;|&#\d+;/g, ' ');
const attr = (tag, n) => (tag.match(new RegExp(`\\s${n}="([^"]*)"`, 'i')) || [])[1] || '';
/* « Angry Pikachu PNG File HD » -> « Angry Pikachu » */
function cleanTitle(t, fallback) {
  const s = decode(t).replace(/\.(png|jpe?g|webp|gif)$/i, '').replace(/[-_]+/g, ' ')
    .replace(/\b(png|transparent|images?|pictures?|pics?|photos?|files?|hd|clipart|clip art|isolated|background|free|download|vector|cutout|high[- ]quality|quality|picture|cartoon character|character)\b/gi, ' ')
    .replace(/\s{2,}/g, ' ').trim();
  return (s || fallback || 'Image').slice(0, 60);
}
const tokens = (q) => fold(q).split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
/* garde les résultats qui parlent de la recherche, les plus proches d'abord */
function relevant(list, q) {
  const tk = tokens(q);
  if (!tk.length) return list;
  return list.map((x, i) => { const h = fold(x.title + ' ' + x.src); return { x, i, n: tk.filter((w) => h.includes(w)).length }; })
    .filter((v) => v.n > 0).sort((a, b) => b.n - a.n || a.i - b.i).map((v) => v.x);
}
function imgTags(html, re) {
  const out = [], seen = new Set();
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const src = [attr(tag, 'data-lazy-src'), attr(tag, 'data-src'), attr(tag, 'src')].find((v) => re.test(v));
    if (!src || seen.has(src)) continue;
    seen.add(src);
    out.push({ src: decode(src), title: attr(tag, 'title') || attr(tag, 'alt') });
  }
  return out;
}

/* ---------- Sources ---------- */
async function pngmart(q) {
  const h = await page('https://www.pngmart.com/?s=' + encodeURIComponent(q));
  return relevant(imgTags(h, /^https:\/\/www\.pngmart\.com\/files\/.+\.(png|webp)$/i), q).slice(0, PER_SOURCE)
    .map((x) => ({ site: 'pngmart.com', title: cleanTitle(x.title, q), thumb: x.src, full: [x.src] }));
}
async function pngall(q) {
  const h = await page('https://www.pngall.com/?s=' + encodeURIComponent(q));
  return relevant(imgTags(h, /^https:\/\/www\.pngall\.com\/wp-content\/uploads\/.+\.(png|webp)$/i), q).slice(0, PER_SOURCE)
    .map((x) => {
      const u = x.src, full = [];
      /* « …-thumb.webp » ou « …-thumb.png » : aperçus du site (les .png sont aplatis sur fond blanc) ; la vraie image détourée est « ….png » */
      if (/-thumb\.(webp|png)$/i.test(u)) full.push(u.replace(/-thumb\.(webp|png)$/i, '.png'), u.replace(/-thumb\.(webp|png)$/i, '.webp'));
      else if (/-\d+x\d+\.(png|webp)$/i.test(u)) full.push(u.replace(/-\d+x\d+(\.(png|webp))$/i, '$1'));
      full.push(u);
      /* vignette : l'image détourée d'abord quand l'aperçu est aplati */
      return { site: 'pngall.com', title: cleanTitle(x.title, q), thumb: /-thumb\.png$/i.test(u) ? [full[0], u] : [u], full };
    });
}
async function pngimg(q) {
  const h = await page('https://pngimg.com/search_image/?search_image=' + encodeURIComponent(q));
  return relevant(imgTags(h, /^https:\/\/pngimg\.com\/uploads\/[\w-]+\/small\/[\w.-]+\.png$/i), q).slice(0, PER_SOURCE)
    .map((x) => ({ site: 'pngimg.com', title: cleanTitle(x.title, q), thumb: x.src, full: [x.src.replace('/small/', '/'), x.src] }));
}
/* Pokémon : noms français et anglais (pokemon.json, tiré de PokeAPI), puis les illustrations officielles */
let POKE = null;
async function pokeNames(dir) {
  if (!POKE) { try { POKE = JSON.parse(await fs.readFile(path.join(dir, 'pokemon.json'), 'utf8')); } catch { POKE = []; } }
  return POKE;
}
export function pokeMatch(list, q, n = 4) {
  const f = fold(q).trim();
  if (f.length < 3) return [];
  const hits = [];
  for (const [id, fr, en] of list) {
    const a = fold(fr), b = fold(en);
    const s = a === f || b === f ? 0 : a.startsWith(f) || b.startsWith(f) ? 1 : a.includes(f) || b.includes(f) ? 2 : f.includes(a) || f.includes(b) ? 3 : -1;
    if (s >= 0) hits.push([s, id, fr]);
  }
  return hits.sort((x, y) => x[0] - y[0] || x[1] - y[1]).slice(0, n);
}
export const pokeArt = (id, fr) => {
  const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/';
  return [[`official-artwork/${id}.png`, fr], [`home/${id}.png`, fr + ' (3D)'], [`official-artwork/shiny/${id}.png`, fr + ' (chromatique)']]
    .map(([p, t]) => ({ site: 'pokeapi.co', title: t, thumb: base + p, full: [base + p] }));
};
async function pokemon(q, dir) { return pokeMatch(await pokeNames(dir), q).flatMap(([, id, fr]) => pokeArt(id, fr)); }
async function wikimedia(q) {
  const u = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrsearch: q + ' filetype:bitmap', gsrnamespace: '6', gsrlimit: String(PER_SOURCE),
    prop: 'imageinfo', iiprop: 'url|mime', iiurlwidth: '960',
  });
  const j = JSON.parse(await page(u, UA_API));
  if (j.error) throw new Error(j.error.code || 'erreur');
  return Object.values(j.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0))
    .map((p) => ({ p, ii: p.imageinfo?.[0] })).filter(({ ii }) => ii && /^image\/(png|jpeg|webp|gif)$/.test(ii.mime) && ii.thumburl)
    .map(({ p, ii }) => ({ site: 'commons.wikimedia.org', title: cleanTitle(String(p.title || '').replace(/^File:/, ''), q),
      thumb: ii.thumburl.replace(/\/960px-/, '/330px-'), full: [ii.thumburl] }));
}
const SOURCES = { pokemon, pngmart, pngall, pngimg, wikimedia };

/* ---------- Affiches (page Loisirs) ----------
   Wikipédia en français et en anglais : l'image principale de l'article (affiche du film, jaquette du jeu…).
   Le mot ajouté à la recherche (« film », « jeu vidéo »…) aide à tomber sur le bon article. Cache de 30 min. */
const POSTER_HINT = { film: ['film', 'film'], serie: ['série télévisée', 'TV series'], anime: ['anime', 'anime'], jeu: ['jeu vidéo', 'video game'] };
const posterCache = new Map();
export async function searchPosters(q, t) {
  const key = (POSTER_HINT[t] ? t : '') + ':' + fold(q);
  const c = posterCache.get(key);
  if (c && Date.now() - c.at < 30 * 60000) return c.data;
  const [hf, he] = POSTER_HINT[t] || ['', ''];
  const one = async (lang, hint) => {
    const u = `https://${lang}.wikipedia.org/w/api.php?` + new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', generator: 'search', gsrsearch: (q + ' ' + hint).trim(), gsrnamespace: '0', gsrlimit: '10',
      prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: '600', pilicense: 'any',
    });
    const j = JSON.parse(await page(u, UA_API));
    return (j.query?.pages || []).sort((a, b) => (a.index || 0) - (b.index || 0))
      .filter((p) => p.thumbnail?.source && okImageUrl(p.thumbnail.source))
      .map((p) => ({ title: String(p.title || '').slice(0, 100), desc: String(p.description || '').slice(0, 140), url: okImageUrl(p.thumbnail.source) }));
  };
  const got = await Promise.allSettled([one('fr', hf), one('en', he)]);
  if (!got.some((g) => g.status === 'fulfilled')) throw new Error('wikipedia'); /* Wikipédia ne répond pas (ou limite les recherches) */
  const [fr, en] = got.map((g) => (g.status === 'fulfilled' ? g.value : []));
  const seen = new Set(), out = [];
  for (let i = 0; i < 10; i++) for (const x of [fr[i], en[i]]) {
    if (!x) continue;
    const f = x.url.split('/').pop().replace(/^\d+px-/, '');
    if (seen.has(f)) continue;
    seen.add(f);
    const y = (x.desc.match(/\b(18[89]\d|19\d\d|20\d\d)\b/) || [])[1];
    out.push({ title: x.title, desc: x.desc, year: y ? +y : null, thumb: proxied(x.url, 't'), full: proxied(x.url, 'f') });
  }
  /* les vrais films, séries, animés et jeux d'abord ; les acteurs, listes et bandes originales sont écartés */
  const TYPE_RE = { film: /\bfilm|movie/i, serie: /s[ée]rie|series|television|t[ée]l[ée]vis/i, anime: /anim[ée]|anime|manga/i, jeu: /jeu vid[ée]o|video game|jeu de r[ôo]le|role-playing/i }[t];
  const BAD_RE = /\b(actor|actress|acteur|actrice|r[ée]alisat|director|singer|chanteu|composer|compositeur|footballer|politician|homme politique|femme politique|writer|[ée]crivain|musician|musicien|band|groupe de musique|album|soundtrack|bande originale|discograph|accolades|novel|roman)\b/i;
  const qf = fold(q).trim(), qw = qf.split(/[^a-z0-9]+/).filter((w) => w.length > 1);
  const rank = out.map((x, i) => {
    let s = 0;
    const tf = fold(x.title), base = tf.replace(/\s*\(.*\)\s*$/, '').trim();
    if (TYPE_RE && TYPE_RE.test(x.desc + ' ' + x.title)) s += 3;
    if (qw.length) s += 4 * qw.filter((w) => tf.includes(w)).length / qw.length; /* les mots cherchés sont dans le titre */
    if (base === qf) s += 2;
    if (/logo/i.test(decodeURIComponent(x.thumb))) s -= 1; /* une affiche plutôt qu'un logo */
    if (BAD_RE.test(x.desc) || BAD_RE.test(x.title) || /^(list of|liste d)/i.test(x.title)) s -= 6;
    return { x, s, i };
  }).sort((a, b) => b.s - a.s || a.i - b.i);
  const good = rank.filter((r) => r.s >= 0);
  const data = (good.length ? good : rank).map((r) => r.x).slice(0, 12);
  if (got.some((g) => g.status === 'fulfilled')) posterCache.set(key, { at: Date.now(), data });
  if (posterCache.size > 200) posterCache.delete(posterCache.keys().next().value);
  return data;
}

/* ---------- Recherche (avec un petit cache de 15 min) ---------- */
const searchCache = new Map();
export async function searchImages(q, dir) {
  const key = fold(q).trim();
  const c = searchCache.get(key);
  if (c && Date.now() - c.at < 15 * 60000) return c.data;
  const sources = {}, results = [];
  await Promise.all(Object.entries(SOURCES).map(async ([k, fn]) => {
    try {
      const list = (await fn(q, dir)).map((x) => ({ ...x, thumb: [].concat(x.thumb) }))
        .filter((x) => x.thumb.length && x.thumb.every(okImageUrl) && x.full.every(okImageUrl));
      sources[k] = { n: list.length };
      for (const x of list) results.push({ ...x, k });
    } catch (e) {
      sources[k] = { n: 0, error: true };
      console.error('[images]', k, e?.message || e);
    }
  }));
  const order = Object.keys(SOURCES);
  results.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
  /* le navigateur reçoit des adresses de notre serveur, signées : il ne peut pas en inventer d'autres */
  const data = {
    q, sources,
    results: results.map((x, i) => ({
      id: 'r' + i, k: x.k, site: x.site, title: x.title, orig: x.full[0],
      thumb: proxied(x.thumb.join(' '), 't'), full: proxied(x.full.join(' '), 'f'),
    })),
  };
  searchCache.set(key, { at: Date.now(), data });
  if (searchCache.size > 100) searchCache.delete(searchCache.keys().next().value);
  return data;
}

/* ---------- Relais d'une image (vignette ou image à garder) ---------- */
const imgCache = new Map(); let cacheBytes = 0;
function remember(key, v) {
  imgCache.set(key, v); cacheBytes += v.buf.length;
  while (cacheBytes > 60e6 && imgCache.size) { const [k, o] = imgCache.entries().next().value; imgCache.delete(k); cacheBytes -= o.buf.length; }
}
/* Une image sans vraie transparence, avec un faux damier de transparence dessiné dedans (carreaux blancs et gris : c'est
   souvent le cas des aperçus de ces sites) : le damier devient transparent. La grille du damier (bords des carreaux, deux
   teintes) est relevée sur les bandes de bord de l'image, puis prolongée dessous ; seuls les pixels qui suivent cette
   grille sont retirés : un vêtement blanc ou un dessin clair ne suit pas l'alternance des carreaux et reste en place. Un fond
   blanc uni n'est pas touché. Le liseré autour du dessin devient semi-transparent et reprend la couleur du dessin, pour ne pas
   laisser de halo. data : pixels RGBA, à la taille d'origine de l'image (les carreaux y sont nets), modifiés sur place.
   Renvoie true si un damier a été retiré. */
function dropFakeChecker(data, W, H) {
  const N = W * H;
  if (W < 48 || H < 48) return false;
  let soft = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250 && ++soft > N * 0.005) return false; // déjà détourée
  const v = new Int16Array(N), neutral = new Uint8Array(N);
  for (let p = 0, o = 0; p < N; p++, o += 4) {
    const r = data[o], g = data[o + 1], b = data[o + 2], mn = Math.min(r, g, b);
    v[p] = mn;
    neutral[p] = mn >= 200 && Math.max(r, g, b) - mn <= 8 ? 1 : 0;
  }
  /* bandes de bord : deux teintes nettement distinctes (seuil d'Otsu), sinon ce n'est pas un damier */
  const B = Math.min(40, Math.floor(Math.min(W, H) / 4));
  const hist = new Float64Array(256);
  let tot = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x >= B && x < W - B && y >= B && y < H - B) continue;
    const p = y * W + x;
    if (neutral[p]) { hist[v[p]]++; tot++; }
  }
  if (tot < (2 * B * (W + H)) * 0.5) return false;
  let thr = 0, best = -1;
  for (let t = 201; t < 256; t++) {
    let n0 = 0, s0 = 0, n1 = 0, s1 = 0;
    for (let i = 200; i < 256; i++) if (i < t) { n0 += hist[i]; s0 += i * hist[i]; } else { n1 += hist[i]; s1 += i * hist[i]; }
    if (!n0 || !n1) continue;
    const d = s1 / n1 - s0 / n0, sc = n0 * n1 * d * d;
    if (sc > best) { best = sc; thr = t; }
  }
  let n0 = 0, s0 = 0, n1 = 0, s1 = 0;
  for (let i = 200; i < 256; i++) if (i < thr) { n0 += hist[i]; s0 += i * hist[i]; } else { n1 += hist[i]; s1 += i * hist[i]; }
  if (!n0 || !n1 || n0 < tot * 0.25 || n1 < tot * 0.25) return false;
  const tone = [s0 / n0, s1 / n1];
  if (tone[1] - tone[0] < 8) return false; // fond blanc uni
  const cls = (p) => (!neutral[p] ? -1 : v[p] >= thr ? 1 : 0);
  /* bords des carreaux, le long d'un axe : là où la teinte change dans les bandes de bord ; trous comblés au pas régulier */
  const edges = (horiz) => {
    const len = horiz ? W : H, other = horiz ? H : W, cnt = new Float64Array(len), all = new Float64Array(len);
    for (let j = 0; j < other; j++) {
      if (j >= B && j < other - B) continue;
      for (let i = 0; i + 1 < len; i++) {
        const a = cls(horiz ? j * W + i : i * W + j), b = cls(horiz ? j * W + i + 1 : (i + 1) * W + j);
        if (a < 0 || b < 0) continue;
        all[i]++;
        if (a !== b) cnt[i]++;
      }
    }
    const b = [];
    for (let i = 0; i + 1 < len; i++) {
      if (all[i] < 4 || cnt[i] / all[i] < 0.4) continue;
      let s = 0, w = 0;
      while (i + 1 < len && all[i] >= 4 && cnt[i] / all[i] >= 0.4) { s += (i + 0.5) * cnt[i]; w += cnt[i]; i++; }
      b.push(s / w);
    }
    if (b.length < 3) return null;
    const d = b.slice(1).map((x, k) => x - b[k]).sort((x, y) => x - y), h = d[d.length >> 1];
    if (h < 4 || h > 64) return null;
    const regular = d.filter((x) => Math.abs(x / h - Math.round(x / h)) * h <= 1.5).length;
    if (regular < d.length * 0.8) return null;
    const out = [];
    for (let x = b[0] - h; x > -h; x -= h) out.unshift(x);
    b.forEach((x, k) => {
      out.push(x);
      if (k + 1 < b.length) { const m = Math.round((b[k + 1] - x) / h); for (let q = 1; q < m; q++) out.push(x + ((b[k + 1] - x) * q) / m); }
    });
    for (let x = b[b.length - 1] + h; x < len + h; x += h) out.push(x);
    const idx = new Int32Array(len), dist = new Float32Array(len);
    let k = 0;
    for (let i = 0; i < len; i++) {
      while (k < out.length && out[k] < i) k++;
      idx[i] = k;
      dist[i] = Math.min(k < out.length ? out[k] - i : 99, k > 0 ? i - out[k - 1] : 99);
    }
    return { idx, dist, h };
  };
  const gx = edges(true), gy = edges(false);
  if (!gx || !gy) return false; // pas de grille régulière : vrai décor, on n'y touche pas
  const away = (x, y) => gx.dist[x] >= 1.5 && gy.dist[y] >= 1.5;
  /* teinte attendue à chaque carreau : parité de la grille, calée sur les bandes de bord (85 % d'accord exigés) */
  let agree = 0, seen = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if ((x >= B && x < W - B && y >= B && y < H - B) || !away(x, y)) continue;
    const c = cls(y * W + x);
    if (c < 0) continue;
    seen++;
    if (((gx.idx[x] + gy.idx[y]) & 1) === c) agree++;
  }
  if (!seen) return false;
  const base = agree >= seen / 2 ? 0 : 1;
  if (Math.max(agree, seen - agree) < seen * 0.85) return false;
  const want = (x, y) => (gx.idx[x] + gy.idx[y] + base) & 1;
  const fits = (x, y) => x >= 0 && y >= 0 && x < W && y < H && cls(y * W + x) === want(x, y);
  /* un vrai carreau a une teinte parfaitement constante : on retient la teinte dominante de chaque carreau, et un pixel
     qui s'en écarte (ombre d'un vêtement blanc posé à cet endroit) n'est pas du fond */
  const TX = gx.idx[W - 1] + 2, tileOf = (x, y) => gy.idx[y] * TX + gx.idx[x];
  const tiles = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x;
    if (!away(x, y) || cls(p) !== want(x, y)) continue;
    const t = tileOf(x, y);
    let hgm = tiles.get(t);
    if (!hgm) tiles.set(t, (hgm = new Uint16Array(56)));
    hgm[v[p] - 200]++;
  }
  const mode = new Map();
  for (const [t, hgm] of tiles) { let b = 0; for (let i = 1; i < 56; i++) if (hgm[i] > hgm[b]) b = i; mode.set(t, b + 200); }
  const match = (p) => {
    if (!neutral[p]) return false;
    const x = p % W, y = (p / W) | 0;
    if (away(x, y)) return cls(p) === want(x, y) && Math.abs(v[p] - mode.get(tileOf(x, y))) <= 3;
    /* sur un bord de carreau : il faut le vrai changement de teinte du damier de part et d'autre */
    const nx = gx.dist[x] < 1.5, ny = gy.dist[y] < 1.5;
    if (nx && ny) return fits(x - 2, y - 2) && fits(x + 2, y + 2) && fits(x - 2, y + 2) && fits(x + 2, y - 2); // coin : les quatre carreaux autour
    return nx ? fits(x - 2, y) && fits(x + 2, y) : fits(x, y - 2) && fits(x, y + 2);
  };
  /* zones qui suivent la grille : celles qui touchent un bord, et celles enfermées dans le dessin (entre un bras et le corps)
     si elles contiennent assez de carreaux clairs ET foncés */
  const comp = new Uint8Array(N), bg = new Uint8Array(N), tile = (gx.h * gy.h) / 2;
  for (let s = 0; s < N; s++) {
    if (comp[s] || !match(s)) continue;
    const st = [s], members = [];
    comp[s] = 1;
    let light = 0, dark = 0, edge = false;
    while (st.length) {
      const p = st.pop(), x = p % W;
      members.push(p);
      if (want(x, (p / W) | 0)) light++; else dark++;
      if (x === 0 || x === W - 1 || p < W || p >= N - W) edge = true;
      if (x > 0 && !comp[p - 1] && match(p - 1)) { comp[p - 1] = 1; st.push(p - 1); }
      if (x < W - 1 && !comp[p + 1] && match(p + 1)) { comp[p + 1] = 1; st.push(p + 1); }
      if (p >= W && !comp[p - W] && match(p - W)) { comp[p - W] = 1; st.push(p - W); }
      if (p < N - W && !comp[p + W] && match(p + W)) { comp[p + W] = 1; st.push(p + W); }
    }
    const n = members.length;
    if (edge ? n >= tile : n >= tile * 2 && light >= n * 0.2 && dark >= n * 0.2) for (const p of members) bg[p] = 1;
  }
  /* petites miettes claires restées isolées au milieu du fond retiré : retirées aussi */
  const seen2 = new Uint8Array(N);
  for (let s = 0; s < N; s++) {
    if (bg[s] || seen2[s]) continue;
    const st = [s], members = [];
    seen2[s] = 1;
    let light = true;
    while (st.length && members.length <= 40) {
      const p = st.pop(), x = p % W;
      members.push(p);
      if (v[p] < 200) light = false;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < N - W ? p + W : -1]) {
        if (q >= 0 && !bg[q] && !seen2[q]) { seen2[q] = 1; st.push(q); }
      }
    }
    if (!st.length && members.length <= 40 && light) for (const p of members) bg[p] = 1;
    else while (st.length) { const p = st.pop(), x = p % W; for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < N - W ? p + W : -1]) if (q >= 0 && !bg[q] && !seen2[q]) { seen2[q] = 1; st.push(q); } }
  }
  let n = 0;
  for (let p = 0; p < N; p++) n += bg[p];
  if (n < N * 0.05 || n > N * 0.97) return false;
  /* deux rangées de pixels autour du fond retiré : alpha selon l'écart avec le carreau, couleur « sans le carreau » */
  let near = bg;
  for (let k = 0; k < 2; k++) {
    const ring = new Uint8Array(N);
    for (let p = 0; p < N; p++) {
      if (near[p]) continue;
      const x = p % W;
      if ((x > 0 && near[p - 1]) || (x < W - 1 && near[p + 1]) || (p >= W && near[p - W]) || (p < N - W && near[p + W])) ring[p] = 1;
    }
    for (let p = 0; p < N; p++) {
      if (!ring[p]) continue;
      const t = tone[want(p % W, (p / W) | 0)], m = v[p];
      if (m <= t - 80) continue;
      const a = Math.max(0, Math.min(1, (t - m) / 80)), o = p * 4;
      if (a < 0.03) { data[o + 3] = 0; continue; }
      for (let c = 0; c < 3; c++) data[o + c] = Math.max(0, Math.min(255, Math.round((data[o + c] - (1 - a) * t) / a)));
      data[o + 3] = Math.round(data[o + 3] * a);
    }
    const next = new Uint8Array(N);
    for (let p = 0; p < N; p++) next[p] = near[p] | ring[p];
    near = next;
  }
  for (let p = 0; p < N; p++) if (bg[p]) data[p * 4 + 3] = 0;
  return true;
}
function sniff(b) {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 6 && b.toString('latin1', 0, 4) === 'GIF8') return 'image/gif';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}
/* renvoie {buf, type} ou lance une erreur avec .status */
export async function serveImage(params) {
  const size = params.get('s') === 'f' ? 'f' : 't';
  const raw = String(params.get('u') || '');
  if (raw.length > 2000 || !tokenOk(raw, params.get('k'))) throw Object.assign(new Error('jeton'), { status: 403 });
  const list = raw.split(' ').map(okImageUrl);
  if (!list.length || list.some((u) => !u)) throw Object.assign(new Error('adresse'), { status: 403 });
  const key = size + ':' + raw;
  if (imgCache.has(key)) return imgCache.get(key);
  let got = null;
  for (const u of size === 't' ? list.slice(0, 2) : list) {
    try {
      const r = await fetchLimited(u, { max: 15e6, accept: 'image/avif,image/webp,image/png,image/*;q=0.8', allow: (x) => !!okImageUrl(x) });
      const type = sniff(r.buf);
      if (type) { got = { buf: r.buf, type }; break; }
    } catch { /* adresse suivante */ }
  }
  if (!got) throw Object.assign(new Error('introuvable'), { status: 502 });
  if (sharp) {
    try {
      const max = size === 't' ? 256 : 900;
      /* décodée à sa taille d'origine (au plus 2000 px) pour que le faux damier éventuel soit net, puis réduite */
      const { data, info } = await sharp(got.buf, { limitInputPixels: 60e6, failOn: 'none' }).rotate()
        .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
        .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      dropFakeChecker(data, info.width, info.height);
      const buf = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
        .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: size === 't' ? 75 : 90, alphaQuality: 100, effort: 4 }).toBuffer();
      got = { buf, type: 'image/webp' };
    } catch { if (size === 't') throw Object.assign(new Error('illisible'), { status: 502 }); }
  }
  remember(key, got);
  return got;
}
