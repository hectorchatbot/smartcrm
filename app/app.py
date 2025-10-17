# -*- coding: utf-8 -*-
# app.py — Mini CRM Chat con simulador de entrantes

from flask import Flask, jsonify, request
from flask_cors import CORS
from datetime import datetime, timezone
import time

app = Flask(__name__)
CORS(app)

# ------------------------------------------------------------------
# Datos en memoria (demo). En producción, usa DB/Redis.
# ------------------------------------------------------------------
CONVS = [
    {"conversation_id": "c1", "name": "Juan Pérez", "phone": "+56911111111", "unread_count": 0},
    {"conversation_id": "c2", "name": "María",       "phone": "+56922222222", "unread_count": 0},
]
MSGS = {
    "c1": [
        {"id": "m1", "text": "Hola, ¿cotización?", "from_me": False, "timestamp": "2025-10-16T11:00:00Z"}
    ],
    "c2": []
}

# ------------------------------------------------------------------
# Helpers
# ------------------------------------------------------------------
def now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")

def get_conv(cid: str) -> dict:
    """Busca o crea conversación."""
    for c in CONVS:
        if c["conversation_id"] == cid:
            # asegura campo unread_count
            if "unread_count" not in c:
                c["unread_count"] = 0
            return c
    conv = {"conversation_id": cid, "name": cid, "phone": "", "unread_count": 0}
    CONVS.append(conv)
    return conv

def last_message_info(cid: str):
    """Devuelve (timestamp_iso, text, from_me) del último mensaje; o (None, None, None) si no hay."""
    msgs = MSGS.get(cid, [])
    if not msgs:
        return None, None, None
    # ISO UTC ordena correcto como string
    m = max(msgs, key=lambda m: m.get("timestamp", ""))
    return m.get("timestamp"), m.get("text", ""), m.get("from_me", None)

def next_message_id(cid: str) -> str:
    return f"m{len(MSGS.get(cid, [])) + 1}"

def bump_metadata_after_message(cid: str, from_me: bool):
    """
    Actualiza unread_count y asegura que la conversación exista.
      - Entrante (from_me=False): incrementa unread_count.
      - Saliente (from_me=True): no altera unread_count.
    """
    conv = get_conv(cid)
    if not from_me:
        conv["unread_count"] = int(conv.get("unread_count", 0)) + 1

def enrich_conv(c: dict) -> dict:
    """Agrega lastMessageAt / lastMessageText a la conversación sin mutar MSGS."""
    ts, txt, _ = last_message_info(c["conversation_id"])
    return {
        **c,
        "lastMessageAt": ts,
        "lastMessageText": txt or ""
    }

def sorted_conversations_desc(enriched_list):
    """Ordena desc por lastMessageAt (vacíos al final)."""
    def key_fn(item):
        ts = item.get("lastMessageAt")
        return ts or ""
    return sorted(enriched_list, key=key_fn, reverse=True)

# ------------------------------------------------------------------
# Endpoints utilitarios
# ------------------------------------------------------------------
@app.get("/health")
def health():
    return jsonify({"ok": True, "version": "SIMULADOR-CON-RUTAS ✅"})

@app.get("/debug/routes")
def debug_routes():
    routes = sorted([str(r) for r in app.url_map.iter_rules()])
    return jsonify({"routes": routes})

# ------------------------------------------------------------------
# Conversaciones
# ------------------------------------------------------------------
@app.get("/conversations")
def list_conversations():
    enriched = [enrich_conv(c) for c in CONVS]
    ordered = sorted_conversations_desc(enriched)
    return jsonify(ordered)

@app.post("/conversations/<cid>/mark_read")
def mark_read(cid):
    """Marca como leída una conversación (pone unread_count=0)."""
    conv = get_conv(cid)
    conv["unread_count"] = 0
    return jsonify({"ok": True, "conversation_id": cid, "unread_count": conv["unread_count"]})

# ------------------------------------------------------------------
# Mensajes
# ------------------------------------------------------------------
@app.get("/conversations/<cid>/messages")
def list_messages(cid):
    return jsonify(MSGS.get(cid, []))

@app.post("/conversations/<cid>/messages")
def send_message(cid):
    """Envío SALIENTE (from_me=True) desde el operador/CRM. Body JSON: { "text": "..." }"""
    data = request.get_json(force=True) or {}
    text = (data.get("text") or "").strip()
    if not text:
        return jsonify({"error": "text requerido"}), 400

    get_conv(cid)
    MSGS.setdefault(cid, [])

    msg = {
        "id": next_message_id(cid),
        "text": text,
        "from_me": True,
        "timestamp": now_iso(),
    }
    MSGS[cid].append(msg)

    bump_metadata_after_message(cid, from_me=True)
    return jsonify(msg)

# ------------------------------------------------------------------
# Simulador de ENTRANTES (cliente escribiendo)
# ------------------------------------------------------------------
@app.route("/simulate/incoming", methods=["GET", "POST"])
def simulate_incoming():
    """
    Simula mensajes ENTRANTES (from_me=False).
    GET:  /simulate/incoming?cid=c1&text=Hola
    POST: {"cid":"c1","text":"Hola","times":1,"interval_ms":0}
    """
    try:
        if request.method == "GET":
            cid = (request.args.get("cid") or "").strip()
            text = (request.args.get("text") or "Mensaje de prueba (GET)").strip()
            if not cid:
                return jsonify({"ok": False, "error": "Falta cid"}), 400
            msg = _append_incoming(cid, text)
            return jsonify({"ok": True, "message": msg})

        data = request.get_json(force=True, silent=True) or {}
        cid = (data.get("cid") or "").strip()
        text = (data.get("text") or "Mensaje de prueba").strip()
        times = int(data.get("times", 1))
        interval_ms = int(data.get("interval_ms", 0))

        if not cid:
            return jsonify({"ok": False, "error": "Falta cid"}), 400

        out = []
        for i in range(max(1, times)):
            msg = _append_incoming(cid, text)
            out.append(msg)
            if interval_ms > 0 and i < times - 1:
                time.sleep(interval_ms / 1000.0)

        return jsonify({"ok": True, "messages": out})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

def _append_incoming(cid: str, text: str) -> dict:
    """Crea un mensaje ENTRANTE y actualiza metadatos (suma no leídos)."""
    get_conv(cid)
    MSGS.setdefault(cid, [])

    msg = {
        "id": next_message_id(cid),
        "text": text,
        "from_me": False,
        "timestamp": now_iso(),
    }
    MSGS[cid].append(msg)

    bump_metadata_after_message(cid, from_me=False)
    return msg

# --- Simular mensaje entrante (cliente) ---
@app.post("/simulate/incoming")
def simulate_incoming():
    from datetime import datetime, timezone
    data = request.get_json(force=True) or {}

    # Acepta 'conversation_id' o 'cid'
    cid  = (data.get("conversation_id") or data.get("cid") or "").strip()
    text = (data.get("text") or "").strip()
    if not cid or not text:
        return jsonify({"ok": False, "error": "Falta cid o text"}), 400

    msg = {
        "id": f"m{len(MSGS.get(cid, [])) + 1}",
        "text": text,
        "from_me": False,
        "timestamp": datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00","Z"),
    }
    MSGS.setdefault(cid, []).append(msg)

    if not any(c["conversation_id"] == cid for c in CONVS):
        CONVS.append({"conversation_id": cid, "name": cid, "phone": ""})

    return jsonify({"ok": True, "message": msg})


# ------------------------------------------------------------------
# Main (único)
# ------------------------------------------------------------------
if __name__ == "__main__":
    print("=== RUTAS DISPONIBLES ===")
    for r in app.url_map.iter_rules():
        print(r)
    app.run(host="0.0.0.0", port=5000, debug=True)
