/* MyPlanner : petit serveur.
   - sert les fichiers de l'app (index.html, app.js, style.css, icônes) ;
   - garde la clé API Anthropic côté serveur : le navigateur ne la voit jamais ;
   - protège l'assistant par un mot de passe (APP_PASSWORD) et des limites d'usage ;
   - cherche des images sur internet pour la bibliothèque de l'app (images.js).
   Lancer : npm install, puis npm start. Réglages : fichier .env (voir .env.example). */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { searchImages, serveImage, hasSharp, searchPosters } from './images.js';
import { PROVIDERS, providerOn, complete, readJson as readLlmJson } from './llm.js';

const here = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(here, '.env')); } catch { /* pas de .env : variables de l'hébergeur */ }

const PORT = Number(process.env.PORT) || 3000;
const PASSWORD = process.env.APP_PASSWORD || '';
const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-5';
const FALLBACKS = process.env.CLAUDE_FALLBACKS !== 'off';
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT) || 300;   // appels à Claude par jour, tous appareils confondus
const TRUST_PROXY = process.env.TRUST_PROXY === '1';          // derrière Render, Railway, Nginx… : lire X-Forwarded-For

const client = new Anthropic(); // lit ANTHROPIC_API_KEY (ou la connexion `ant auth login` en local)

/* Réglages par usage. L'effort règle la profondeur de réflexion (et donc le coût et l'attente). */
const ROUTES = {
  chat:  { effort: 'low',    max_tokens: 8000 },   // coachs : réponses courtes, il faut que ça aille vite
  dump:  { effort: 'low',    max_tokens: 16000 },  // « Raconte-moi ta journée » : tri simple
  setup: { effort: 'medium', max_tokens: 16000 },  // « Dis à Claude ce que tu veux pour 2027 »
  voice: { effort: 'low',    max_tokens: 8000 },   // assistant vocal : une phrase à transformer en actions
  coach: { effort: 'low',    max_tokens: 8000 },   // coachs : une réponse, et des actions si on leur en demande
};

/* ---------- Moteurs d'IA ----------
   Claude (payant) et des moteurs gratuits (llm.js). Claude est proposé s'il a sa clé, ou si aucun autre moteur n'est réglé
   (comme avant : la connexion `ant auth login` peut suffire en local). AI_PROVIDER choisit le moteur par défaut. */
const CLAUDE_ON = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE)
  || !Object.keys(PROVIDERS).some(providerOn);
const ENGINES = [
  ...(CLAUDE_ON ? [{ k: 'claude', n: 'Claude (Anthropic)', s: 'Claude', free: false }] : []),
  ...Object.keys(PROVIDERS).filter(providerOn).map((k) => ({ k, n: PROVIDERS[k].n, s: PROVIDERS[k].s, free: true })),
];
const DEF_ENGINE = (ENGINES.find((e) => e.k === process.env.AI_PROVIDER) || ENGINES[0] || {}).k || null;
const engineOf = (body) => (ENGINES.some((e) => e.k === body?.provider) ? body.provider : DEF_ENGINE);
/* Si le modèle décline une demande pour raison de sécurité, l'API la relance sur un modèle de secours. */
const fallback = () => (FALLBACKS ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {});

/* ---------- Formats JSON imposés à Claude (structured outputs) ---------- */
const S = (type) => ({ type });
const orNull = (schema) => ({ anyOf: [schema, S('null')] });
const obj = (props) => ({ type: 'object', properties: props, required: Object.keys(props), additionalProperties: false });
const AREAS = ['corps', 'esprit', 'argent', 'amour', 'famille', 'travail', 'evolution', 'amis'];
const SCHEMAS = {
  dump: obj({
    tasks: { type: 'array', items: obj({ title: S('string'), date: orNull(S('string')) }) },
    events: { type: 'array', items: obj({
      title: S('string'), date: S('string'), time: S('string'), allDay: S('boolean'), dur: S('integer'),
      cat: S('string'), // clé d'une catégorie de l'app (elles sont personnalisables) ou "" ; l'app vérifie
      days: { type: 'array', items: S('integer') },
    }) },
    notes: { type: 'array', items: S('string') },
    log: obj(Object.fromEntries(['water', 'pages', 'energy', 'focus', 'stress'].map((k) => [k, orNull(S('integer'))])
      .concat([['bed', orNull(S('string'))], ['wake', orNull(S('string'))]]))),
    checks: { type: 'array', items: S('string') },
  }),
  setup: obj({
    name: orNull(S('string')),
    goals: { type: 'array', items: obj({ title: S('string'), area: { type: 'string', enum: AREAS }, daily: S('boolean'), freq: { type: 'string', enum: ['jour', 'semaine', 'mois'] } }) },
    counters: { type: 'array', items: S('string') },
    supps: { type: 'array', items: S('string') },
    water: orNull(S('integer')), sleepMin: orNull(S('number')), sleepMax: orNull(S('number')), pages: orNull(S('integer')),
    wheel: obj(Object.fromEntries(AREAS.map((a) => [a, orNull(S('integer'))]))),
  }),
  /* assistant vocal : une liste d'actions. Pas de champs « null » (trop de champs facultatifs pour les sorties structurées) :
     un champ inutile vaut "" ou 0, l'app vérifie tout. */
  voice: obj({
    actions: { type: 'array', items: obj({
      type: { type: 'string', enum: ['water', 'steps', 'pages', 'sleep', 'sky', 'event', 'task', 'note', 'supp', 'habit', 'birthday', 'media', 'nav'] },
      mode: { type: 'string', enum: ['', 'add', 'set', 'remove'] },
      n: S('number'),
      unit: { type: 'string', enum: ['', 'gorgee', 'verre', 'ml', 'bouteille', 'litre'] },
      title: S('string'), date: S('string'), time: S('string'), allDay: S('boolean'), dur: S('integer'), cat: S('string'),
      bed: S('string'), wake: S('string'), v: S('integer'), id: S('string'),
      name: S('string'), last: S('string'), nick: S('string'),
      rel: { type: 'string', enum: ['', 'moi', 'famille', 'ami', 'collegue', 'autre'] },
      kind: { type: 'string', enum: ['', 'film', 'serie', 'anime', 'jeu'] },
      status: S('string'), rating: S('number'), hours: S('number'), season: S('integer'), ep: S('integer'),
      page: { type: 'string', enum: ['', 'aujourdhui', 'semaine', 'notes', 'coachs', 'objectifs', 'moi', 'anniversaires', 'loisirs', 'livres', 'recap', 'images'] },
    }) },
    reply: S('string'),
  }),
};
/* coachs : leur réponse, et les mêmes actions que l'assistant vocal (souvent aucune) */
SCHEMAS.coach = obj({ reply: S('string'), actions: SCHEMAS.voice.properties.actions });
const CONV = new Set(['coach']); // ces demandes envoient toute la conversation, pas un seul texte

/* ---------- Fichiers de l'app (liste fermée : rien d'autre n'est servi) ---------- */
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'],
  '/icon.svg': ['icon.svg', 'image/svg+xml'],
  '/icon-180.png': ['icon-180.png', 'image/png'],
  '/icon-512.png': ['icon-512.png', 'image/png'],
  '/pokemon.json': ['pokemon.json', 'application/json; charset=utf-8'], // noms des Pokémon (recherche d'images)
};
/* Dossier personnages/ : les images des thèmes (un sous-dossier par thème) et les tiennes, listées dans liste.json. Noms simples seulement. */
const PERSO_TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', json: 'application/json; charset=utf-8' };
async function persoFile(req, res, dir, raw) {
  let name;
  try { name = decodeURIComponent(raw); } catch { return send(res, 404, 'Introuvable', 'text/plain; charset=utf-8'); }
  if (dir && (!/^[\w-]{1,40}$/.test(dir) || name === 'liste.json')) return send(res, 404, 'Introuvable', 'text/plain; charset=utf-8');
  const ext = (name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  if (!/^[\w .()-]{1,100}$/.test(name) || name.startsWith('.') || !PERSO_TYPES[ext] || (ext === 'json' && name !== 'liste.json'))
    return send(res, 404, 'Introuvable', 'text/plain; charset=utf-8');
  let data;
  try { data = await fs.readFile(path.join(here, 'personnages', ...(dir ? [dir] : []), name)); }
  catch { return send(res, 404, 'Introuvable', 'text/plain; charset=utf-8'); }
  /* un SVG ouvert seul ne peut rien exécuter */
  const csp = ext === 'svg' ? { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } : {};
  res.writeHead(200, { 'content-type': PERSO_TYPES[ext], 'content-length': data.length, 'cache-control': 'no-cache', ...SECURITY, ...csp });
  res.end(req.method === 'HEAD' ? undefined : data);
}
const SECURITY = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; base-uri 'none'; frame-ancestors 'none'",
};

/* ---------- Limites ---------- */
const buckets = new Map();
function hit(key, max, windowMs) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || now > b.reset) { b = { n: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.n++;
  return b.n <= max;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k); }, 600000).unref();
let day = '', dayCount = 0;
function underDailyLimit() {
  const d = new Date().toISOString().slice(0, 10);
  if (d !== day) { day = d; dayCount = 0; }
  return ++dayCount <= DAILY_LIMIT;
}
const ipOf = (req) => (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest();
function passwordOk(req) {
  return !!PASSWORD && crypto.timingSafeEqual(hash(req.headers['x-app-password'] || ''), hash(PASSWORD));
}
/* Vérifie le mot de passe ; après 10 mauvais essais, l'adresse est bloquée 15 min, même si le suivant est bon.
   Renvoie true si une réponse d'erreur a déjà été envoyée. */
function refused(req, res) {
  const ip = ipOf(req);
  const bad = buckets.get('bad:' + ip);
  if (bad && Date.now() <= bad.reset && bad.n >= 10) { send(res, 429, { error: 'trop_essais', message: 'Trop d’essais. Réessaie dans 15 minutes.' }); return true; }
  if (!passwordOk(req)) {
    hit('bad:' + ip, 10, 15 * 60000);
    send(res, 401, { error: 'mot_de_passe', message: 'Mot de passe incorrect.' });
    return true;
  }
  return false;
}

/* ---------- Petites aides HTTP ---------- */
function send(res, status, body, type = 'application/json; charset=utf-8') {
  const data = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', ...SECURITY });
  res.end(data);
}
async function readJson(req, limit = 256 * 1024) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > limit) throw Object.assign(new Error('trop gros'), { status: 413 }); chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw Object.assign(new Error('json'), { status: 400 }); }
}
/* Traduit les erreurs de l'API en messages pour l'app (sans jamais renvoyer la clé ni le détail technique) */
function apiError(err) {
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError || err instanceof Anthropic.CredentialsError)
    return [502, 'cle_api', 'La clé API Anthropic du serveur est absente ou refusée.'];
  if (err instanceof Anthropic.PaymentRequiredError) return [502, 'credit', 'Le compte Anthropic n’a plus de crédit.'];
  if (err instanceof Anthropic.RateLimitError) return [429, 'rate_limited', 'Claude est très sollicité, réessaie dans une minute.'];
  if (err instanceof Anthropic.BadRequestError) return [502, 'requete', 'Claude a refusé la requête.'];
  if (err instanceof Anthropic.APIError) return [502, 'api', 'Claude ne répond pas pour le moment.'];
  if (err && typeof err.code === 'string' && err.status >= 400 && typeof err.message === 'string') return [err.status, err.code, err.message]; // Gemini, Groq, Mistral, Ollama (llm.js)
  return [500, 'serveur', 'Erreur du serveur.'];
}
const fail = (res, [status, code, message]) => send(res, status, { error: code, message });

/* ---------- Validation de ce qu'envoie l'app ---------- */
function cleanMessages(list) {
  if (!Array.isArray(list) || !list.length || list.length > 40) return null;
  let total = 0;
  const out = [];
  for (const m of list) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string' || !m.content.trim() || m.content.length > 30000) return null;
    total += m.content.length;
    out.push({ role: m.role, content: m.content });
  }
  if (out[0].role !== 'user' || out[out.length - 1].role !== 'user' || total > 150000) return null;
  return out;
}

/* ---------- Appels à Claude ---------- */
async function chat(req, res, body) {
  const messages = cleanMessages(body.messages);
  if (!messages) return send(res, 400, { error: 'requete', message: 'Conversation invalide.' });
  const eng = engineOf(body);
  if (eng !== 'claude') { /* moteur gratuit : la réponse arrive d'un bloc */
    try {
      const text = await complete(eng, messages);
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...SECURITY });
      return res.end(text.trim() || '…');
    } catch (err) { return send(res, err.status || 502, { error: err.code || 'api', message: err.message }); }
  }
  const r = ROUTES.chat;
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: r.max_tokens,
    output_config: { effort: r.effort },
    cache_control: { type: 'ephemeral' }, // le début de la conversation (tes données) est relu à chaque message : on le met en cache
    messages,
    ...fallback(),
  });
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no', ...SECURITY });
  };
  res.on('close', () => { if (!res.writableEnded) stream.abort(); });
  stream.on('text', (delta) => { start(); res.write(delta); });
  try {
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') { start(); res.write((msg.content.some((b) => b.type === 'text' && b.text) ? '\n\n' : '') + 'Je ne peux pas répondre à cette demande.'); }
    else if (msg.stop_reason === 'max_tokens') { start(); res.write('…'); }
    start();
    res.end();
  } catch (err) {
    if (err instanceof Anthropic.APIUserAbortError) return; // l'app a fermé la connexion
    console.error('[chat]', err?.constructor?.name, err?.status ?? '', err?.message ?? '');
    if (!started) return fail(res, apiError(err));
    res.end('\n\n(Réponse interrompue.)');
  }
}

async function json(req, res, body) {
  const kind = body.kind;
  if (!SCHEMAS[kind]) return send(res, 400, { error: 'requete', message: 'Demande invalide.' });
  const messages = CONV.has(kind) ? cleanMessages(body.messages)
    : typeof body.prompt === 'string' && body.prompt.trim() && body.prompt.length <= 60000 ? [{ role: 'user', content: body.prompt }] : null;
  if (!messages) return send(res, 400, { error: 'requete', message: 'Demande invalide.' });
  const r = ROUTES[kind], eng = engineOf(body);
  if (eng !== 'claude') {
    try {
      /* les autres moteurs suivent moins bien un format imposé : on le leur redonne à la fin de la demande */
      const last = messages.length - 1;
      const text = await complete(eng, messages.map((m, i) => (i === last ? { ...m, content: `${m.content}\n\nRéponds uniquement avec un objet JSON valide qui suit ce schéma (JSON Schema) :\n${JSON.stringify(SCHEMAS[kind])}` } : m)), SCHEMAS[kind]);
      const data = readLlmJson(text);
      if (!data || typeof data !== 'object') return send(res, 502, { error: 'format', message: 'Réponse de l’IA illisible : réessaie.' });
      return send(res, 200, { data });
    } catch (err) { return send(res, err.status || 502, { error: err.code || 'api', message: err.message }); }
  }
  try {
    const msg = await client.beta.messages.create({
      model: MODEL,
      max_tokens: r.max_tokens,
      output_config: { effort: r.effort, format: { type: 'json_schema', schema: SCHEMAS[kind] } },
      messages,
      ...fallback(),
    });
    if (msg.stop_reason === 'refusal') return send(res, 422, { error: 'refus', message: 'Claude n’a pas voulu traiter ce texte.' });
    if (msg.stop_reason === 'max_tokens') return send(res, 502, { error: 'trop_long', message: 'Le texte est trop long pour être rangé en une fois.' });
    const text = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
    let data;
    try { data = JSON.parse(text); } catch { return send(res, 502, { error: 'format', message: 'Réponse de Claude illisible.' }); }
    send(res, 200, { data });
  } catch (err) {
    console.error(`[${kind}]`, err?.constructor?.name, err?.status ?? '', err?.message ?? '');
    fail(res, apiError(err));
  }
}

/* ---------- Recherche d'images ----------
   Avec APP_PASSWORD, seuls ceux qui ont le mot de passe peuvent chercher. Sans mot de passe, la recherche est ouverte
   (pratique sur ton ordinateur ; en ligne, règle APP_PASSWORD). Le relais des images, lui, n'accepte que des adresses
   signées par une recherche : il ne peut pas servir à télécharger autre chose. */
async function imgSearch(req, res) {
  if (PASSWORD && refused(req, res)) return;
  if (!hit('imgq:' + ipOf(req), 40, 10 * 60000)) return send(res, 429, { error: 'rate_limited', message: 'Beaucoup de recherches d’un coup : attends quelques minutes.' });
  const q = (new URL(req.url, 'http://x').searchParams.get('q') || '').trim();
  if (!q || q.length > 60) return send(res, 400, { error: 'requete', message: 'Recherche invalide.' });
  send(res, 200, await searchImages(q, here));
}
/* affiches de films, séries, animés et jeux vidéo (Wikipédia), pour la page Loisirs */
async function posterSearch(req, res) {
  if (PASSWORD && refused(req, res)) return;
  if (!hit('imgq:' + ipOf(req), 40, 10 * 60000)) return send(res, 429, { error: 'rate_limited', message: 'Beaucoup de recherches d’un coup : attends quelques minutes.' });
  const u = new URL(req.url, 'http://x').searchParams, q = (u.get('q') || '').trim(), t = u.get('t') || '';
  if (!q || q.length > 80) return send(res, 400, { error: 'requete', message: 'Recherche invalide.' });
  try { send(res, 200, { results: await searchPosters(q, t) }); }
  catch { send(res, 502, { error: 'wikipedia', message: 'Wikipédia ne répond pas pour le moment : réessaie dans quelques minutes.' }); }
}
async function imgGet(req, res) {
  if (!hit('imgg:' + ipOf(req), 2000, 10 * 60000)) return send(res, 429, { error: 'rate_limited' });
  try {
    const { buf, type } = await serveImage(new URL(req.url, 'http://x').searchParams);
    res.writeHead(200, { 'content-type': type, 'content-length': buf.length, 'cache-control': 'private, max-age=86400', ...SECURITY, 'content-security-policy': "default-src 'none'; sandbox" });
    res.end(req.method === 'HEAD' ? undefined : buf);
  } catch (err) {
    send(res, err?.status || 502, { error: 'image' });
  }
}

/* ---------- Routeur ---------- */
async function api(req, res, route) {
  if (route === '/api/status' && req.method === 'GET')
    return send(res, 200, { app: 'myplanner', ai: !!PASSWORD && ENGINES.length > 0, img: true, imgPass: !!PASSWORD,
      engines: ENGINES.map(({ k, n, s, free }) => ({ k, n, s, free })), engine: DEF_ENGINE });
  if (route === '/api/img/search' && req.method === 'GET') return imgSearch(req, res);
  if (route === '/api/img/poster' && req.method === 'GET') return posterSearch(req, res);
  if (route === '/api/img/get' && (req.method === 'GET' || req.method === 'HEAD')) return imgGet(req, res);
  if (req.method !== 'POST') return send(res, 405, { error: 'methode' });
  if (!PASSWORD) return send(res, 503, { error: 'desactive', message: 'Assistant désactivé : APP_PASSWORD n’est pas réglé sur le serveur.' });
  if (refused(req, res)) return;
  const ip = ipOf(req);
  if (route === '/api/check') return send(res, 200, { ok: true });
  if (route !== '/api/chat' && route !== '/api/json') return send(res, 404, { error: 'introuvable' });
  if (!hit('ai:' + ip, 40, 10 * 60000)) return send(res, 429, { error: 'rate_limited', message: 'Beaucoup de demandes d’un coup : attends quelques minutes.' });
  if (!underDailyLimit()) return send(res, 429, { error: 'limite_jour', message: 'Limite d’utilisation du jour atteinte.' });
  const body = await readJson(req);
  return route === '/api/chat' ? chat(req, res, body) : json(req, res, body);
}

const server = http.createServer(async (req, res) => {
  try {
    const route = new URL(req.url, 'http://x').pathname;
    if (route.startsWith('/api/')) return await api(req, res, route);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Méthode non autorisée', 'text/plain; charset=utf-8');
    const perso = route.match(/^\/personnages\/(?:([\w-]{1,40})\/)?([^/]{1,300})$/);
    if (perso) return await persoFile(req, res, perso[1], perso[2]);
    const f = FILES[route];
    if (!f) return send(res, 404, 'Introuvable', 'text/plain; charset=utf-8');
    const data = await fs.readFile(path.join(here, f[0]));
    res.writeHead(200, { 'content-type': f[1], 'content-length': data.length, 'cache-control': 'no-cache', ...SECURITY });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (err) {
    if (res.headersSent) return res.end();
    if (err?.status) return send(res, err.status, { error: 'requete' });
    console.error('[serveur]', err);
    send(res, 500, { error: 'serveur' });
  }
});
server.listen(PORT, () => {
  console.log(`MyPlanner : http://localhost:${PORT}`);
  console.log(!PASSWORD ? 'Assistant IA désactivé : règle APP_PASSWORD dans .env pour l’activer.'
    : `Assistant IA activé : ${ENGINES.map((e) => e.k === 'claude' ? `Claude (${MODEL})` : `${e.s} (${PROVIDERS[e.k].model()})`).join(', ')}${ENGINES.length > 1 ? ` ; par défaut : ${ENGINES.find((e) => e.k === DEF_ENGINE).s}` : ''}.`);
  console.log(`Recherche d’images : ${PASSWORD ? 'protégée par le mot de passe' : 'ouverte (pas de APP_PASSWORD)'}${hasSharp() ? '' : ', sans réduction des images (sharp absent : lance npm install)'}.`);
});
