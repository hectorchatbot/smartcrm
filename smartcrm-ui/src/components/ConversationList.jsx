// src/components/ConversationList.jsx
export default function ConversationList({ items, activeId, onSelect, onSearchChange }) {
  // Ordenar: más reciente primero (si no hay fecha, va al final)
  const sortedItems = (items || []).slice().sort((a, b) => {
    const ta = a?.lastMessageAt ? Date.parse(a.lastMessageAt) : 0;
    const tb = b?.lastMessageAt ? Date.parse(b.lastMessageAt) : 0;
    return tb - ta;
  });

  return (
    <div className="w-full h-full flex flex-col">
      {/* BUSCADOR */}
      <div className="p-3">
        <input
          onChange={(e) => onSearchChange?.(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border outline-none"
          placeholder="Buscar por nombre o teléfono..."
        />
      </div>

      {/* LISTA */}
      <div className="flex-1 overflow-y-auto">
        {sortedItems.map((c) => {
          const dt = c?.lastMessageAt ? new Date(c.lastMessageAt) : null;
          const dateStr = dt
            ? dt.toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })
            : '—';

          return (
            <button
              key={c.conversation_id}
              onClick={() => onSelect?.(c)}
              className={`w-full text-left px-4 py-3 border-b hover:bg-gray-50 ${
                activeId === c.conversation_id ? 'bg-gray-100' : ''
              }`}
            >
              {/* Nombre */}
              <div className="font-medium">{c?.name || 'Sin nombre'}</div>

              {/* Teléfono */}
              {!!c?.phone && <div className="text-sm text-gray-500">{c.phone}</div>}

              {/* Preview último mensaje (si existe) */}
              {!!c?.lastMessageText && (
                <div className="text-xs text-gray-400 truncate">{c.lastMessageText}</div>
              )}

              {/* Fecha último mensaje (o guion si no hay) */}
              <div className="text-xs text-gray-400">{dateStr}</div>
            </button>
          );
        })}

        {sortedItems.length === 0 && (
          <div className="p-4 text-sm text-gray-500">Sin resultados…</div>
        )}
      </div>
    </div>
  );
}
