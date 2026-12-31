import Link from 'next/link'
import Image from 'next/image'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left: Auth Form */}
      <div className="flex flex-col items-center justify-center px-6 py-12 lg:px-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="flex items-center gap-2 mb-8">
            <div className="h-8 w-8 rounded-lg brand-gradient flex items-center justify-center">
              <span className="text-white font-bold text-sm">EN</span>
            </div>
            <span className="font-bold text-xl text-foreground">EventNest</span>
          </Link>
          {children}
        </div>
      </div>

      {/* Right: Brand Panel */}
      <div className="hidden lg:flex brand-gradient items-center justify-center p-12 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 h-40 w-40 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute bottom-10 right-10 h-60 w-60 rounded-full bg-white/20 blur-3xl" />
          <div className="absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/10 blur-3xl" />
        </div>

        <div className="relative z-10 text-white text-center max-w-md">
          <div className="text-6xl mb-6">🎉</div>
          <h2 className="text-3xl font-bold mb-4">Plan Perfect Events</h2>
          <p className="text-white/80 text-lg mb-8">
            India&apos;s most complete event planning platform. Discover vendors, manage budgets, and
            coordinate your entire event from one beautiful workspace.
          </p>

          <div className="grid grid-cols-3 gap-4 text-center">
            {[
              { number: '50,000+', label: 'Customers' },
              { number: '5,000+', label: 'Vendors' },
              { number: '75,000+', label: 'Events Planned' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold">{stat.number}</div>
                <div className="text-white/70 text-sm">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="mt-8 space-y-3">
            {[
              '✓ Discover verified vendors',
              '✓ Compare quotations side-by-side',
              '✓ Manage budget & tasks',
              '✓ Real-time vendor messaging',
            ].map((feature) => (
              <p key={feature} className="text-white/80 text-sm text-left">
                {feature}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
