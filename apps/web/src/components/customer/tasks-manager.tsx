'use client'

import { useState } from 'react'
import { Plus, Trash2, Loader2, CheckCircle2, Circle, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

interface Task {
  id: string
  title: string
  description: string | null
  status: 'todo' | 'in_progress' | 'done' | 'skipped'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  due_date: string | null
  category: string | null
  display_order: number
}

interface Props {
  eventId: string
  tasks: Task[]
}

const PRIORITY_COLORS = {
  low: 'bg-muted-foreground',
  medium: 'bg-blue-500',
  high: 'bg-amber-500',
  urgent: 'bg-red-500',
}

const STATUS_ORDER = ['todo', 'in_progress', 'done', 'skipped'] as const

export function TasksManager({ eventId, tasks: initialTasks }: Props) {
  const [tasks, setTasks] = useState(initialTasks)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium' as Task['priority'], due_date: '', category: '' })
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const todo = tasks.filter(t => t.status === 'todo')
  const inProgress = tasks.filter(t => t.status === 'in_progress')
  const done = tasks.filter(t => t.status === 'done')
  const donePct = tasks.length > 0 ? Math.round((done.length / tasks.length) * 100) : 0

  async function addTask() {
    if (!form.title.trim()) { toast.error('Title is required'); return }
    setSaving(true)
    try {
      const res = await fetch(`/api/v1/events/${eventId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          description: form.description || undefined,
          priority: form.priority,
          due_date: form.due_date || undefined,
          category: form.category || undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) { toast.error('Failed to add task'); return }
      setTasks(prev => [...prev, json.data])
      setForm({ title: '', description: '', priority: 'medium', due_date: '', category: '' })
      setShowForm(false)
      toast.success('Task added')
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  async function cycleStatus(task: Task) {
    const nextMap: Record<Task['status'], Task['status']> = {
      todo: 'in_progress',
      in_progress: 'done',
      done: 'todo',
      skipped: 'todo',
    }
    const newStatus = nextMap[task.status]
    setUpdatingId(task.id)
    try {
      const res = await fetch(`/api/v1/events/${eventId}/tasks/${task.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (res.ok) {
        setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t))
      }
    } finally {
      setUpdatingId(null)
    }
  }

  async function deleteTask(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/v1/events/${eventId}/tasks/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setTasks(prev => prev.filter(t => t.id !== id))
        toast.success('Deleted')
      }
    } finally {
      setDeletingId(null)
    }
  }

  function TaskRow({ task }: { task: Task }) {
    return (
      <div className={cn('bg-card border rounded-lg p-3 flex items-center gap-3', task.status === 'done' && 'opacity-60')}>
        <button
          onClick={() => cycleStatus(task)}
          disabled={updatingId === task.id}
          className="shrink-0"
        >
          {updatingId === task.id ? (
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          ) : task.status === 'done' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          ) : task.status === 'in_progress' ? (
            <Clock className="h-5 w-5 text-blue-500" />
          ) : (
            <Circle className="h-5 w-5 text-muted-foreground" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className={cn('w-1.5 h-1.5 rounded-full shrink-0', PRIORITY_COLORS[task.priority])} />
            <span className={cn('text-sm', task.status === 'done' && 'line-through')}>{task.title}</span>
            {task.category && <Badge variant="secondary" className="text-xs">{task.category}</Badge>}
          </div>
          {task.due_date && (
            <p className="text-xs text-muted-foreground mt-0.5">
              Due {new Date(task.due_date).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-destructive shrink-0"
          onClick={() => deleteTask(task.id)}
          disabled={deletingId === task.id}
        >
          {deletingId === task.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {tasks.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${donePct}%` }} />
          </div>
          <span className="text-sm text-muted-foreground whitespace-nowrap">{done.length}/{tasks.length} done</span>
        </div>
      )}

      {tasks.length === 0 && (
        <div className="text-center py-12 border-2 border-dashed rounded-2xl">
          <p className="text-sm text-muted-foreground mb-4">No tasks yet. Add your planning checklist.</p>
          <Button onClick={() => setShowForm(true)}><Plus className="h-4 w-4 mr-2" />Add first task</Button>
        </div>
      )}

      {[{ label: 'To do', items: todo }, { label: 'In progress', items: inProgress }, { label: 'Done', items: done }].map(group => (
        group.items.length > 0 && (
          <section key={group.label}>
            <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{group.label} ({group.items.length})</h2>
            <div className="space-y-2">
              {group.items.map(task => <TaskRow key={task.id} task={task} />)}
            </div>
          </section>
        )
      ))}

      {tasks.length > 0 && (
        <Button variant="outline" onClick={() => setShowForm(true)} className="w-full">
          <Plus className="h-4 w-4 mr-2" />Add task
        </Button>
      )}

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add task</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div>
              <Label>Title *</Label>
              <Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Book the venue" />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea rows={2} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Priority</Label>
                <select
                  value={form.priority}
                  onChange={e => setForm(p => ({ ...p, priority: e.target.value as 'low' | 'medium' | 'high' | 'urgent' }))}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <Label>Due date</Label>
                <Input type="date" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Category</Label>
              <Input value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} placeholder="e.g. Venue, Food..." />
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1">Cancel</Button>
              <Button onClick={addTask} disabled={saving} className="flex-1">
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Add
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
