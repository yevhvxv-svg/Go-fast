import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { triggerN8nWebhooks } from '@/lib/n8n'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const status = searchParams.get('status')
  const city = searchParams.get('city')
  const category = searchParams.get('category')

  const leads = await prisma.lead.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(city ? { city: { contains: city } } : {}),
      ...(category ? { category: { contains: category } } : {}),
    },
    include: {
      _count: { select: { outreachMessages: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ leads })
}

export async function POST(request: NextRequest) {
  const body = await request.json()

  const lead = await prisma.lead.create({
    data: {
      businessName: body.businessName,
      address: body.address,
      city: body.city,
      state: body.state,
      phone: body.phone,
      email: body.email,
      category: body.category,
      hasWebsite: body.hasWebsite ?? false,
      existingWebsite: body.existingWebsite,
      googlePlaceId: body.googlePlaceId,
      rating: body.rating,
      reviewCount: body.reviewCount,
    },
  })

  await prisma.activity.create({
    data: {
      type: 'lead_created',
      title: 'Lead added',
      detail: `${lead.businessName} — ${lead.city}, ${lead.state}`,
      leadId: lead.id,
    },
  })

  await triggerN8nWebhooks('lead_created', { lead })

  return NextResponse.json({ lead }, { status: 201 })
}
