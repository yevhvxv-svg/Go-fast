import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function GET() {
  const [
    totalLeads,
    websitesGenerated,
    outreachSent,
    dealsWon,
    recentActivity,
    pipelineCounts,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.count({ where: { generatedWebsite: { not: null } } }),
    prisma.outreachMessage.count({ where: { status: 'sent' } }),
    prisma.lead.count({ where: { status: 'closed_won' } }),
    prisma.activity.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.lead.groupBy({
      by: ['status'],
      _count: true,
    }),
  ])

  return NextResponse.json({
    totalLeads,
    websitesGenerated,
    outreachSent,
    dealsWon,
    recentActivity,
    pipelineCounts,
  })
}
