'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Calendar,
  Building2,
  Heart,
  MessageSquare,
  User,
  Plus,
  Settings,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/events', icon: Calendar, label: 'My Events' },
  { href: '/vendors', icon: Building2, label: 'Browse Vendors' },
  { href: '/bookings', icon: Calendar, label: 'Bookings' },
  { href: '/favorites', icon: Heart, label: 'Favorites' },
  { href: '/messages', icon: MessageSquare, label: 'Messages', badge: true },
  { href: '/profile', icon: User, label: 'Profile' },
]

export function CustomerSidebar() {
  const pathname = usePathname()

  return (
    <>
    <nav aria-label="Mobile workspace navigation" className="lg:hidden flex gap-1 overflow-x-auto border-b p-2 bg-background">{navItems.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className="shrink-0 px-3 py-2 rounded-md text-sm hover:bg-muted">{item.label}</Link>)}</nav>
    <aside className="hidden lg:flex flex-col w-56 border-r bg-background/50 shrink-0 h-[calc(100vh-3.5rem)] sticky top-14 overflow-y-auto">
      <div className="p-4 border-b">
        <Button className="w-full" size="sm" asChild>
          <Link href="/events/new">
            <Plus className="h-4 w-4 mr-1" />
            New Event
          </Link>
        </Button>
      </div>

      <nav className="flex-1 p-2 space-y-0.5">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="p-2 border-t">
        <Link
          href="/profile"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>
      </div>
    </aside>
    </>
  )
}
