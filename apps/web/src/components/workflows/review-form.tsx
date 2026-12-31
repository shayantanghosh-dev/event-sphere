'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
export function ReviewForm({bookingId,vendorId}:{bookingId:string;vendorId:string}) {
 const [rating,setRating]=useState(5), [content,setContent]=useState(''),[busy,setBusy]=useState(false); const router=useRouter()
 return <form className="border-t pt-4 space-y-3" onSubmit={async e=>{e.preventDefault();setBusy(true);try{const r=await fetch('/api/v1/reviews',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({booking_id:bookingId,vendor_id:vendorId,rating,content})});if(!r.ok)throw new Error('Review could not be submitted');toast.success('Review published');router.refresh()}catch(err){toast.error(err instanceof Error?err.message:'Review failed')}finally{setBusy(false)}}}>
 <h3 className="font-semibold">Review this completed booking</h3><label className="block text-sm">Rating<select className="block border rounded-md mt-1 p-2 bg-background" value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label><label className="block text-sm">Review<textarea className="block w-full border rounded-lg p-3 mt-1 bg-background" value={content} onChange={e=>setContent(e.target.value)} minLength={20} maxLength={2000} required rows={3}/></label><Button disabled={busy} type="submit">Publish review</Button></form>
}
