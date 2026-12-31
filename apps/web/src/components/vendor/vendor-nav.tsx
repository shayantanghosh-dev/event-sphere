'use client'

import Link from 'next/link'
import { Bell } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'

import { signOut } from '@/lib/auth/actions'
import { generateInitials } from '@/lib/utils'

interface VendorNavProps {
  user: { full_name?: string | null; avatar_url?: string | null }
  vendorProfile: { business_name?: string | null; logo_url?: string | null; is_verified?: boolean } | null
}

export function VendorNav({ user, vendorProfile }: VendorNavProps) {
  return (
    <header className="sticky top-0 z-40 h-14 border-b bg-background/80 backdrop-blur-sm flex items-center px-4 gap-4">
      <Link href="/vendor/dashboard" className="font-bold text-base tracking-tight mr-auto">
        Event <span className="text-primary">Sphere</span>
        <span className="text-muted-foreground font-normal text-sm ml-1">for Vendors</span>
      </Link>

      <Button variant="ghost" size="icon-sm" className="relative" asChild><Link href="/vendor/notifications" aria-label="Notifications">
        <Bell className="h-4 w-4" />
        <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-primary" />
      </Link></Button>

      <div className="flex items-center gap-2">
        <div className="text-right hidden sm:block">
          <p className="text-sm font-medium leading-tight">
            {vendorProfile?.business_name ?? user.full_name}
          </p>
          {vendorProfile?.is_verified && (
            <p className="text-xs text-blue-500 leading-tight">Verified</p>
          )}
        </div>
        <Avatar className="h-8 w-8">
          <AvatarImage src={vendorProfile?.logo_url ?? user.avatar_url ?? undefined} />
          <AvatarFallback className="text-xs bg-primary/10 text-primary">
            {generateInitials(vendorProfile?.business_name ?? user.full_name ?? 'V')}
          </AvatarFallback>
        </Avatar>
      </div>
      <form action={signOut}><Button variant="outline" size="sm">Sign out</Button></form>
    </header>
  )
}
