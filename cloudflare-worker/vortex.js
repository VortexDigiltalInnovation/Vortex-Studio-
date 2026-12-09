/**
 * Vortex Study — backend AI protetto + sincronizzazione dei dati (Cloudflare Worker) · v18.8
 *
 * Endpoint
 *   GET  /health              pubblico, minimo: { ok, service, version }
 *   POST /v1/chat/completions autenticato: catena di provider con fallback
 *   GET  /v1/diag             autenticato: stato di ogni provider (?ping=0 per non interrogarli)
 *   GET  /v1/sync/<id>        autenticato: scarica lo stato cifrato { rev, updatedAt, data } (404 se vuoto)
 *   PUT  /v1/sync/<id>        autenticato: { baseRev, data }; 409 se nel frattempo un altro dispositivo ha scritto
 *   DELETE /v1/sync/<id>      autenticato (18.10): elimina i dati cifrati di quel profilo (usato da «Elimina profilo» e «Cambia nome/password»)
 *   Il server vede solo dati CIFRATI dal browser (AES-GCM): non conosce lezioni né preferenze. Serve il binding D1 "DB".
 *
 * Segreti (wrangler secret put ...)
 *   VORTEX_ACCESS_TOKEN   token dell'app; per ruotarlo metti due token separati da virgola, poi togli il vecchio
 *   GEMINI_API_KEY        (opzionale) provider "gemini"
 *   OPENAI_API_KEY        (opzionale) provider "openai": qualsiasi servizio compatibile OpenAI (OpenRouter, Groq, OpenAI, ...)
 *   OPENROUTER_API_KEY    (opzionale, 18.11) se manca OPENAI_API_KEY il provider "openai" usa OpenRouter con questa chiave (modello OPENROUTER_MODEL, default openrouter/free)
 * Variabili (wrangler.toml)
 *   ALLOWED_ORIGIN        origine HTTPS esatta dell'app; più origini separate da virgola. Con "*" o vuota il backend è APERTO a ogni sito.
 *   PROVIDERS             ordine di preferenza, default "gemini,openai,workersai". Si usano solo quelli configurati.
 *   GEMINI_MODEL (18.11: se non risponde si provano i modelli di riserva), OPENAI_BASE_URL, OPENAI_MODEL, OPENAI_VISION ("1" se il modello legge immagini), WORKERS_AI_MODEL
 *   (nessun limite di richieste al minuto: RATE_LIMIT_PER_MIN non viene più letta)
 *   MAX_BODY_BYTES (default 8000000), UPSTREAM_TIMEOUT_MS (default 25000)
 * Binding (opzionale): [ai] binding = "AI"  → provider "workersai" (solo testo)
 * Binding per la sincronizzazione: [[d1_databases]] binding = "DB" (le tabelle si creano da sole alla prima richiesta)
 */
export const VERSION = "18.17";
const KNOWN = ["gemini", "openai", "workersai"];
// 18.12: limiti pratici tolti (token e chiamate AI) — valori molto alti, solo protezione da abusi estremi
const MAX_MESSAGES = 200, MAX_TEXT_CHARS = 500000, MAX_IMAGES = 20, MAX_OUT_TOKENS = 65536;   // 18.17: tetto in uscita alzato al massimo dei modelli Gemini; ogni provider è poi limitato al proprio massimo reale (vedi sotto)

const num = (v, d) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; };
// 18.9: tollerante agli errori di battitura più comuni: barra finale o percorso («https://x.github.io/») e maiuscole non fanno più fallire il confronto
const normOrigin = s => { s = String(s).trim(); if (s === "*") return s; try { return new URL(s).origin.toLowerCase(); } catch (e) { return s.replace(/\/+$/, "").toLowerCase(); } };
const originsOf = env => String(env.ALLOWED_ORIGIN || "*").split(",").map(normOrigin).filter(Boolean);
const isOpen = env => originsOf(env).includes("*");

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const list = originsOf(env);
  return {
    "Access-Control-Allow-Origin": list.includes("*") ? "*" : (list.includes(normOrigin(origin)) ? origin : "null"),
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Expose-Headers": "X-Vortex-Provider,X-Request-Id,Retry-After",
    "Vary": "Origin"
  };
}

// Confronto in tempo costante: si confrontano gli hash SHA-256, quindi anche la lunghezza non trapela.
async function sha(s) { return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))); }
export async function matchToken(header, env) {
  const m = /^Bearer (.+)$/.exec(header || "");
  const tokens = String(env.VORTEX_ACCESS_TOKEN || "").split(",").map(s => s.trim()).filter(Boolean);
  if (!m || !tokens.length) return -1;
  const got = await sha(m[1]);
  let found = -1;
  for (let i = 0; i < tokens.length; i++) {
    const exp = await sha(tokens[i]);
    let diff = 0; for (let j = 0; j < 32; j++) diff |= got[j] ^ exp[j];
    if (diff === 0 && found < 0) found = i;
  }
  return found;
}

// Limite di richieste (memoria dell'isolate: protegge da abusi banali, non è un contatore globale).
const hits = new Map();
export function rateLimit(key, limit, now = Date.now()) {
  const arr = (hits.get(key) || []).filter(t => now - t < 60000);
  if (arr.length >= limit) { hits.set(key, arr); return Math.max(1, Math.ceil((60000 - (now - arr[0])) / 1000)); }
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < 60000)) hits.delete(k);
  return 0;
}
export const _resetRate = () => hits.clear();

const secretsOf = env => [env.GEMINI_API_KEY, env.OPENAI_API_KEY, env.OPENROUTER_API_KEY, ...String(env.VORTEX_ACCESS_TOKEN || "").split(",")].map(s => String(s || "").trim()).filter(s => s.length > 5);
const redact = (text, env) => secretsOf(env).reduce((t, s) => t.split(s).join("[segreto]"), String(text || "")).slice(0, 300);

class UpstreamError extends Error { constructor(status, message) { super(message); this.status = status; } }

function configured(env) {
  const have = { gemini: !!env.GEMINI_API_KEY, openai: !!(env.OPENAI_API_KEY || env.OPENROUTER_API_KEY), workersai: !!(env.AI && typeof env.AI.run === "function") };
  const order = String(env.PROVIDERS || "gemini,openai,workersai").split(",").map(s => s.trim().toLowerCase()).filter(p => KNOWN.includes(p));
  return { have, order: [...new Set(order)].filter(p => have[p]) };
}
const supportsImages = (p, env) => p === "gemini" || (p === "openai" && String(env.OPENAI_VISION || "") === "1");

// 18.16: ogni richiesta ai provider rispetta il tempo massimo complessivo (env.CHAIN_UNTIL, impostato da runChain): prima più provider da 90 s l'uno arrivavano a 200+ secondi.
async function timedFetch(url, init, env) {
  const left = env.CHAIN_UNTIL ? env.CHAIN_UNTIL - Date.now() : Infinity;
  if (left < 2000) throw new UpstreamError(504, "tempo massimo della richiesta esaurito");
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), Math.min(num(env.UPSTREAM_TIMEOUT_MS, 90000), left));
  try { return await fetch(url, { ...init, signal: ctl.signal }); }
  catch (e) { throw new UpstreamError(e && e.name === "AbortError" ? 504 : 502, e && e.name === "AbortError" ? "timeout del provider" : "provider non raggiungibile"); }
  finally { clearTimeout(t); }
}
const partsOf = c => Array.isArray(c) ? c : [{ type: "text", text: String(c ?? "") }];
const textOf = c => partsOf(c).map(p => p.text || "").join("\n");

// 18.11: catena di modelli. I Gemini 2.5 non sono più disponibili ai nuovi utenti ("no longer available"):
// si prova GEMINI_MODEL (se impostato), poi i modelli di riserva, passando al successivo solo se il modello non esiste o la quota è finita.
const GEMINI_FALLBACKS = ["gemini-2.5-flash", "gemini-3.6-flash", "gemini-flash-latest", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"];
// 18.15: anche 500/502/503/504/529 («high demand», modello sovraccarico) passano al modello Gemini successivo: prima il 503 fermava tutta la catena
// e, con una foto da leggere (solo Gemini la legge), la lezione falliva anche se gemini-flash-latest o i -lite rispondevano.
const geminiNext = (status, msg) => [404, 403, 429, 500, 502, 503, 504, 529].includes(status) || /high demand|overloaded|unavailable|try again later/i.test(msg) || (status === 400 && /model/i.test(msg) && /not found|not supported|no longer|deprecat/i.test(msg)) || (status === 400 && /output.?token|max.?token/i.test(msg));
const deadGemini = new Map();   // 18.16: un modello che risponde 404 non si riprova per 30 minuti
async function callGemini(req, env) {
  const chain = [...new Set([env.GEMINI_MODEL, ...GEMINI_FALLBACKS].map(m => String(m || "").replace(/^models\//, "").trim()).filter(m => /^gemini-[a-z0-9.\-]+$/i.test(m)))];
  const sys = req.messages.filter(m => m.role === "system").map(m => textOf(m.content)).join("\n\n");
  const contents = req.messages.filter(m => m.role !== "system").map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: partsOf(m.content).map(p => {
      if (p.type === "image_url" && typeof p.image_url?.url === "string") {
        const mm = p.image_url.url.match(/^data:([^;]+);base64,(.+)$/);
        return mm ? { inlineData: { mimeType: mm[1], data: mm[2] } } : { text: "[immagine non valida]" };
      }
      return { text: p.text || "" };
    })
  }));
  const generationConfig = { temperature: req.temperature, maxOutputTokens: req.maxTokens };
  if (req.json) generationConfig.responseMimeType = "application/json";
  const payload = JSON.stringify({ contents, generationConfig, ...(sys ? { systemInstruction: { parts: [{ text: sys }] } } : {}) });
  let last = null;
  for (const model of chain) {
    if ((deadGemini.get(model) || 0) > Date.now()) { last = last || new UpstreamError(404, `modello non disponibile [${model}]`); continue; }
    const r = await timedFetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY }, body: /^gemini-2\.5-flash/.test(model) ? JSON.stringify({ ...JSON.parse(payload), generationConfig: { ...generationConfig, thinkingConfig: { thinkingBudget: 0 } } }) : payload
    }, env);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = d?.error?.message || `Gemini (${r.status})`;
      if (r.status === 404) deadGemini.set(model, Date.now() + 30 * 60000);
      last = new UpstreamError(r.status, `${msg} [${model}]`);
      if (geminiNext(r.status, msg)) continue;
      throw last;
    }
    const text = (d?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || "").join("");
    if (!text) { const c0 = d?.candidates?.[0]; last = new UpstreamError(502, `risposta vuota [${model}: ${c0?.finishReason || d?.promptFeedback?.blockReason || "nessun candidato"}]`); continue; }   // 18.13: risposta vuota (es. token esauriti dal ragionamento) → prova il modello successivo
    return { text, model };
  }
  throw last || new UpstreamError(502, "nessun modello Gemini disponibile");
}

async function callOpenAI(req, env) {
  // 18.11: senza OPENAI_API_KEY ma con OPENROUTER_API_KEY si usa OpenRouter (stessa API). Il JSON è chiesto nel prompt: i modelli gratuiti non sempre supportano response_format.
  const viaOpenRouter = !env.OPENAI_API_KEY && !!env.OPENROUTER_API_KEY;
  const key = env.OPENAI_API_KEY || env.OPENROUTER_API_KEY;
  const base = String(env.OPENAI_BASE_URL || (viaOpenRouter ? "https://openrouter.ai/api/v1" : "https://api.openai.com/v1")).replace(/\/+$/, "");
  const model = env.OPENAI_MODEL || (viaOpenRouter ? (env.OPENROUTER_MODEL || "openrouter/free") : "gpt-4o-mini");
  // 18.17: max_tokens fino a 16384 (limite di gpt-4o-mini); se il modello scelto ne accetta meno (400) si riprova senza il tetto, con il massimo del modello.
  const send = withMax => timedFetch(base + "/chat/completions", {
    method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key },
    body: JSON.stringify({ model, messages: req.messages, temperature: req.temperature, ...(withMax ? { max_tokens: Math.min(req.maxTokens, num(env.OPENAI_MAX_TOKENS, 16384)) } : {}), ...(req.json && !viaOpenRouter ? { response_format: { type: "json_object" } } : {}) })
  }, env);
  let r = await send(true);
  let d = await r.json().catch(() => ({}));
  if (!r.ok && r.status === 400 && /max.?tokens|maximum|context length|too large|too many/i.test(String(d?.error?.message || ""))) { r = await send(false); d = await r.json().catch(() => ({})); }
  if (!r.ok) throw new UpstreamError(r.status, d?.error?.message || `Provider OpenAI-compatibile (${r.status})`);
  const text = d?.choices?.[0]?.message?.content || "";
  if (!text) throw new UpstreamError(502, "risposta vuota");
  return { text, model };
}

// 18.15: llama-3.1-8b-instruct è stato dismesso da Cloudflare il 30/05/2026 (e aveva solo ~8k token di contesto: troppo poco per una lezione).
// Si prova WORKERS_AI_MODEL (se impostato), poi Gemma 4 26B (256k di contesto) e Llama 3.3 70B fast; si passa al successivo se il modello non esiste più.
const WORKERS_AI_MODELS = ["@cf/google/gemma-4-26b-a4b-it", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"];
const workersNext = msg => /deprecat|not found|no such model|unknown model|not available|5028|no longer/i.test(String(msg || ""));
const workersText = d => typeof d === "string" ? d : (d?.response || d?.result?.response || d?.choices?.[0]?.message?.content || d?.choices?.[0]?.text || "");
async function callWorkersAI(req, env) {
  const chain = [...new Set([env.WORKERS_AI_MODEL, ...WORKERS_AI_MODELS].map(m => String(m || "").trim()).filter(m => /^@(cf|hf)\//.test(m)))];
  const messages = req.messages.map(m => ({ role: m.role === "assistant" || m.role === "system" ? m.role : "user", content: textOf(m.content) }));
  let last = null;
  for (const model of chain) {
    try {
      const left = env.CHAIN_UNTIL ? env.CHAIN_UNTIL - Date.now() : 90000;
      if (left < 2000) throw new UpstreamError(504, "tempo massimo della richiesta esaurito");
      let tm; const d = await Promise.race([env.AI.run(model, { messages, temperature: req.temperature, max_tokens: Math.min(req.maxTokens, num(env.WORKERS_AI_MAX_TOKENS, 16384)) }), new Promise((_, rej) => { tm = setTimeout(() => rej(new Error("timeout del provider")), left); })]).finally(() => clearTimeout(tm));
      const text = String(workersText(d) || "").trim();
      if (!text) { last = new UpstreamError(502, `risposta vuota [${model}]`); continue; }
      return { text, model };
    } catch (e) {
      const msg = e && e.message || "errore";
      last = new UpstreamError(502, `Workers AI: ${msg} [${model}]`);
      if (workersNext(msg)) continue;
      throw last;
    }
  }
  throw last || new UpstreamError(502, "nessun modello Workers AI disponibile");
}
const CALL = { gemini: callGemini, openai: callOpenAI, workersai: callWorkersAI };

// Prova i provider in ordine: passa al successivo su timeout, rete, 4xx/5xx del provider.
// 18.16: tempo massimo complessivo (CHAIN_DEADLINE_MS, predefinito 90 s; PROVIDER_CAP_MS, 50 s per provider) e controllo del JSON: una risposta troncata o non JSON passa al provider successivo
// (prima il primo provider che rispondeva 200 vinceva anche con la lezione tagliata a metà → «Lezione AI incompleta»; e la catena poteva durare oltre 200 s).
const jsonOk = t => { try { JSON.parse(String(t || "").replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, "").trim()); return true; } catch { return false; } };
export async function runChain(req, env) {
  const { order } = configured(env);
  const hasImages = req.images > 0;
  const attempts = [];
  const until = Date.now() + num(env.CHAIN_DEADLINE_MS, 90000);
  for (const p of order) {
    if (hasImages && !supportsImages(p, env)) { attempts.push({ provider: p, skipped: "non legge immagini" }); continue; }
    if (until - Date.now() < 4000) { attempts.push({ provider: p, skipped: "tempo esaurito" }); continue; }
    const t0 = Date.now();
    const e2 = Object.create(env); e2.CHAIN_UNTIL = Math.min(until, t0 + num(env.PROVIDER_CAP_MS, 50000));   // un solo provider che si blocca non consuma tutto il tempo
    try { const out = await CALL[p](req, e2); if (req.json && !jsonOk(out.text)) throw new UpstreamError(502, "risposta non JSON o troncata"); return { ...out, provider: p, attempts }; }
    catch (e) { attempts.push({ provider: p, status: e.status || 500, ms: Date.now() - t0, error: redact(e.message, env) }); }
  }
  return { failed: true, attempts };
}

function parseRequest(body) {
  const messages = Array.isArray(body?.messages) ? body.messages.filter(m => m && typeof m === "object") : [];
  if (!messages.length) return { error: "Nessun messaggio" };
  if (messages.length > MAX_MESSAGES) return { error: `Troppi messaggi (max ${MAX_MESSAGES})` };
  let chars = 0, images = 0;
  for (const m of messages) for (const p of partsOf(m.content)) { chars += String(p.text || "").length; if (p.type === "image_url") images++; }
  if (chars > MAX_TEXT_CHARS) return { error: `Testo troppo lungo (max ${MAX_TEXT_CHARS} caratteri)` };
  if (images > MAX_IMAGES) return { error: `Troppe immagini (max ${MAX_IMAGES})` };
  const t = Number(body.temperature);
  return { messages, images, json: body.response_format?.type === "json_object",
    temperature: Number.isFinite(t) ? Math.min(1.5, Math.max(0, t)) : 0.35,
    maxTokens: Math.min(MAX_OUT_TOKENS, num(body.max_tokens, MAX_OUT_TOKENS)) };
}

// ---------------------------------------------------------------------------
// Sincronizzazione: un solo documento cifrato per "id" (hash del codice personale, calcolato dal browser).
// D1 (SQLite) è coerente in lettura/scrittura, a differenza di KV: serve per non perdere modifiche tra dispositivi.
// ---------------------------------------------------------------------------
const MAX_SYNC_BYTES = 6000000, CHUNK = 800000;
let schemaReady = false;
async function ensureSchema(db) {
  if (schemaReady) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS sync_doc (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, updated INTEGER NOT NULL, chunks INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS sync_chunk (id TEXT NOT NULL, rev INTEGER NOT NULL, n INTEGER NOT NULL, body TEXT NOT NULL, PRIMARY KEY (id, rev, n))")
  ]);
  schemaReady = true;
}
export const _resetSchema = () => { schemaReady = false; };
const validSyncId = id => /^[a-f0-9]{32}$/.test(id);

export async function syncGet(db, id) {
  await ensureSchema(db);
  const doc = await db.prepare("SELECT rev, updated, chunks FROM sync_doc WHERE id = ?").bind(id).first();
  if (!doc) return null;
  const { results } = await db.prepare("SELECT body FROM sync_chunk WHERE id = ? AND rev = ? ORDER BY n").bind(id, doc.rev).all();
  if (results.length !== doc.chunks) return { corrupt: true };
  return { rev: doc.rev, updatedAt: doc.updated, data: results.map(r => r.body).join("") };
}

// 18.10: elimina tutto ciò che il server conserva per quel profilo (testo cifrato). Idempotente: se non c'era nulla risponde comunque ok.
export async function syncDelete(db, id) {
  await ensureSchema(db);
  const had = await db.prepare("SELECT rev FROM sync_doc WHERE id = ?").bind(id).first();
  await db.prepare("DELETE FROM sync_chunk WHERE id = ?").bind(id).run();
  await db.prepare("DELETE FROM sync_doc WHERE id = ?").bind(id).run();
  return { ok: true, deleted: !!had };
}

// baseRev = revisione su cui il client ha costruito la modifica (0 = primo salvataggio). Se non coincide: conflitto.
export async function syncPut(db, id, baseRev, data, now = Date.now()) {
  await ensureSchema(db);
  const pieces = []; for (let i = 0; i < data.length; i += CHUNK) pieces.push(data.slice(i, i + CHUNK));
  if (!pieces.length) pieces.push("");
  const rev = baseRev + 1;
  const cur = await db.prepare("SELECT rev FROM sync_doc WHERE id = ?").bind(id).first();
  if ((cur ? cur.rev : 0) !== baseRev) return { conflict: true, rev: cur ? cur.rev : 0 };
  await db.batch(pieces.map((body, n) => db.prepare("INSERT OR REPLACE INTO sync_chunk (id, rev, n, body) VALUES (?, ?, ?, ?)").bind(id, rev, n, body)));
  // Passaggio atomico: vale solo se nessun altro ha scritto nel frattempo.
  const r = baseRev === 0
    ? await db.prepare("INSERT INTO sync_doc (id, rev, updated, chunks) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING").bind(id, rev, now, pieces.length).run()
    : await db.prepare("UPDATE sync_doc SET rev = ?, updated = ?, chunks = ? WHERE id = ? AND rev = ?").bind(rev, now, pieces.length, id, baseRev).run();
  const changed = r && r.meta ? r.meta.changes : 0;
  if (changed !== 1) {
    await db.prepare("DELETE FROM sync_chunk WHERE id = ? AND rev = ?").bind(id, rev).run();
    const now2 = await db.prepare("SELECT rev FROM sync_doc WHERE id = ?").bind(id).first();
    return { conflict: true, rev: now2 ? now2.rev : 0 };
  }
  await db.prepare("DELETE FROM sync_chunk WHERE id = ? AND rev < ?").bind(id, rev).run();
  return { ok: true, rev, updatedAt: now };
}

export default {
  async fetch(request, env) {
    const id = crypto.randomUUID().slice(0, 8);
    const headers = { ...corsHeaders(request, env), "X-Request-Id": id };
    const reply = (obj, status = 200, extra = {}) => Response.json(obj, { status, headers: { ...headers, ...extra } });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const origin = request.headers.get("Origin") || "";
    if (origin && !isOpen(env) && !originsOf(env).includes(normOrigin(origin))) return reply({ error: { message: "Origine non autorizzata" } }, 403);
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") return reply({ ok: true, service: "Vortex Study AI", version: VERSION });

    const syncM = /^\/v1\/sync\/([^/]+)$/.exec(url.pathname);
    const isSync = !!syncM && (request.method === "GET" || request.method === "PUT" || request.method === "DELETE");
    const isChat = url.pathname === "/v1/chat/completions" && request.method === "POST";
    const isDiag = url.pathname === "/v1/diag" && request.method === "GET";
    const isPhotos = url.pathname === "/v1/photos" && request.method === "GET";
    const isWiki = url.pathname === "/v1/wiki" && request.method === "GET";
    if (!isChat && !isDiag && !isSync && !isPhotos && !isWiki) return reply({ error: { message: "Endpoint non trovato" } }, 404);

    // 18.12: le FOTO non richiedono il token (non apre nulla di costoso: solo la chiave gratuita Pixabay, con safesearch e limite per IP). Così l'app non contiene alcun segreto
    // e funziona su ogni dispositivo senza configurazione. Servono però l'origine dell'app (già controllata sopra) e, in assenza di "*", la presenza dell'intestazione Origin.
    // Il token dell'AI e della sincronizzazione NON deve mai stare nel codice dell'app: è pubblico e chiunque potrebbe consumare Gemini/OpenRouter a tuo nome.
    if ((isPhotos || isWiki) && !origin && !isOpen(env)) return reply({ error: { message: "Disponibile solo dall'app" } }, 403);
    const tokenIdx = (isPhotos || isWiki) ? 0 : await matchToken(request.headers.get("Authorization"), env);
    if (tokenIdx < 0) return reply({ error: { message: "Accesso non autorizzato" } }, 401);
    // nessun limite di richieste al minuto (rimosso su richiesta)


    // 18.12 — foto per le lezioni (senza token, vedi sopra): la chiave Pixabay sta qui (segreto PIXABAY_API_KEY; accettato anche il nome PIZZABAY_API_KEY) e non nel telefono.
    // Il Worker interroga Pixabay con safesearch e restituisce solo i campi che servono. Pixabay chiede di tenere i risultati in cache 24 ore.
    if (isPhotos) {
      const key = String(env.PIXABAY_API_KEY || env.PIZZABAY_API_KEY || "").trim();
      if (!key) return reply({ error: { message: "Chiave Pixabay non impostata sul server (segreto PIXABAY_API_KEY)" } }, 503);
      const q = String(url.searchParams.get("q") || "").trim().slice(0, 90);
      if (q.length < 2) return reply({ error: { message: "Parola di ricerca mancante" } }, 400);
      try {
        const api = "https://pixabay.com/api/?key=" + encodeURIComponent(key) + "&q=" + encodeURIComponent(q) + "&lang=it&image_type=photo&safesearch=true&per_page=15&orientation=horizontal";
        const r = await fetch(api, { cf: { cacheTtl: 86400, cacheEverything: true } });
        if (!r.ok) return reply({ error: { message: "Pixabay ha risposto " + r.status } }, r.status === 429 ? 429 : 502);
        const j = await r.json();
        const hits = (j.hits || []).map(h => ({ id: h.id, webformatURL: h.webformatURL, webformatWidth: h.webformatWidth, webformatHeight: h.webformatHeight, tags: h.tags, user: h.user, pageURL: h.pageURL }));
        return reply({ hits }, 200, { "Cache-Control": "private, max-age=3600" });
      } catch (e) { return reply({ error: { message: "Pixabay non raggiungibile" } }, 502); }
    }

    // 42.9s — WIKIPEDIA tramite il Worker. Dal 2026 Wikimedia limita per indirizzo IP le richieste anonime dei browser e, oltre il limite, risponde 429 SENZA intestazioni CORS:
    // il browser lo mostra come «richiesta rifiutata». Dal Worker le richieste escono con un User-Agent identificabile e il risultato resta in cache un'ora.
    // Solo it/en.wikipedia.org e solo due forme: ricerca action=query e riassunto REST. Nessun token (come le foto): non apre nulla di costoso.
    if (isWiki) {
      const host = String(url.searchParams.get("host") || "");
      if (!/^(it|en)\.wikipedia\.org$/.test(host)) return reply({ error: { message: "Sito non ammesso" } }, 400);
      const kind = url.searchParams.get("kind") === "rest" ? "rest" : "api";
      let target;
      if (kind === "rest") {
        const title = String(url.searchParams.get("title") || "").trim();
        if (!title || title.length > 200) return reply({ error: { message: "Titolo mancante" } }, 400);
        target = "https://" + host + "/api/rest_v1/page/summary/" + encodeURIComponent(title);
      } else {
        // si ripassa la query così com'è (le barre | restano barre), tolti i parametri del Worker
        const qs = url.search.replace(/^\?/, "").split("&").filter(x => x && !/^(host|kind|origin)=/.test(x)).join("&");
        if (!/(^|&)action=query(&|$)/.test(qs) || qs.length > 1500) return reply({ error: { message: "Richiesta non ammessa" } }, 400);
        target = "https://" + host + "/w/api.php?" + qs;
      }
      try {
        const r = await fetch(target, { headers: { "User-Agent": "VortexStudy/42 (app scolastica personale; foto per le lezioni)", "Api-User-Agent": "VortexStudy/42 (app scolastica personale)", "Accept": "application/json" }, cf: { cacheTtl: 3600, cacheEverything: true } });
        const body = await r.text();
        return new Response(body, { status: r.status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      } catch (e) { return reply({ error: { message: "Wikipedia non raggiungibile" } }, 502); }
    }

    if (isSync) {
      if (!env.DB || typeof env.DB.prepare !== "function") return reply({ error: { message: "Sincronizzazione non attiva sul server (manca il database D1 \"DB\")" } }, 503);
      const sid = syncM[1];
      if (!validSyncId(sid)) return reply({ error: { message: "Codice di sincronizzazione non valido" } }, 400);
      try {
        if (request.method === "DELETE") return reply(await syncDelete(env.DB, sid));
        if (request.method === "GET") {
          const doc = await syncGet(env.DB, sid);
          if (!doc) return reply({ error: { message: "Nessun dato salvato" } }, 404);
          if (doc.corrupt) return reply({ error: { message: "Dati sul server incompleti: riprova tra poco" } }, 503);
          return reply(doc);
        }
        const declared2 = Number(request.headers.get("Content-Length") || 0);
        if (declared2 > MAX_SYNC_BYTES + 1000) return reply({ error: { message: "Dati troppo grandi per la sincronizzazione" } }, 413);
        const raw = await request.text();
        if (raw.length > MAX_SYNC_BYTES + 1000) return reply({ error: { message: "Dati troppo grandi per la sincronizzazione" } }, 413);
        let body; try { body = JSON.parse(raw); } catch { return reply({ error: { message: "Richiesta non valida (JSON)" } }, 400); }
        if (!Number.isInteger(body.baseRev) || body.baseRev < 0 || typeof body.data !== "string") return reply({ error: { message: "Richiesta non valida" } }, 400);
        if (body.data.length > MAX_SYNC_BYTES) return reply({ error: { message: "Dati troppo grandi per la sincronizzazione" } }, 413);
        const out = await syncPut(env.DB, sid, body.baseRev, body.data);
        if (out.conflict) return reply({ error: { message: "Un altro dispositivo ha salvato nel frattempo" }, rev: out.rev }, 409);
        return reply(out);
      } catch (e) { return reply({ error: { message: "Errore del database di sincronizzazione" } }, 500); }
    }

    const { have, order } = configured(env);

    if (isDiag) {
      const ping = url.searchParams.get("ping") !== "0";
      const providers = [];
      for (const p of KNOWN) {
        const row = { provider: p, configured: have[p], inOrder: order.includes(p), images: have[p] && supportsImages(p, env) };
        if (ping && have[p]) {
          const t0 = Date.now();
          try { await CALL[p]({ messages: [{ role: "user", content: "Rispondi solo: ok" }], temperature: 0, maxTokens: 512, json: false, images: 0 }, env); row.ok = true; }
          catch (e) { row.ok = false; row.status = e.status || 500; row.error = redact(e.message, env); }
          row.ms = Date.now() - t0;
        }
        providers.push(row);
      }
      return reply({ ok: true, version: VERSION, order, providers,
        security: { originRestricted: !isOpen(env), tokens: String(env.VORTEX_ACCESS_TOKEN || "").split(",").filter(s => s.trim()).length, rateLimitPerMin: null },
        limits: { maxMessages: MAX_MESSAGES, maxTextChars: MAX_TEXT_CHARS, maxImages: MAX_IMAGES, maxBodyBytes: num(env.MAX_BODY_BYTES, 8000000) } });
    }

    if (!order.length) return reply({ error: { message: "Nessun provider AI configurato sul server" } }, 503);
    const declared = Number(request.headers.get("Content-Length") || 0);
    if (declared > num(env.MAX_BODY_BYTES, 8000000)) return reply({ error: { message: "Richiesta troppo grande" } }, 413);
    let body;
    try {
      const raw = await request.text();
      if (raw.length > num(env.MAX_BODY_BYTES, 8000000)) return reply({ error: { message: "Richiesta troppo grande" } }, 413);
      body = JSON.parse(raw);
    } catch { return reply({ error: { message: "Richiesta non valida (JSON)" } }, 400); }
    const req = parseRequest(body);
    if (req.error) return reply({ error: { message: req.error } }, 400);

    const out = await runChain(req, env);
    if (out.failed) {
      const only = out.attempts.filter(a => !a.skipped);
      const msg = only.length ? "Nessun provider ha risposto" : "Nessun provider adatto a questa richiesta (immagini?)";
      return reply({ error: { message: msg, attempts: out.attempts } }, only.length ? 502 : 422);
    }
    return reply({ choices: [{ message: { role: "assistant", content: out.text } }], provider: out.provider, model: out.model, fallback: out.attempts.length > 0 ? out.attempts : undefined },
      200, { "X-Vortex-Provider": out.provider });
  }
};
