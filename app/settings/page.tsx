'use client'

import { useEffect, useState } from 'react'
import { Settings, Zap, Bot, MapPin, Plus, Trash2, Loader2, Check } from 'lucide-react'

interface Webhook {
  id: string
  name: string
  url: string
  eventType: string
  isActive: boolean
  lastTriggered?: string
}

const EVENT_TYPES = [
  'lead_created',
  'lead_updated',
  'lead_status_changed',
  'outreach_sent',
  'website_generated',
  'deal_closed',
  'deal_lost',
]

export default function SettingsPage() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([])
  const [loadingWebhooks, setLoadingWebhooks] = useState(true)
  const [newWebhook, setNewWebhook] = useState({ name: '', url: '', eventType: 'lead_created' })
  const [addingWebhook, setAddingWebhook] = useState(false)

  useEffect(() => {
    fetch('/api/n8n/webhooks')
      .then((r) => r.json())
      .then((d) => setWebhooks(d.webhooks ?? []))
      .finally(() => setLoadingWebhooks(false))
  }, [])

  async function addWebhook(e: React.FormEvent) {
    e.preventDefault()
    setAddingWebhook(true)
    try {
      const res = await fetch('/api/n8n/webhooks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newWebhook),
      })
      const data = await res.json()
      setWebhooks((prev) => [...prev, data.webhook])
      setNewWebhook({ name: '', url: '', eventType: 'lead_created' })
    } finally {
      setAddingWebhook(false)
    }
  }

  async function toggleWebhook(id: string, isActive: boolean) {
    await fetch(`/api/n8n/webhooks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    })
    setWebhooks((prev) => prev.map((w) => (w.id === id ? { ...w, isActive } : w)))
  }

  async function deleteWebhook(id: string) {
    await fetch(`/api/n8n/webhooks/${id}`, { method: 'DELETE' })
    setWebhooks((prev) => prev.filter((w) => w.id !== id))
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-brand-400" />
          Settings
        </h1>
        <p className="text-gray-400 text-sm mt-1">Configure API keys, N8N webhooks, and integrations.</p>
      </div>

      {/* API Keys */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
          <Bot className="w-4 h-4 text-purple-400" /> API Keys
        </h2>
        <p className="text-xs text-gray-500 mb-4">
          Add these to your <code className="text-gray-400 bg-gray-800 px-1.5 py-0.5 rounded">.env.local</code> file.
        </p>
        <div className="space-y-3">
          {[
            {
              name: 'ANTHROPIC_API_KEY',
              label: 'Anthropic API Key',
              desc: 'Required for AI website generation, outreach, and deal coaching.',
              link: 'https://console.anthropic.com',
            },
            {
              name: 'GOOGLE_PLACES_API_KEY',
              label: 'Google Places API Key',
              desc: 'Optional. Enables real business search. Falls back to demo data if not set.',
              link: 'https://console.cloud.google.com',
            },
          ].map(({ name, label, desc, link }) => (
            <div key={name} className="flex items-start justify-between gap-4 p-4 bg-gray-800 rounded-lg">
              <div>
                <p className="text-sm font-medium text-white">{label}</p>
                <code className="text-xs text-brand-400">{name}</code>
                <p className="text-xs text-gray-500 mt-1">{desc}</p>
              </div>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-brand-400 hover:underline flex-shrink-0"
              >
                Get key →
              </a>
            </div>
          ))}
        </div>
        <div className="mt-4 p-4 bg-gray-800 rounded-lg">
          <p className="text-xs text-gray-400 font-mono">
            # .env.local<br />
            DATABASE_URL=&quot;file:./dev.db&quot;<br />
            ANTHROPIC_API_KEY=&quot;sk-ant-...&quot;<br />
            GOOGLE_PLACES_API_KEY=&quot;AIza...&quot;
          </p>
        </div>
      </div>

      {/* N8N Webhooks */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 mb-2 flex items-center gap-2">
          <Zap className="w-4 h-4 text-brand-400" /> N8N Webhooks
        </h2>
        <p className="text-xs text-gray-500 mb-5">
          Go-Fast fires these webhooks when events happen, so N8N can automate follow-ups,
          CRM updates, email sending, and more.
        </p>

        {/* Add webhook form */}
        <form onSubmit={addWebhook} className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <input
            type="text"
            placeholder="Name (e.g. New Lead Alert)"
            value={newWebhook.name}
            onChange={(e) => setNewWebhook({ ...newWebhook, name: e.target.value })}
            required
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
          />
          <input
            type="url"
            placeholder="N8N webhook URL"
            value={newWebhook.url}
            onChange={(e) => setNewWebhook({ ...newWebhook, url: e.target.value })}
            required
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
          />
          <div className="flex gap-2">
            <select
              value={newWebhook.eventType}
              onChange={(e) => setNewWebhook({ ...newWebhook, eventType: e.target.value })}
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={addingWebhook}
              className="px-3 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white rounded-lg text-sm transition-colors"
            >
              {addingWebhook ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </button>
          </div>
        </form>

        {loadingWebhooks ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
          </div>
        ) : webhooks.length === 0 ? (
          <div className="text-center py-8 text-gray-500 text-sm">
            No webhooks configured yet. Add one above to start automating.
          </div>
        ) : (
          <div className="space-y-2">
            {webhooks.map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-3 p-3 bg-gray-800 rounded-lg">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{w.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-700 text-gray-400">
                      {w.eventType.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate mt-0.5">{w.url}</p>
                  {w.lastTriggered && (
                    <p className="text-xs text-gray-600 mt-0.5">
                      Last triggered: {new Date(w.lastTriggered).toLocaleString()}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => toggleWebhook(w.id, !w.isActive)}
                    className={`w-9 h-5 rounded-full transition-colors relative ${
                      w.isActive ? 'bg-brand-600' : 'bg-gray-700'
                    }`}
                  >
                    <div
                      className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-transform ${
                        w.isActive ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => deleteWebhook(w.id)}
                    className="p-1.5 text-gray-500 hover:text-red-400 transition-colors rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* N8N Setup Guide */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-green-400" /> N8N Setup Guide
        </h2>
        <div className="space-y-3">
          {[
            { step: '1', text: 'Install N8N (self-hosted or n8n.cloud)' },
            { step: '2', text: 'Create a new workflow with a Webhook node as the trigger' },
            { step: '3', text: 'Copy the webhook URL from N8N and paste it above' },
            { step: '4', text: 'Add actions: send email, update CRM, post to Slack, etc.' },
            { step: '5', text: 'For replies, configure N8N to POST to /api/n8n/receive with the lead ID' },
          ].map(({ step, text }) => (
            <div key={step} className="flex items-start gap-3">
              <span className="w-5 h-5 rounded-full bg-brand-600 text-white text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                {step}
              </span>
              <p className="text-sm text-gray-400">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 p-3 bg-gray-800 rounded-lg">
          <p className="text-xs text-gray-400">
            <span className="text-brand-400 font-medium">Receive endpoint:</span>{' '}
            <code className="text-gray-300">POST /api/n8n/receive</code>
            {' '}— N8N calls this to push reply/open events back into Go-Fast.
          </p>
        </div>
      </div>
    </div>
  )
}
