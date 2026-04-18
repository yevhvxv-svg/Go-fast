import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  const campaigns = await prisma.campaign.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ campaigns })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const campaign = await prisma.campaign.create({
    data: {
      name: body.name,
      description: body.description,
      status: 'draft',
    },
  })
  return NextResponse.json({ campaign }, { status: 201 })
}
