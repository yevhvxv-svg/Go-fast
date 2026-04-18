import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  const webhooks = await prisma.n8nWebhook.findMany({ orderBy: { createdAt: 'asc' } })
  return NextResponse.json({ webhooks })
}

export async function POST(request: NextRequest) {
  const body = await request.json()

  const webhook = await prisma.n8nWebhook.create({
    data: {
      name: body.name,
      url: body.url,
      eventType: body.eventType,
      isActive: body.isActive ?? true,
    },
  })

  return NextResponse.json({ webhook }, { status: 201 })
}
