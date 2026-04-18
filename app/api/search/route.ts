import { NextRequest, NextResponse } from 'next/server'
import { searchBusinessesWithoutWebsites } from '@/lib/places'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const query = searchParams.get('query')
  const location = searchParams.get('location')

  if (!query || !location) {
    return NextResponse.json({ error: 'query and location are required' }, { status: 400 })
  }

  try {
    const results = await searchBusinessesWithoutWebsites(query, location)
    return NextResponse.json({ results })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}
