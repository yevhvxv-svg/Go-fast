import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { triggerN8nWebhooks } from '@/lib/n8n'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const messages = await prisma.outreachMessage.findMany({
    where: { leadId: params.id },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ messages })
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json()

  const message = await prisma.outreachMessage.create({
    data: {
      leadId: params.id,
      channel: body.channel,
      subject: body.subject,
      content: body.content,
      status: body.status ?? 'draft',
      aiGenerated: body.aiGenerated ?? false,
    },
  })

  if (body.status === 'sent') {
    await prisma.outreachMessage.update({
      where: { id: message.id },
      data: { sentAt: new Date() },
    })

    const lead = await prisma.lead.findUnique({ where: { id: params.id } })
    await prisma.activity.create({
      data: {
        type: 'outreach_sent',
        title: 'Outreach sent',
        detail: `${body.channel} to ${lead?.businessName}`,
        leadId: params.id,
      },
    })

    await triggerN8nWebhooks('outreach_sent', {
      leadId: params.id,
      channel: body.channel,
      subject: body.subject,
    })
  }

  return NextResponse.json({ message }, { status: 201 })
}
