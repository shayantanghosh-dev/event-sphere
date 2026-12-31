import Link from 'next/link'
import { Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const metadata = { title: 'Verify Your Email — Event Sphere' }

export default function VerifyEmailPage() {
  return (
    <div className="text-center">
      <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
        <Mail className="h-8 w-8 text-primary" />
      </div>
      <h1 className="text-2xl font-bold mb-2">Check your inbox</h1>
      <p className="text-muted-foreground text-sm mb-6 max-w-sm mx-auto">
        We sent a verification link to your email address. Click the link to activate your account.
        The link expires in 24 hours.
      </p>
      <p className="text-xs text-muted-foreground mb-8">
        Can&apos;t find it? Check your spam or junk folder.
      </p>
      <Button variant="outline" asChild>
        <Link href="/login">Back to login</Link>
      </Button>
    </div>
  )
}
