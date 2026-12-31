import Link from 'next/link'
import { ArrowRight, Star, Shield, Zap, Users, Building2, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/server'

async function getStats() {
  try {
    const supabase = await createClient()
    const [{ count: vendors }, { count: events }] = await Promise.all([
      supabase.from('vendor_profiles').select('*', { count: 'exact', head: true }).eq('is_active', true),
      supabase.from('events').select('*', { count: 'exact', head: true }).is('deleted_at', null),
    ])
    return { vendors: vendors ?? 0, events: events ?? 0 }
  } catch {
    return { vendors: 5000, events: 75000 }
  }
}

const EVENT_TYPES = [
  { emoji: '💍', label: 'Weddings' },
  { emoji: '🎂', label: 'Birthdays' },
  { emoji: '🎤', label: 'Conferences' },
  { emoji: '💎', label: 'Engagements' },
  { emoji: '🎊', label: 'Festivals' },
  { emoji: '🏢', label: 'Corporate' },
]

const FEATURES = [
  {
    icon: Building2,
    title: 'Verified Vendor Marketplace',
    description: 'Browse thousands of verified vendors across all categories. Compare portfolios, pricing, and reviews before making decisions.',
  },
  {
    icon: Zap,
    title: 'Event Workspace',
    description: 'Manage every aspect of your event from a single command center — budgets, tasks, communications, and bookings.',
  },
  {
    icon: Users,
    title: 'Direct Vendor Communication',
    description: 'Send inquiries, negotiate quotations, and finalize bookings — all within the platform. No scattered WhatsApp threads.',
  },
  {
    icon: Shield,
    title: 'Secure & Transparent',
    description: 'Verified vendors, transparent pricing, protected payments, and dispute resolution — your event is in safe hands.',
  },
]

const VENDOR_CATEGORIES = [
  { name: 'Venues', icon: '🏛️', count: '1,200+' },
  { name: 'Catering', icon: '🍽️', count: '800+' },
  { name: 'Photography', icon: '📸', count: '600+' },
  { name: 'Decoration', icon: '🌸', count: '450+' },
  { name: 'Music & DJ', icon: '🎵', count: '300+' },
  { name: 'Makeup', icon: '💄', count: '250+' },
]

export default async function LandingPage() {
  const stats = await getStats()

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg brand-gradient flex items-center justify-center">
                <span className="text-white font-bold text-sm">EN</span>
              </div>
              <span className="font-bold text-xl">EventNest</span>
            </div>

            <div className="hidden md:flex items-center gap-6 text-sm">
              <Link href="/vendors" className="text-muted-foreground hover:text-foreground transition-colors">
                Browse Vendors
              </Link>
              <Link href="/categories" className="text-muted-foreground hover:text-foreground transition-colors">
                Categories
              </Link>
              <Link href="/register?role=vendor" className="text-muted-foreground hover:text-foreground transition-colors">
                List Your Business
              </Link>
            </div>

            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">Get started free</Link>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="text-center max-w-4xl mx-auto">
            <Badge variant="brand" className="mb-6 px-4 py-1.5">
              🇮🇳 Built for India&apos;s event industry
            </Badge>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Plan your perfect event
              <span className="block text-gradient">from one place</span>
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
              Discover verified vendors, compare quotations, manage your budget, and coordinate
              everything through a beautiful event workspace — no spreadsheets required.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <Button size="lg" asChild className="text-base">
                <Link href="/register">
                  Start planning free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="text-base">
                <Link href="/vendors">Browse vendors</Link>
              </Button>
            </div>

            {/* Event type chips */}
            <div className="flex flex-wrap gap-2 justify-center">
              {EVENT_TYPES.map((type) => (
                <span
                  key={type.label}
                  className="inline-flex items-center gap-1.5 bg-muted rounded-full px-3 py-1.5 text-sm"
                >
                  {type.emoji} {type.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Background decoration */}
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-primary/10 blur-3xl -z-10" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl -z-10" />
      </section>

      {/* Stats */}
      <section className="border-y bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {[
              { value: '50,000+', label: 'Happy Customers' },
              { value: `${stats.vendors.toLocaleString()}+`, label: 'Verified Vendors' },
              { value: `${stats.events.toLocaleString()}+`, label: 'Events Planned' },
              { value: '₹500 Cr+', label: 'Event Value Managed' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-3xl font-bold text-primary">{stat.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Everything you need, nothing you don&apos;t</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              EventNest gives you a complete toolkit to plan any event — from intimate gatherings to
              grand celebrations.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="flex gap-4 p-6 rounded-2xl border bg-card hover:shadow-md transition-shadow"
              >
                <div className="flex-shrink-0 h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Vendor Categories */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">All the vendors you need</h2>
            <p className="text-muted-foreground">
              Every service category for every type of event
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {VENDOR_CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                href={`/categories/${cat.name.toLowerCase().replace(/\s+/g, '-')}`}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl border bg-card hover:shadow-md hover:border-primary/50 transition-all duration-200 text-center"
              >
                <span className="text-3xl">{cat.icon}</span>
                <span className="font-medium text-sm">{cat.name}</span>
                <span className="text-xs text-muted-foreground">{cat.count}</span>
              </Link>
            ))}
          </div>

          <div className="text-center mt-8">
            <Button variant="outline" asChild>
              <Link href="/categories">View all categories</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Plan your event in 4 simple steps</h2>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Create your event', description: 'Define your event type, date, location, guest count, and budget.' },
              { step: '02', title: 'Discover vendors', description: 'Browse verified vendors filtered by your requirements and availability.' },
              { step: '03', title: 'Compare & inquire', description: 'Send inquiries, receive quotations, and negotiate the best deals.' },
              { step: '04', title: 'Manage & execute', description: 'Track bookings, manage budgets, and coordinate all vendors from one workspace.' },
            ].map((item, i) => (
              <div key={item.step} className="relative text-center">
                {i < 3 && (
                  <div className="hidden md:block absolute top-6 left-3/4 w-1/2 h-0.5 bg-border" />
                )}
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full brand-gradient text-white font-bold text-lg mb-4">
                  {item.step}
                </div>
                <h3 className="font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA for vendors */}
      <section className="py-20 brand-gradient">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Are you an event service provider?</h2>
          <p className="text-white/80 text-lg mb-8">
            Join thousands of vendors growing their business on EventNest. Get discovered by
            customers planning their dream events.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" variant="secondary" asChild>
              <Link href="/register?role=vendor">List your business free</Link>
            </Button>
            <Button size="lg" variant="outline" className="text-white border-white/30 hover:bg-white/10" asChild>
              <Link href="/vendor/pricing">View vendor plans</Link>
            </Button>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-6">
            {[
              { icon: '🎯', text: 'Targeted leads from relevant customers' },
              { icon: '📊', text: 'Business analytics and insights' },
              { icon: '⭐', text: 'Build trust with verified badge' },
            ].map((item) => (
              <div key={item.text} className="flex flex-col items-center gap-2">
                <span className="text-2xl">{item.icon}</span>
                <span className="text-white/80 text-sm">{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="h-7 w-7 rounded-lg brand-gradient flex items-center justify-center">
                  <span className="text-white font-bold text-xs">EN</span>
                </div>
                <span className="font-bold">EventNest</span>
              </div>
              <p className="text-sm text-muted-foreground">
                India&apos;s most complete event planning platform.
              </p>
            </div>

            {[
              {
                title: 'For Customers',
                links: [
                  { href: '/register', label: 'Create Account' },
                  { href: '/vendors', label: 'Browse Vendors' },
                  { href: '/how-it-works', label: 'How It Works' },
                ],
              },
              {
                title: 'For Vendors',
                links: [
                  { href: '/register?role=vendor', label: 'List Your Business' },
                  { href: '/vendor/pricing', label: 'Vendor Plans' },
                  { href: '/vendor/login', label: 'Vendor Login' },
                ],
              },
              {
                title: 'Company',
                links: [
                  { href: '/about', label: 'About Us' },
                  { href: '/contact', label: 'Contact' },
                  { href: '/privacy', label: 'Privacy Policy' },
                  { href: '/terms', label: 'Terms of Service' },
                ],
              },
            ].map((section) => (
              <div key={section.title}>
                <h4 className="font-semibold mb-4 text-sm">{section.title}</h4>
                <ul className="space-y-2">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              © 2024 EventNest. All rights reserved. Made with ❤️ for India.
            </p>
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
              <Link href="/terms" className="hover:text-foreground">Terms</Link>
              <Link href="/sitemap.xml" className="hover:text-foreground">Sitemap</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
