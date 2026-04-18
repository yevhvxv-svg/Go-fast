import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { triggerN8nWebhooks } from '@/lib/n8n'

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const lead = await prisma.lead.findUnique({
    where: { id: params.id },
    include: { outreachMessages: { orderBy: { createdAt: 'desc' } } },
  })

  if (!lead) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ lead })
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json()
  const prev = await prisma.lead.findUnique({ where: { id: params.id } })

  const lead = await prisma.lead.update({
    where: { id: params.id },
    data: body,
  })

  if (prev && body.status && prev.status !== body.status) {
    await prisma.activity.create({
      data: {
        type: 'lead_status_changed',
        title: 'Status updated',
        detail: `${lead.businessName}: ${prev.status} → ${body.status}`,
        leadId: lead.id,
      },
    })

    if (body.status === 'closed_won') {
      await triggerN8nWebhooks('deal_closed', { lead })
    } else if (body.status === 'closed_lost') {
      await triggerN8nWebhooks('deal_lost', { lead })
    } else {
      await triggerN8nWebhooks('lead_status_changed', { lead, prevStatus: prev.status })
    }
  } else {
    await triggerN8nWebhooks('lead_updated', { lead })
  }

  return NextResponse.json({ lead })
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.lead.delete({ where: { id: params.id } })
  return NextResponse.json({ success: true })
}
