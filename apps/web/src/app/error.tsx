'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[Global Error]', error)
  }, [error])

  return (
    <html>
      <body>
        <div className="flex flex-col items-center justify-center min-h-screen px-4 text-center font-sans">
          <h1 className="text-4xl font-bold mb-4">500</h1>
          <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
          <p className="text-gray-500 mb-8 max-w-sm">
            An unexpected error occurred. Our team has been notified.
          </p>
          <div className="flex gap-3">
            <button
              onClick={reset}
              className="px-4 py-2 bg-black text-white rounded-lg text-sm font-medium"
            >
              Try again
            </button>
            <a href="/" className="px-4 py-2 border rounded-lg text-sm font-medium">
              Go home
            </a>
          </div>
        </div>
      </body>
    </html>
  )
}
