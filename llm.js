/* MyPlanner : les autres moteurs d'IA que Claude (gratuits pour la plupart).
   Chacun s'allume avec sa clé dans .env ; les clés restent sur le serveur, le navigateur ne les voit jamais.
   - Gemini (Google) : clé gratuite sur https://aistudio.google.com (GEMINI_API_KEY)
   - Groq (modèles Llama) : clé gratuite sur https://console.groq.com (GROQ_API_KEY)
   - Mistral : clé gratuite (offre « Experiment ») sur https://console.mistral.ai (MISTRAL_API_KEY)
   - Ollama : une IA qui tourne sur ton ordinateur, sans clé ni compte (OLLAMA_MODEL, ex. llama3.2) */

export const PROVIDERS = {
  gemini: {
    n: 'Gemini (Google)', s: 'Gemini', key: 'GEMINI_API_KEY',
    /* Flash-Lite : le quota gratuit le plus large de Gemini (Flash est bien plus limité par jour) */
    model: () => process.env.GEMINI_MODEL || 'gemini-flash-lite-latest',
  },
  groq: {
    n: 'Groq (Llama)', s: 'Llama', key: 'GROQ_API_KEY',
    model: () => process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    base: 'https://api.groq.com/openai/v1',
  },
  mistral: {
    n: 'Mistral', s: 'Mistral', key: 'MISTRAL_API_KEY',
    model: () => process.env.MISTRAL_MODEL || 'mistral-small-latest',
    base: 'https://api.mistral.ai/v1',
  },
  ollama: {
    n: 'Ollama (sur ton ordinateur)', s: 'Ollama', key: 'OLLAMA_MODEL',
    model: () => process.env.OLLAMA_MODEL,
  },
};
export const providerOn = (k) => !!(PROVIDERS[k] && process.env[PROVIDERS[k].key]);

const err = (status, code, message) => Object.assign(new Error(message), { status, code });
const TIMEOUT = 90000;

/* Erreur HTTP d'un moteur → message pour l'app (jamais la clé ni le détail technique) */
async function httpFail(p, r) {
  let detail = '';
  try { detail = (await r.text()).slice(0, 300); } catch { /* rien */ }
  console.error(`[${p.s}]`, r.status, detail.replace(/\s+/g, ' '));
  if (r.status === 401 || r.status === 403) return err(502, 'cle_api', `La clé ${p.s} du serveur est absente ou refusée.`);
  if (r.status === 429 && /per ?day|perday|daily|quota/i.test(detail) && !/per ?minute|perminute/i.test(detail))
    return err(429, 'quota', `Le quota gratuit de ${p.s} est épuisé pour aujourd’hui. Il revient demain${p.s === 'Gemini' ? ' (vers 9 h en Belgique)' : ''} ; en attendant, l’app comprend les demandes simples sans IA.`);
  if (r.status === 429) return err(429, 'rate_limited', `${p.s} reçoit trop de demandes d’un coup (limite gratuite par minute) : réessaie dans une minute.`);
  if (r.status === 404) return err(502, 'modele', `Le modèle ${p.model()} est introuvable chez ${p.s} : change-le dans .env.`);
  /* 500, 503… : le service est débordé (ça arrive souvent avec les offres gratuites, et ça passe vite) */
  if (r.status >= 500) return err(503, 'surcharge', `${p.s} est débordé en ce moment (trop de monde l’utilise en même temps) : réessaie dans quelques secondes.`);
  return err(502, 'api', `${p.s} ne répond pas pour le moment.`);
}
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
/* Gemini : un modèle, et si le service rejette le format JSON imposé, une 2e demande « JSON simple » */
async function geminiOnce(p, key, model, body, schema) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  try { return await post(p, url, { 'x-goog-api-key': key }, body); }
  catch (e) {
    if (!schema || e.code !== 'api') throw e;
    return post(p, url, { 'x-goog-api-key': key }, { ...body, generationConfig: { responseMimeType: 'application/json' } });
  }
}
/* Débordé : on réessaie une fois le même modèle, puis le modèle de secours (GEMINI_FALLBACK, « off » pour aucun).
   Si le secours échoue aussi (quota du jour, modèle absent…), on garde le message « débordé » : c'est lui qui explique. */
async function gemini(p, key, body, schema) {
  const main = p.model(), fb = String(process.env.GEMINI_FALLBACK ?? 'gemini-flash-latest').trim();
  const models = [main, ...(fb && fb !== 'off' ? fb.split(',').map((s) => s.trim()).filter((s) => s && s !== main) : [])];
  let first = null;
  for (let i = 0; i < models.length; i++) {
    for (let t = 0; t < (i === 0 ? 2 : 1); t++) {
      if (t) await sleep(1500);
      try {
        const j = await geminiOnce(p, key, models[i], body, schema);
        if (i) console.log(`[Gemini] ${main} débordé : réponse donnée par ${models[i]}.`);
        return j;
      } catch (e) {
        if (i === 0 && e.code !== 'surcharge') throw e;
        if (!first) first = e;
        if (i > 0 && e.code !== 'surcharge') break;
      }
    }
  }
  throw first;
}
async function post(p, url, headers, body) {
  let r;
  try {
    r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT) });
  } catch (e) {
    console.error(`[${p.s}]`, e?.name, e?.message);
    throw err(502, 'api', p === PROVIDERS.ollama ? 'Ollama ne répond pas : est-il lancé sur ce même ordinateur ?' : `${p.s} ne répond pas pour le moment.`);
  }
  if (!r.ok) throw await httpFail(p, r);
  try { return await r.json(); } catch { throw err(502, 'format', `Réponse de ${p.s} illisible.`); }
}

/* Envoie une conversation ({role:'user'|'assistant', content}) et renvoie le texte de la réponse.
   Avec un schéma JSON, le moteur doit répondre en JSON (chacun à sa façon). */
export async function complete(k, messages, schema) {
  const p = PROVIDERS[k];
  if (!providerOn(k)) throw err(503, 'desactive', 'Ce moteur d’IA n’est pas réglé sur le serveur.');
  const key = process.env[p.key];
  if (k === 'gemini') {
    const body = {
      contents: messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      ...(schema ? { generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema } } : {}),
    };
    const j = await gemini(p, key, body, schema);
    const c = j?.candidates?.[0];
    if (!c || c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') throw err(422, 'refus', 'Gemini n’a pas voulu traiter ce texte.');
    return (c.content?.parts || []).map((x) => x.text || '').join('');
  }
  if (k === 'ollama') {
    const base = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
    const j = await post(p, base + '/api/chat', {}, { model: p.model(), messages, stream: false, ...(schema ? { format: schema } : {}) });
    return j?.message?.content || '';
  }
  /* Groq et Mistral parlent le même langage (format « chat completions ») */
  const j = await post(p, p.base + '/chat/completions', { authorization: 'Bearer ' + key }, {
    model: p.model(), messages, temperature: schema ? 0.2 : 0.7, ...(schema ? { response_format: { type: 'json_object' } } : {}),
  });
  return j?.choices?.[0]?.message?.content || '';
}

/* Lit le JSON d'une réponse (certains moteurs l'entourent de ```json … ```) */
export function readJson(text) {
  const t = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(t); } catch { /* on cherche l'objet dans le texte */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch { /* illisible */ } }
  return null;
}
