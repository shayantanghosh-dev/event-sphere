'use client'

import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Send, Loader2, MessageSquare } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRelativeTime, generateInitials, cn } from '@/lib/utils'

type Party = { id: string; full_name: string; avatar_url: string | null }
type Message = Database['public']['Tables']['messages']['Row'] & { sender: Party | null }
type Conversation = Database['public']['Tables']['conversations']['Row'] & {
  customer: Party | null; vendor: Party | null; inquiries: { subject: string } | null;
  last_message: Pick<Message, 'created_at' | 'content'> | null; unread_count: number
}
interface MessagesInboxProps {
  currentUserId: string
  currentUser: { id: string; full_name?: string | null; avatar_url?: string | null } | null
  activeConversationId?: string
  basePath?: string
}

export function MessagesInbox({ currentUserId, currentUser, activeConversationId, basePath = "/messages" }: MessagesInboxProps) {
  const router = useRouter()
  const supabase = createClient()

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [convLoading, setConvLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(activeConversationId ?? null)
  const [messages, setMessages] = useState<Message[]>([])
  const [msgLoading, setMsgLoading] = useState(false)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)

  // Load conversations list
  useEffect(() => {
    fetch('/api/v1/conversations?limit=50')
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setConversations(json.data)
      })
      .finally(() => setConvLoading(false))
  }, [])

  // Load messages when active conversation changes
  useEffect(() => {
    if (!activeId) return

    fetch(`/api/v1/conversations/${activeId}/messages`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) setMessages(json.data)
      })
      .finally(() => setMsgLoading(false))
  }, [activeId])

  // Realtime subscription for new messages
  useEffect(() => {
    if (!activeId) return

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
    }

    const channel = supabase
      .channel(`messages:${activeId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${activeId}`,
        },
        async (payload) => {
          // Fetch with sender profile
          const { data: msg } = await supabase
            .from('messages')
            .select('*, sender:user_profiles!messages_sender_id_fkey (id, full_name, avatar_url)')
            .eq('id', payload.new.id)
            .single()

          if (msg) {
            setMessages((prev) => prev.some(m => m.id === msg.id) ? prev : [...prev, msg])
          }
        }
      )
      .subscribe()

    channelRef.current = channel
    return () => { supabase.removeChannel(channel) }
  }, [activeId, supabase])

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage() {
    if (!input.trim() || !activeId || sending) return

    const content = input.trim()
    setInput('')
    setSending(true)

    try {
      const res = await fetch(`/api/v1/conversations/${activeId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, type: 'text' }),
      })
      const json = await res.json()

      if (!res.ok) {
        setInput(content) // restore on failure
      }
    } finally {
      setSending(false)
    }
  }

  function selectConversation(id: string) {
    setMsgLoading(true)
    setMessages([])
    setActiveId(id)
    router.push(`${basePath}/${id}`, { scroll: false })
  }

  const activeConv = conversations.find((c) => c.id === activeId)

  function getOtherParty(conv: Conversation) {
    return conv.customer_id === currentUserId ? conv.vendor : conv.customer
  }

  return (
    <div className="flex flex-1 overflow-hidden border-t">
      {/* Sidebar */}
      <div className={cn(
        'w-full sm:w-80 border-r flex flex-col shrink-0',
        activeId ? 'hidden sm:flex' : 'flex'
      )}>
        <div className="p-4 border-b">
          <h2 className="font-semibold">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {convLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No conversations yet
            </div>
          ) : (
            conversations.map((conv) => {
              const other = getOtherParty(conv)
              const isActive = conv.id === activeId
              return (
                <button
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left',
                    isActive && 'bg-muted'
                  )}
                >
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={other?.avatar_url ?? undefined} />
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {generateInitials(other?.full_name ?? '?')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-sm truncate">
                        {other?.full_name ?? 'Unknown'}
                      </span>
                      {conv.last_message && (
                        <span className="text-xs text-muted-foreground shrink-0 ml-1">
                          {formatRelativeTime(conv.last_message.created_at)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <p className="text-xs text-muted-foreground truncate flex-1">
                        {conv.last_message?.content ?? conv.inquiries?.subject ?? 'New conversation'}
                      </p>
                      {conv.unread_count > 0 && (
                        <Badge className="h-4 min-w-4 px-1 text-[10px] bg-primary text-primary-foreground rounded-full">
                          {conv.unread_count}
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>

      {/* Message thread */}
      <div className={cn(
        'flex-1 flex flex-col',
        !activeId ? 'hidden sm:flex' : 'flex'
      )}>
        {!activeId ? (
          <div className="flex-1 flex items-center justify-center text-center p-8">
            <div>
              <MessageSquare className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">Select a conversation</p>
            </div>
          </div>
        ) : (
          <>
            {/* Thread header */}
            <div className="p-4 border-b flex items-center gap-3">
              {activeConv && (() => {
                const other = getOtherParty(activeConv)
                return (
                  <>
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={other?.avatar_url ?? undefined} />
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {generateInitials(other?.full_name ?? '?')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold text-sm">{other?.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {activeConv.inquiries?.subject}
                      </p>
                    </div>
                  </>
                )
              })()}
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {msgLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className={cn('h-10 rounded-2xl max-w-xs', i % 2 === 0 ? 'ml-auto' : '')} />
                  ))}
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center text-sm text-muted-foreground py-8">
                  No messages yet. Say hello!
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.sender_id === currentUserId
                  return (
                    <div key={msg.id} className={cn('flex gap-2 max-w-[80%]', isMine ? 'ml-auto flex-row-reverse' : '')}>
                      {!isMine && (
                        <Avatar className="h-7 w-7 shrink-0 mt-0.5">
                          <AvatarImage src={msg.sender?.avatar_url ?? undefined} />
                          <AvatarFallback className="text-[10px]">
                            {generateInitials(msg.sender?.full_name ?? '?')}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      <div>
                        <div className={cn(
                          'rounded-2xl px-3.5 py-2 text-sm',
                          isMine
                            ? 'bg-primary text-primary-foreground rounded-tr-sm'
                            : 'bg-muted rounded-tl-sm'
                        )}>
                          {msg.content}
                        </div>
                        <p className={cn(
                          'text-[10px] text-muted-foreground mt-0.5',
                          isMine ? 'text-right' : ''
                        )}>
                          {formatRelativeTime(msg.created_at)}
                          {isMine && msg.read_at && ' · Read'}
                        </p>
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t">
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      sendMessage()
                    }
                  }}
                  placeholder="Type a message..."
                  rows={1}
                  className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none min-h-[40px] max-h-32"
                  style={{ height: 'auto' }}
                  onInput={(e) => {
                    const t = e.currentTarget
                    t.style.height = 'auto'
                    t.style.height = `${Math.min(t.scrollHeight, 128)}px`
                  }}
                />
                <Button
                  size="icon"
                  onClick={sendMessage}
                  disabled={!input.trim() || sending}
                  className="h-10 w-10 shrink-0 rounded-xl"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
