import { prisma } from '@/lib/db'
import StatsCard from '@/components/StatsCard'
import StatusBadge from '@/components/StatusBadge'
import {
  Users,
  Globe,
  Send,
  TrendingUp,
  ArrowRight,
  Activity,
  Zap,
} from 'lucide-react'
import Link from 'next/link'

const activityIcons: Record<string, string> = {
  lead_created: '🎯',
  lead_status_changed: '🔄',
  website_generated: '🌐',
  outreach_sent: '📧',
  deal_closed: '🎉',
  reply_received: '💬',
  email_opened: '👁',
}

export default async function DashboardPage() {
  const [
    totalLeads,
    websitesGenerated,
    outreachSent,
    dealsWon,
    recentActivity,
    pipelineCounts,
    recentLeads,
  ] = await Promise.all([
    prisma.lead.count(),
    prisma.lead.count({ where: { generatedWebsite: { not: null } } }),
    prisma.outreachMessage.count({ where: { status: 'sent' } }),
    prisma.lead.count({ where: { status: 'closed_won' } }),
    prisma.activity.findMany({ orderBy: { createdAt: 'desc' }, take: 8 }),
    prisma.lead.groupBy({ by: ['status'], _count: true }),
    prisma.lead.findMany({
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        businessName: true,
        category: true,
        city: true,
        state: true,
        status: true,
        rating: true,
        _count: { select: { outreachMessages: true } },
      },
    }),
  ])

  const pipeline = Object.fromEntries(pipelineCounts.map((p) => [p.status, p._count]))

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Zap className="w-6 h-6 text-brand-400" />
          Dashboard
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Your AI-powered website outreach command center
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatsCard
          label="Total Leads"
          value={totalLeads}
          sub="businesses without websites"
          icon={Users}
          color="text-brand-400"
        />
        <StatsCard
          label="Sites Generated"
          value={websitesGenerated}
          sub="AI-built previews ready"
          icon={Globe}
          color="text-purple-400"
        />
        <StatsCard
          label="Outreach Sent"
          value={outreachSent}
          sub="emails & messages sent"
          icon={Send}
          color="text-blue-400"
        />
        <StatsCard
          label="Deals Won"
          value={dealsWon}
          sub="clients signed"
          icon={TrendingUp}
          color="text-green-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pipeline summary */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-gray-300 mb-4 flex items-center justify-between">
            Pipeline Overview
            <Link href="/pipeline" className="text-brand-400 text-xs flex items-center gap-1 hover:underline">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </h2>
          <div className="space-y-3">
            {[
              { key: 'new', label: 'New Leads' },
              { key: 'contacted', label: 'Contacted' },
              { key: 'interested', label: 'Interested' },
              { key: 'proposal_sent', label: 'Proposal Sent' },
              { key: 'negotiating', label: 'Negotiating' },
              { key: 'closed_won', label: 'Closed Won' },
            ].map(({ key, label }) => {
              const count = pipeline[key] ?? 0
              const max = Math.max(...Object.values(pipeline), 1)
              const pct = (count / max) * 100
              return (
                <div key={key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-400">{label}</span>
                    <span className="text-white font-medium">{count}</span>
                  </div>
                  <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Recent leads */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-gray-300 mb-4 flex items-center justify-between">
            Recent Leads
            <Link href="/leads" className="text-brand-400 text-xs flex items-center gap-1 hover:underline">
              Find more <ArrowRight className="w-3 h-3" />
            </Link>
          </h2>
          <div className="space-y-3">
            {recentLeads.map((lead) => (
              <Link
                key={lead.id}
                href={`/leads/${lead.id}`}
                className="flex items-start justify-between gap-2 hover:bg-gray-800 rounded-lg p-2 -mx-2 transition-colors group"
              >
                <div>
                  <p className="text-sm font-medium text-white group-hover:text-brand-300 transition-colors">
                    {lead.businessName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {lead.category} · {lead.city}, {lead.state}
                  </p>
                </div>
                <StatusBadge status={lead.status} />
              </Link>
            ))}
            {recentLeads.length === 0 && (
              <p className="text-gray-500 text-sm text-center py-4">
                No leads yet.{' '}
                <Link href="/leads" className="text-brand-400 hover:underline">
                  Find some →
                </Link>
              </p>
            )}
          </div>
        </div>

        {/* Activity feed */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-gray-500" />
            Activity Feed
          </h2>
          <div className="space-y-3">
            {recentActivity.map((item) => (
              <div key={item.id} className="flex items-start gap-2.5">
                <span className="text-base mt-0.5 flex-shrink-0">
                  {activityIcons[item.type] ?? '📌'}
                </span>
                <div>
                  <p className="text-xs font-medium text-white">{item.title}</p>
                  <p className="text-xs text-gray-500">{item.detail}</p>
                </div>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="text-gray-500 text-sm text-center py-4">No activity yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="mt-6 bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-gray-300 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/leads"
            className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white text-sm rounded-lg font-medium transition-colors"
          >
            <Users className="w-4 h-4" /> Find New Leads
          </Link>
          <Link
            href="/pipeline"
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white text-sm rounded-lg font-medium transition-colors"
          >
            <TrendingUp className="w-4 h-4" /> View Pipeline
          </Link>
          <Link
            href="/outreach"
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white text-sm rounded-lg font-medium transition-colors"
          >
            <Send className="w-4 h-4" /> Manage Outreach
          </Link>
          <Link
            href="/settings"
            className="flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white text-sm rounded-lg font-medium transition-colors"
          >
            <Zap className="w-4 h-4" /> Configure N8N
          </Link>
        </div>
      </div>
    </div>
  )
}
