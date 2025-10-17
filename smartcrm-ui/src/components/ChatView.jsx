// src/components/ChatView.jsx
import { useEffect, useMemo, useRef } from "react";

function fmtShort(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("es-CL", { dateStyle: "short", timeStyle: "short" });
}
function fmtDay(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("es-CL", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });
}

export default function ChatView({ messages = [], contact, loading = false }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, contact?.conversation_id]);

  const lastAt =
    contact?.lastMessageAt ??
    (messages.length ? messages[messages.length - 1]?.timestamp : null);
  const lastAtStr = fmtShort(lastAt);

  const groups = useMemo(() => {
    const map = new Map();
    for (const m of messages) {
      const key = fmtDay(m.timestamp) || "Otros";
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(m);
    }
    return Array.from(map.entries());
  }, [messages]);

  if (!contact) {
    return (
      <div className="flex-1 flex items-center justify-center text-sm text-gray-500 dark:text-gray-400">
        Selecciona una conversación para comenzar.
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-neutral-900">
      {/* HEADER */}
      <div className="h-14 border-b border-gray-200 dark:border-neutral-800 px-4 flex items-center justify-between bg-white/70 dark:bg-neutral-900/70 backdrop-blur">
        <div className="min-w-0">
          <div className="font-semibold text-[15px] truncate text-neutral-900 dark:text-neutral-100">
            {contact?.name || "Contacto"}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {contact?.phone || "—"}
          </div>
        </div>
        <div className="text-[11px] text-gray-500 dark:text-gray-400 ml-4 shrink-0">
          Última actividad: {lastAtStr}
        </div>
      </div>

      {/* MENSAJES */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 bg-neutral-50 dark:bg-neutral-950">
        {messages.length === 0 && !loading && (
          <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-10">
            No hay mensajes en esta conversación.
          </div>
        )}

        {groups.map(([day, msgs]) => (
          <div key={day} className="space-y-2">
            {/* Separador de día */}
            <div className="flex items-center my-2">
              <div className="flex-1 h-px bg-gray-200 dark:bg-neutral-800" />
              <div className="mx-3 text-[11px] uppercase tracking-wide text-gray-400 dark:text-gray-500">
                {day}
              </div>
              <div className="flex-1 h-px bg-gray-200 dark:bg-neutral-800" />
            </div>

            {/* Burbujas */}
            {msgs.map((m) => {
              const mine = !!m.from_me;
              const time = fmtShort(m.timestamp).split(", ").pop(); // hora corta

              return (
                <div
                  key={m.id}
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={[
                      "mx-2 my-1 max-w-[78%] rounded-2xl px-3.5 py-2 shadow-sm border",
                      mine
                        ? "bg-blue-50 border-blue-100 text-neutral-900 dark:bg-blue-500/20 dark:border-blue-500/30 dark:text-neutral-100"
                        : "bg-white border-gray-200 text-neutral-900 dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-100",
                    ].join(" ")}
                  >
                    <div className="whitespace-pre-wrap text-[15px] leading-relaxed">
                      {m.text || ""}
                    </div>
                    <div className="text-[11px] text-gray-400 dark:text-gray-500 text-right mt-1">
                      {time}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {loading && (
          <div className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">
            Cargando…
          </div>
        )}

        <div ref={endRef} />
      </div>
    </div>
  );
}
