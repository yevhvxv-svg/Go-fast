'use client'

import { useEffect, useState } from 'react'
import { Mail, Loader2, Plus, TrendingUp, Send, Users } from 'lucide-react'

interface Campaign {
  id: string
  name: string
  description?: string
  status: string
  targetCount: number
  sentCount: number
  replyCount: number
  createdAt: string
}

export default function OutreachPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', description: '' })

  useEffect(() => {
    fetch('/api/campaigns')
      .then((r) => r.json())
      .then((d) => setCampaigns(d.campaigns ?? []))
      .finally(() => setLoading(false))
  }, [])

  async function createCampaign(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      setCampaigns((prev) => [data.campaign, ...prev])
      setForm({ name: '', description: '' })
    } finally {
      setCreating(false)
    }
  }

  const statusColors: Record<string, string> = {
    active: 'bg-green-900 text-green-400',
    draft: 'bg-gray-800 text-gray-400',
    paused: 'bg-yellow-900 text-yellow-400',
    completed: 'bg-blue-900 text-blue-400',
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Mail className="w-6 h-6 text-brand-400" />
          Outreach
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Manage campaigns and track replies. N8N automates follow-ups.
        </p>
      </div>

      {/* N8N status banner */}
      <div className="bg-brand-900/30 border border-brand-800 rounded-xl p-4 mb-8 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <div>
          <p className="text-sm font-medium text-brand-300">N8N Automation Active</p>
          <p className="text-xs text-gray-400">
            Automatic follow-ups, reply tracking, and deal updates are running via N8N workflows.{' '}
            <a href="/settings" className="text-brand-400 hover:underline">Configure →</a>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create campaign */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Campaign
          </h2>
          <form onSubmit={createCampaign} className="space-y-3">
            <input
              type="text"
              placeholder="Campaign name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
            />
            <textarea
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 resize-none"
            />
            <button
              type="submit"
              disabled={creating || !form.name.trim()}
              className="w-full py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {creating ? 'Creating…' : 'Create Campaign'}
            </button>
          </form>
        </div>

        {/* Campaigns list */}
        <div className="lg:col-span-2 space-y-4">
          {campaigns.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
              <Mail className="w-12 h-12 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-400">No campaigns yet. Create your first one.</p>
            </div>
          ) : (
            campaigns.map((c) => {
              const replyRate = c.sentCount > 0 ? ((c.replyCount / c.sentCount) * 100).toFixed(1) : '0'
              return (
                <div key={c.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors">
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div>
                      <h3 className="font-semibold text-white">{c.name}</h3>
                      {c.description && (
                        <p className="text-sm text-gray-500 mt-0.5">{c.description}</p>
                      )}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${statusColors[c.status] ?? statusColors.draft}`}>
                      {c.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-4 mt-4">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-lg font-bold text-white">
                        <Users className="w-4 h-4 text-gray-400" />
                        {c.targetCount}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">Targets</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-lg font-bold text-blue-400">
                        <Send className="w-4 h-4" />
                        {c.sentCount}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">Sent</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1 text-lg font-bold text-green-400">
                        <TrendingUp className="w-4 h-4" />
                        {replyRate}%
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">Reply Rate</p>
                    </div>
                  </div>
                  {c.sentCount > 0 && (
                    <div className="mt-3">
                      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-500 rounded-full"
                          style={{ width: `${(c.sentCount / Math.max(c.targetCount, 1)) * 100}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        {c.sentCount}/{c.targetCount} sent
                      </p>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
