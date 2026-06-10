import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { QueryProvider } from '@/components/providers/query-provider'
import { Toaster } from 'sonner'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://eventnest.in'),
  title: {
    default: 'EventNest — Plan Your Perfect Event',
    template: '%s | EventNest',
  },
  description:
    "India's most complete event planning platform. Discover vendors, manage budgets, send inquiries, and plan events — all in one place.",
  keywords: [
    'event planning India',
    'wedding vendors',
    'event management',
    'wedding photographers',
    'event vendors',
    'caterers',
    'decorators',
    'venue booking',
  ],
  openGraph: {
    type: 'website',
    siteName: 'EventNest',
    title: 'EventNest — Plan Your Perfect Event',
    description: "India's most complete event planning platform.",
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'EventNest' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EventNest',
    description: "India's most complete event planning platform.",
    images: ['/og-image.jpg'],
  },
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0f0f' },
  ],
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <body className="min-h-screen bg-background font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            {children}
            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{ duration: 4000 }}
            />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
