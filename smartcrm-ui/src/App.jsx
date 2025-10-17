import { useEffect, useMemo, useState } from 'react'
import { fetchConversations, fetchMessages, sendLocal } from './api'
import ConversationList from './components/ConversationList'
import ChatView from './components/ChatView'
import MessageInput from './components/MessageInput'

function App() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [allConversations, setAllConversations] = useState([])
  const [filter, setFilter] = useState('')
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])

  // Cargar conversaciones
  useEffect(() => {
    let mounted = true
    async function load() {
      setLoading(true); setError('')
      try {
        const data = await fetchConversations()
        if (!mounted) return
        setAllConversations(data)
        if (!active && data.length > 0) setActive(data[0])
      } catch (e) {
        setError(String(e?.message || e))
      } finally {
        setLoading(false)
      }
    }
    load()
    const id = setInterval(load, 6000)
    return () => { mounted = false; clearInterval(id) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cargar mensajes de la conversación activa
  useEffect(() => {
    if (!active) { setMessages([]); return }
    let mounted = true
    async function loadMsgs() {
      try {
        const data = await fetchMessages(active.conversation_id)
        if (!mounted) return
        setMessages(data)
      } catch (e) {
        console.error(e)
      }
    }
    loadMsgs()
    const id = setInterval(loadMsgs, 4000)
    return () => { mounted = false; clearInterval(id) }
  }, [active?.conversation_id])

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return allConversations
    return allConversations.filter(c =>
      (c.name || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q)
    )
  }, [filter, allConversations])

  return (
    <div className="h-screen w-screen bg-white">
      <div className="h-14 border-b flex items-center px-4 justify-between">
        <div className="font-semibold">SmartCRM · Panel</div>
        <div className="text-sm text-gray-500">{loading ? 'Actualizando…' : 'Listo'}</div>
      </div>

      {error && <div className="px-4 py-2 text-sm text-red-600 border-b">{error}</div>}

      <div className="h-[calc(100vh-3.5rem)] grid grid-cols-1 md:grid-cols-3">
        <div className="md:border-r md:col-span-1">
          <ConversationList
            items={filtered}
            activeId={active?.conversation_id}
            onSelect={setActive}
            onSearchChange={setFilter}
          />
        </div>

        <div className="md:col-span-2 flex flex-col">
          <ChatView messages={messages} contact={active} />
          <MessageInput
            disabled={!active}
            onSend={async (t) => {
              if (!active) return
              await sendLocal(active.conversation_id, t)
              const data = await fetchMessages(active.conversation_id)
              setMessages(data)
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default App
