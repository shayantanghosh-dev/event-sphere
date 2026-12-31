'use client'

import Link from 'next/link'
import { Bell, Search } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { generateInitials } from '@/lib/utils'
import type { UserProfile } from '@/types/database'

interface CustomerNavProps {
  profile: UserProfile
}

export function CustomerNav({ profile }: CustomerNavProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-sm h-14 flex items-center px-4 lg:px-6 gap-4">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2 mr-4">
        <div className="h-7 w-7 rounded-lg brand-gradient flex items-center justify-center">
          <span className="text-white font-bold text-xs">ES</span>
        </div>
        <span className="font-bold hidden sm:block">Event Sphere</span>
      </Link>

      {/* Search */}
      <div className="flex-1 max-w-md">
        <form action="/vendors" className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="search" name="q" aria-label="Search vendors"
            placeholder="Search vendors, events..."
            className="w-full h-9 pl-9 pr-4 rounded-lg border bg-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition-colors"
          />
        </form>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Notifications */}
        <Button variant="ghost" size="icon-sm" className="relative" asChild>
          <Link href="/notifications" aria-label="Notifications">
            <Bell className="h-4 w-4" />
          </Link>
        </Button>

        {/* Profile */}
        <Link href="/profile" aria-label="Your profile">
          <Avatar className="h-8 w-8 cursor-pointer ring-2 ring-transparent hover:ring-primary transition-all">
            <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name} />
            <AvatarFallback className="text-xs bg-primary text-primary-foreground">
              {generateInitials(profile.full_name)}
            </AvatarFallback>
          </Avatar>
        </Link>
      </div>
    </header>
  )
}
