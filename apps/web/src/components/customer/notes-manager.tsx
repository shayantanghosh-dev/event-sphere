'use client'

import { useState } from 'react'
import { Plus, Trash2, Loader2, Pin, PinOff } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatRelativeTime } from '@/lib/utils'

interface Note {
  id: string
  title: string | null
  content: string
  tags: string[]
  is_pinned: boolean
  created_at: string
  updated_at: string
}

interface Props {
  eventId: string
  notes: Note[]
}

const COLORS = [
  { value: 'default', label: 'Default', class: 'bg-card' },
  { value: 'yellow', label: 'Yellow', class: 'bg-yellow-50 dark:bg-yellow-950/30' },
  { value: 'blue', label: 'Blue', class: 'bg-blue-50 dark:bg-blue-950/30' },
  { value: 'green', label: 'Green', class: 'bg-emerald-50 dark:bg-emerald-950/30' },
  { value: 'pink', label: 'Pink', class: 'bg-pink-50 dark:bg-pink-950/30' },
]

function colorClass(color: string): string {
  return COLORS.find(c => c.value === color)?.class ?? 'bg-card'
}

export function NotesManager({ eventId, notes: initialNotes }: Props) {
  const [notes, setNotes] = useState(initialNotes)
  const [showForm, setShowForm] = useState(false)
  const [editNote, setEditNote] = useState<Note | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [color, setColor] = useState('default')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function openNew() {
    setEditNote(null)
    setTitle('')
    setContent('')
    setColor('default')
    setShowForm(true)
  }

  function openEdit(note: Note) {
    setEditNote(note)
    setTitle(note.title ?? '')
    setContent(note.content)
    setColor((note.tags.find(t => t.startsWith('color:'))?.slice(6) ?? 'default'))
    setShowForm(true)
  }

  async function save() {
    if (!content.trim()) { toast.error('Content is required'); return }
    setSaving(true)
    try {
      const url = editNote
        ? `/api/v1/events/${eventId}/notes/${editNote.id}`
        : `/api/v1/events/${eventId}/notes`
      const method = editNote ? 'PATCH' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title || null, content, color }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) { toast.error('Failed to save'); return }

      if (editNote) {
        setNotes(prev => prev.map(n => n.id === editNote.id ? json.data : n))
        toast.success('Updated')
      } else {
        setNotes(prev => [json.data, ...prev])
        toast.success('Note added')
      }
      setShowForm(false)
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  async function togglePin(note: Note) {
    const res = await fetch(`/api/v1/events/${eventId}/notes/${note.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_pinned: !note.is_pinned }),
    })
    if (res.ok) {
      setNotes(prev =>
        prev
          .map(n => n.id === note.id ? { ...n, is_pinned: !n.is_pinned } : n)
          .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
      )
    }
  }

  async function deleteNote(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/v1/events/${eventId}/notes/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setNotes(prev => prev.filter(n => n.id !== id))
        toast.success('Deleted')
      }
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={openNew} variant="outline" className="w-full">
        <Plus className="h-4 w-4 mr-2" />New note
      </Button>

      {notes.length === 0 && (
        <div className="text-center py-12 text-muted-foreground text-sm">
          No notes yet. Jot down ideas, vendor contacts, or anything relevant.
        </div>
      )}

      <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
        {notes.map(note => (
          <div
            key={note.id}
            className={`break-inside-avoid rounded-xl border p-4 ${colorClass((note.tags.find(t => t.startsWith('color:'))?.slice(6) ?? 'default'))} cursor-pointer hover:shadow-sm transition-shadow`}
            onClick={() => openEdit(note)}
            onKeyDown={e => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openEdit(note) } }}
            tabIndex={0}
            aria-label={`Edit note ${note.title ?? ""}`}
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex-1 min-w-0">
                {note.title && <p className="font-semibold text-sm mb-1 truncate">{note.title}</p>}
                <p className="text-sm whitespace-pre-wrap line-clamp-6">{note.content}</p>
              </div>
              <div className="flex gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                <button aria-label={note.is_pinned ? "Unpin note" : "Pin note"} onClick={() => togglePin(note)} className="p-1 rounded hover:bg-black/5">
                  {note.is_pinned ? <Pin className="h-3.5 w-3.5 text-primary" /> : <PinOff className="h-3.5 w-3.5 text-muted-foreground" />}
                </button>
                <button
                  aria-label="Delete note" onClick={() => deleteNote(note.id)}
                  disabled={deletingId === note.id}
                  className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                >
                  {deletingId === note.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">{formatRelativeTime(note.updated_at)}</p>
          </div>
        ))}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editNote ? 'Edit note' : 'New note'}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Label>Title (optional)</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Note title..." />
            </div>
            <div>
              <Label>Content *</Label>
              <Textarea rows={5} value={content} onChange={e => setContent(e.target.value)} placeholder="Write your note here..." />
            </div>
            <div>
              <Label>Color</Label>
              <div className="flex gap-2 mt-1">
                {COLORS.map(c => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setColor(c.value)}
                    className={`w-7 h-7 rounded-full border-2 ${c.class} ${color === c.value ? 'border-primary' : 'border-border'}`}
                    aria-label={c.label}
                    aria-pressed={color === c.value}
                    title={c.label}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
              <Button onClick={save} disabled={saving} className="flex-1">
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
