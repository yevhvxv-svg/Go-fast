import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { dealCoachChat } from '@/lib/ai'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { leadId, messages } = body

  if (!leadId || !messages) {
    return NextResponse.json({ error: 'leadId and messages are required' }, { status: 400 })
  }

  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: 'ANTHROPIC_API_KEY not configured. Add it in Settings.' },
      { status: 503 }
    )
  }

  try {
    const reply = await dealCoachChat(
      messages,
      {
        businessName: lead.businessName,
        category: lead.category,
        address: lead.address,
        city: lead.city,
        state: lead.state,
        phone: lead.phone ?? undefined,
        email: lead.email ?? undefined,
        rating: lead.rating ?? undefined,
        reviewCount: lead.reviewCount ?? undefined,
      },
      lead.status
    )

    return NextResponse.json({ reply })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Chat failed' }, { status: 500 })
  }
}
