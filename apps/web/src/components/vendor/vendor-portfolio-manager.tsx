'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Upload, Trash2, Loader2, Star, StarOff, Film } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

interface PortfolioItem {
  id: string
  media_url: string
  media_type: 'image' | 'video'
  title: string | null
  description: string | null
  event_type: string | null
  is_featured: boolean
  display_order: number
}

interface Props {
  items: PortfolioItem[]
}

const EVENT_TYPES = ['Wedding', 'Engagement', 'Birthday', 'Corporate', 'Anniversary', 'Reception', 'Mehendi', 'Sangeet', 'Other']

export function VendorPortfolioManager({ items: initialItems }: Props) {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState(initialItems)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editItem, setEditItem] = useState<PortfolioItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editEventType, setEditEventType] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    if (!files.length) return
    setUploading(true)
    setUploadProgress(0)

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if(process.env.NEXT_PUBLIC_EVENT_SPHERE_BACKEND==='atlas'&&(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2*1024*1024)){toast.error('Choose a JPEG, PNG or WebP image up to 2 MB');continue}
      try {
        // 1. Get signed upload URL
        const urlRes = await fetch('/api/v1/vendor/portfolio/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file_name: file.name, content_type: file.type }),
        })
        const urlJson = await urlRes.json()
        if (!urlRes.ok || !urlJson.success) {
          toast.error(`Failed to prepare upload for ${file.name}`)
          continue
        }

        // 2. Upload to the configured media endpoint
        const uploadRes = await fetch(urlJson.signed_url, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        })
        if (!uploadRes.ok) {
          toast.error(`Upload failed for ${file.name}`)
          continue
        }

        // 3. Save portfolio record
        const mediaType = file.type.startsWith('video/') ? 'video' : 'image'
        const saveRes = await fetch('/api/v1/vendor/portfolio', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            media_url: urlJson.public_url,
            media_type: mediaType,
          }),
        })
        const saveJson = await saveRes.json()
        if (saveRes.ok && saveJson.success) {
          setItems(prev => [...prev, saveJson.data])
        }
      } catch {
        toast.error(`Error uploading ${file.name}`)
      }
      setUploadProgress(Math.round(((i + 1) / files.length) * 100))
    }

    toast.success('Upload complete!')
    setUploading(false)
    setUploadProgress(0)
    if (fileRef.current) fileRef.current.value = ''
    router.refresh()
  }

  async function toggleFeatured(item: PortfolioItem) {
    const res = await fetch(`/api/v1/vendor/portfolio/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_featured: !item.is_featured }),
    })
    if (res.ok) {
      setItems(prev => prev.map(p => p.id === item.id ? { ...p, is_featured: !p.is_featured } : p))
    }
  }

  async function deleteItem(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/v1/vendor/portfolio/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setItems(prev => prev.filter(p => p.id !== id))
        toast.success('Deleted')
      } else {
        toast.error('Failed to delete')
      }
    } finally {
      setDeletingId(null)
    }
  }

  function openEdit(item: PortfolioItem) {
    setEditItem(item)
    setEditTitle(item.title ?? '')
    setEditEventType(item.event_type ?? '')
  }

  async function saveEdit() {
    if (!editItem) return
    setSavingEdit(true)
    try {
      const res = await fetch(`/api/v1/vendor/portfolio/${editItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editTitle || null, event_type: editEventType || null }),
      })
      if (res.ok) {
        setItems(prev => prev.map(p => p.id === editItem.id ? { ...p, title: editTitle || null, event_type: editEventType || null } : p))
        toast.success('Updated')
        setEditItem(null)
      }
    } finally {
      setSavingEdit(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload zone */}
      <div
        onClick={() => !uploading && fileRef.current?.click()}
        className={cn(
          'border-2 border-dashed rounded-2xl p-10 text-center transition-colors cursor-pointer',
          uploading ? 'border-primary/50 bg-primary/5' : 'hover:border-primary/50 hover:bg-muted/50'
        )}
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        {uploading ? (
          <div className="space-y-3">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
            <p className="text-sm text-muted-foreground">Uploading... {uploadProgress}%</p>
            <div className="w-48 mx-auto bg-muted rounded-full h-1.5">
              <div className="bg-primary h-1.5 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        ) : (
          <>
            <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
            <p className="text-sm font-medium mb-1">Click to upload photos or videos</p>
            <p className="text-xs text-muted-foreground">JPG, PNG, WEBP, MP4 · Multiple files supported</p>
          </>
        )}
      </div>

      {items.length === 0 && !uploading && (
        <p className="text-center text-sm text-muted-foreground py-4">Your portfolio is empty. Upload your best work to attract clients.</p>
      )}

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {items.map(item => (
          <div key={item.id} className="group relative aspect-square rounded-xl overflow-hidden bg-muted">
            {item.media_type === 'video' ? (
              <div className="w-full h-full flex items-center justify-center bg-black/20">
                <Film className="h-8 w-8 text-white/70" />
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.media_url} alt={item.title ?? 'Portfolio'} className="w-full h-full object-cover" loading="lazy" />
            )}

            {/* Overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex items-end">
              <div className="w-full p-2 translate-y-full group-hover:translate-y-0 transition-transform">
                <div className="flex items-center gap-1 justify-end">
                  <button onClick={() => toggleFeatured(item)} className="p-1.5 bg-white/20 rounded-lg text-white hover:bg-white/30 transition-colors" title={item.is_featured ? 'Unfeature' : 'Feature'}>
                    {item.is_featured ? <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> : <StarOff className="h-3.5 w-3.5" />}
                  </button>
                  <button onClick={() => openEdit(item)} className="p-1.5 bg-white/20 rounded-lg text-white hover:bg-white/30 transition-colors text-xs px-2">
                    Edit
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    disabled={deletingId === item.id}
                    className="p-1.5 bg-red-500/70 rounded-lg text-white hover:bg-red-500 transition-colors"
                  >
                    {deletingId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {item.is_featured && (
              <div className="absolute top-1.5 left-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400 drop-shadow" />
              </div>
            )}
            {item.event_type && (
              <div className="absolute top-1.5 right-1.5">
                <Badge className="text-[9px] px-1.5 py-0 bg-black/60 text-white border-0">{item.event_type}</Badge>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Edit dialog */}
      <Dialog open={!!editItem} onOpenChange={open => !open && setEditItem(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit photo details</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Title / Caption</Label>
              <Input value={editTitle} onChange={e => setEditTitle(e.target.value)} placeholder="e.g. Grand Wedding Reception" />
            </div>
            <div className="space-y-2">
              <Label>Event type</Label>
              <div className="flex flex-wrap gap-1.5">
                {EVENT_TYPES.map(et => (
                  <button
                    key={et}
                    type="button"
                    onClick={() => setEditEventType(editEventType === et ? '' : et)}
                    className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                      editEventType === et ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:border-primary/50'
                    }`}
                  >
                    {et}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-3 pt-1">
              <Button variant="outline" onClick={() => setEditItem(null)} className="flex-1">Cancel</Button>
              <Button onClick={saveEdit} disabled={savingEdit} className="flex-1">
                {savingEdit && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
