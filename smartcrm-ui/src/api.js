// src/api.js

// === Base URL universal (dev + prod) =========================
// En dev: deja VITE_API_URL vacío -> usa "/api" (proxy Vite)
// En prod: define VITE_API_URL=https://tu-backend.up.railway.app
const BASE = (import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");
const API_BASE = BASE ? `${BASE}/api` : "/api";

// === Helper fetch JSON =======================================
async function j(url, init) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    // Si vas a usar cookies/credenciales entre dominios, deja esto en "include"
    // y en tu backend habilita CORS con credenciales. Si NO, cámbialo a "same-origin".
    credentials: "include",
    ...init,
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`${init?.method || "GET"} ${url} -> ${res.status} ${txt}`);
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : res.text();
}

// === Normalizadores ==========================================
function normalizeConv(raw) {
  if (!raw) return null;
  const conversation_id =
    raw.conversation_id ?? raw.id ?? raw.sid ?? raw.conversationId ?? raw.chat_id;

  const phone =
    raw.phone ?? raw.msisdn ?? raw.from ?? raw.wa_id ?? raw.number ?? "";

  const name =
    raw.name ?? raw.contact_name ?? raw.displayName ?? phone ?? "Contacto";

  return { conversation_id, name, phone, ...raw };
}

function normalizeMsg(m) {
  if (!m) return null;
  const id = m.id ?? m.sid ?? m.message_id ?? (crypto.randomUUID?.() || String(Date.now()));
  const text = m.text ?? m.body ?? m.message ?? "";
  const from_me = Boolean(m.from_me ?? m.outbound ?? m.direction === "outbound");
  const timestamp =
    m.timestamp ?? m.date ?? m.date_created ?? m.created_at ?? new Date().toISOString();
  return { id, text, from_me, timestamp, ...m };
}

// === API públicas ============================================
export async function fetchConversations() {
  const data = await j(`${API_BASE}/conversations`);
  const list = Array.isArray(data) ? data : (data?.items || []);
  return list.map(normalizeConv).filter(Boolean);
}

export async function fetchMessages(conversationId) {
  if (!conversationId) throw new Error("conversationId requerido");
  const data = await j(`${API_BASE}/conversations/${encodeURIComponent(conversationId)}/messages`);
  const list = Array.isArray(data) ? data : (data?.items || []);
  return list.map(normalizeMsg).filter(Boolean);
}

export async function sendLocal(conversationId, text) {
  if (!conversationId) throw new Error("conversationId requerido");
  if (!text || !text.trim()) throw new Error("texto vacío");

  const payload = { text: String(text) };
  const res = await j(
    `${API_BASE}/conversations/${encodeURIComponent(conversationId)}/messages`,
    { method: "POST", body: JSON.stringify(payload) }
  );

  const msg = Array.isArray(res) ? res[0] : (res?.message || res);
  return normalizeMsg(msg);
}
