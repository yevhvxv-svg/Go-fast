import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// N8N calls this endpoint to push data back into the app
export async function POST(request: NextRequest) {
  const body = await request.json()
  const { event, leadId, data } = body

  if (leadId && event === 'reply_received') {
    await prisma.lead.update({
      where: { id: leadId },
      data: { status: 'interested' },
    })
    await prisma.activity.create({
      data: {
        type: 'reply_received',
        title: 'Reply received via N8N',
        detail: data?.from || 'Unknown',
        leadId,
      },
    })
  }

  if (leadId && event === 'email_opened') {
    await prisma.activity.create({
      data: {
        type: 'email_opened',
        title: 'Email opened',
        detail: `Tracked by N8N`,
        leadId,
      },
    })
  }

  return NextResponse.json({ received: true })
}
