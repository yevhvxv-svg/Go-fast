import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const body = await request.json()
  const webhook = await prisma.n8nWebhook.update({
    where: { id: params.id },
    data: body,
  })
  return NextResponse.json({ webhook })
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.n8nWebhook.delete({ where: { id: params.id } })
  return NextResponse.json({ success: true })
}
