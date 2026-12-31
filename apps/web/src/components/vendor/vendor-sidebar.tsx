'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, MessageSquare, FileText, Star,
  Settings, Package, Briefcase, ImageIcon, Calendar, User
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/vendor/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/vendor/inquiries', icon: MessageSquare, label: 'Inquiries' },
  { href: '/vendor/quotations', icon: FileText, label: 'Quotations' },
  { href: '/vendor/bookings', icon: Calendar, label: 'Bookings' },
  { href: '/vendor/messages', icon: MessageSquare, label: 'Messages' },
  { href: '/vendor/reviews', icon: Star, label: 'Reviews' },
  { href: '/vendor/profile', icon: User, label: 'Profile', divider: true },
  { href: '/vendor/services', icon: Briefcase, label: 'Services' },
  { href: '/vendor/packages', icon: Package, label: 'Packages' },
  { href: '/vendor/portfolio', icon: ImageIcon, label: 'Portfolio' },
  { href: '/vendor/availability', icon: Calendar, label: 'Availability' },
  { href: '/vendor/profile', icon: Settings, label: 'Account', divider: true },
]

interface VendorSidebarProps {
  vendorProfile: { id?: string; slug?: string | null } | null
}

export function VendorSidebar({ vendorProfile }: VendorSidebarProps) {
  const pathname = usePathname()

  return (
    <>
    <nav aria-label="Mobile workspace navigation" className="md:hidden flex gap-1 overflow-x-auto border-b p-2 bg-background">{NAV_ITEMS.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className="shrink-0 px-3 py-2 rounded-md text-sm hover:bg-muted">{item.label}</Link>)}</nav>
    <aside className="w-56 border-r shrink-0 hidden md:flex flex-col py-4">
      <nav className="flex-1 px-2 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <div key={item.href}>
              {item.divider && <div className="h-px bg-border my-2" />}
              <Link
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            </div>
          )
        })}
      </nav>

      {vendorProfile?.slug && (
        <div className="px-4 pb-2">
          <Link
            href={`/vendors/${vendorProfile.slug}`}
            target="_blank"
            className="text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            View public profile →
          </Link>
        </div>
      )}
    </aside>
    </>
  )
}
