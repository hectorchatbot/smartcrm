// src/components/MessageInput.jsx
import { useEffect, useRef, useState } from "react";

export default function MessageInput({ onSend, disabled = false }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const taRef = useRef(null);

  // Autoresize del textarea
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 200) + "px"; // máx 200px
  }, [text]);

  async function handleSend() {
    const value = text.trim();
    if (!value || sending || disabled) return;
    try {
      setSending(true);
      setError("");
      await onSend?.(value);
      setText(""); // limpiar si salió bien
    } catch (e) {
      setError(String(e?.message || e || "Error al enviar"));
    } finally {
      setSending(false);
    }
  }

  function onKeyDown(e) {
    // Enter = enviar
    if (e.key === "Enter") {
      // Permitir salto de línea con Shift o Ctrl/Cmd
      if (e.shiftKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="border-t p-2">
      {error && (
        <div className="text-xs text-red-600 mb-2 px-2">{error}</div>
      )}
      <div className="flex items-end gap-2">
        <textarea
          ref={taRef}
          value={text}
          disabled={disabled || sending}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Escribir mensaje…"
          className="flex-1 resize-none rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-blue-200 disabled:opacity-60"
          rows={1}
          spellCheck={true}
        />
        <button
          onClick={handleSend}
          disabled={disabled || sending || !text.trim()}
          className="rounded-lg px-4 py-2 bg-blue-600 text-white text-sm font-medium disabled:opacity-60 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
          title={sending ? "Enviando…" : "Enviar"}
        >
          {sending ? "Enviando…" : "Enviar"}
        </button>
      </div>
      <div className="mt-1 text-[11px] text-gray-400 px-1">
        Enter = enviar • Shift/Ctrl+Enter = salto de línea
      </div>
    </div>
  );
}
