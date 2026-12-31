import { NextResponse, type NextRequest } from 'next/server'
import { getVendorDetail } from '@/lib/vendor-detail'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const vendor = await getVendorDetail(slug)
  if (!vendor) return NextResponse.json({ success: false, error: { code: 'NOT_FOUND', message: 'Vendor not found' } }, { status: 404 })
  return NextResponse.json({ success: true, data: vendor })
}
