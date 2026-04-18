import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { generateWebsite } from '@/lib/ai'
import { triggerN8nWebhooks } from '@/lib/n8n'

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { leadId } = body

  if (!leadId) {
    return NextResponse.json({ error: 'leadId is required' }, { status: 400 })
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
    const html = await generateWebsite({
      businessName: lead.businessName,
      category: lead.category,
      address: lead.address,
      city: lead.city,
      state: lead.state,
      phone: lead.phone ?? undefined,
      email: lead.email ?? undefined,
      rating: lead.rating ?? undefined,
      reviewCount: lead.reviewCount ?? undefined,
    })

    await prisma.lead.update({
      where: { id: leadId },
      data: { generatedWebsite: html },
    })

    await prisma.activity.create({
      data: {
        type: 'website_generated',
        title: 'Website generated',
        detail: lead.businessName,
        leadId,
      },
    })

    await triggerN8nWebhooks('website_generated', { leadId, businessName: lead.businessName })

    return NextResponse.json({ html })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Website generation failed' }, { status: 500 })
  }
}
