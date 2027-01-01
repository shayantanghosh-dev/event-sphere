'use client'
import {useState} from 'react'
import Link from 'next/link'
import {recoverDemoAccount} from '@/lib/auth/actions'
import {Input} from '@/components/ui/input'
import {Button} from '@/components/ui/button'
import {Label} from '@/components/ui/label'
import {Eye,EyeOff} from 'lucide-react'

export function RecoveryForm(){
 const [error,setError]=useState('')
 const [replacement,setReplacement]=useState('')
 const [busy,setBusy]=useState(false)
 const [visible,setVisible]=useState(false)
 return <div className="space-y-5">
  <h1 className="text-2xl font-bold">Recover your account</h1>
  <p className="text-sm text-muted-foreground">Use the private recovery code saved when creating your account. This portfolio does not send email.</p>
  {replacement?<div className="space-y-3"><p>Password updated. Save your new recovery code:</p><code className="break-all select-all text-sm">{replacement}</code></div>:<form className="space-y-4" onSubmit={async e=>{
    e.preventDefault();setBusy(true);setError('');const form=new FormData(e.currentTarget)
    try{const result=await recoverDemoAccount({email:form.get('email'),code:form.get('code'),password:form.get('password')});if(result.error)setError(result.error);else if(result.recoveryCode)setReplacement(result.recoveryCode)}catch{setError('Recovery unavailable. Try again later.')}finally{setBusy(false)}
  }}>
    <div className="space-y-1"><Label htmlFor="recovery-email">Account email</Label><Input id="recovery-email" name="email" type="email" required autoComplete="email"/></div>
    <div className="space-y-1"><Label htmlFor="recovery-code">Recovery code</Label><Input id="recovery-code" name="code" required minLength={48} maxLength={48} autoComplete="off"/></div>
    <div className="space-y-1"><Label htmlFor="new-password">New password</Label><div className="relative"><Input id="new-password" name="password" type={visible?'text':'password'} autoComplete="new-password" minLength={8} maxLength={128} required className="pr-12"/><button type="button" className="absolute inset-y-0 right-0 px-3" aria-label={visible?'Hide password':'Show password'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div><p className="text-xs text-muted-foreground">At least 8 characters, an uppercase letter and a number.</p></div>
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    <Button type="submit" disabled={busy} className="w-full">{busy?'Updating…':'Reset password'}</Button>
  </form>}
  <Link className="text-primary underline" href="/login">Back to sign in</Link>
 </div>
}
