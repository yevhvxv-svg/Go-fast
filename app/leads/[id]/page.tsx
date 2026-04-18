'use client'

import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft, Globe, Mail, Phone, MessageSquare, Star,
  MapPin, Loader2, Send, Bot, RefreshCw, Check, ChevronDown,
  ExternalLink,
} from 'lucide-react'
import StatusBadge from '@/components/StatusBadge'

interface Lead {
  id: string
  businessName: string
  category: string
  address: string
  city: string
  state: string
  phone?: string
  email?: string
  rating?: number
  reviewCount?: number
  status: string
  notes?: string
  generatedWebsite?: string
  outreachMessages: OutreachMessage[]
}

interface OutreachMessage {
  id: string
  channel: string
  subject?: string
  content: string
  status: string
  aiGenerated: boolean
  createdAt: string
}

interface ChatMsg {
  role: 'user' | 'assistant'
  content: string
}

const STATUSES = [
  'new', 'contacted', 'interested', 'proposal_sent',
  'negotiating', 'closed_won', 'closed_lost',
]

type Tab = 'overview' | 'website' | 'outreach' | 'coach'

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [lead, setLead] = useState<Lead | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('overview')

  // Website tab
  const [generatingWebsite, setGeneratingWebsite] = useState(false)
  const [websiteError, setWebsiteError] = useState('')

  // Outreach tab
  const [outreachChannel, setOutreachChannel] = useState<'email' | 'sms' | 'call_script'>('email')
  const [outreachSubject, setOutreachSubject] = useState('')
  const [outreachContent, setOutreachContent] = useState('')
  const [generatingOutreach, setGeneratingOutreach] = useState(false)
  const [sendingOutreach, setSendingOutreach] = useState(false)
  const [outreachSent, setOutreachSent] = useState(false)

  // Coach tab
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Status dropdown
  const [statusOpen, setStatusOpen] = useState(false)

  useEffect(() => {
    fetchLead()
  }, [id])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  async function fetchLead() {
    try {
      const res = await fetch(`/api/leads/${id}`)
      const data = await res.json()
      setLead(data.lead)
    } finally {
      setLoading(false)
    }
  }

  async function updateStatus(status: string) {
    setStatusOpen(false)
    const res = await fetch(`/api/leads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    const data = await res.json()
    setLead((prev) => prev ? { ...prev, status: data.lead.status } : prev)
  }

  async function generateWebsite() {
    setGeneratingWebsite(true)
    setWebsiteError('')
    try {
      const res = await fetch('/api/ai/generate-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: id }),
      })
      const data = await res.json()
      if (!res.ok) {
        setWebsiteError(data.error)
      } else {
        setLead((prev) => prev ? { ...prev, generatedWebsite: data.html } : prev)
      }
    } catch {
      setWebsiteError('Generation failed. Please try again.')
    } finally {
      setGeneratingWebsite(false)
    }
  }

  async function generateOutreach() {
    setGeneratingOutreach(true)
    try {
      const res = await fetch('/api/ai/generate-outreach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: id, channel: outreachChannel }),
      })
      const data = await res.json()
      if (data.subject) setOutreachSubject(data.subject)
      setOutreachContent(data.content)
    } finally {
      setGeneratingOutreach(false)
    }
  }

  async function sendOutreach() {
    setSendingOutreach(true)
    try {
      await fetch(`/api/leads/${id}/outreach`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: outreachChannel,
          subject: outreachSubject,
          content: outreachContent,
          status: 'sent',
          aiGenerated: true,
        }),
      })
      setOutreachSent(true)
      await fetchLead()
    } finally {
      setSendingOutreach(false)
    }
  }

  async function sendChat() {
    if (!chatInput.trim()) return
    const userMsg: ChatMsg = { role: 'user', content: chatInput }
    const newMessages = [...chatMessages, userMsg]
    setChatMessages(newMessages)
    setChatInput('')
    setChatLoading(true)
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: id, messages: newMessages }),
      })
      const data = await res.json()
      setChatMessages([...newMessages, { role: 'assistant', content: data.reply }])
    } finally {
      setChatLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
      </div>
    )
  }

  if (!lead) {
    return (
      <div className="p-8 text-center text-gray-400">
        Lead not found.{' '}
        <button onClick={() => router.back()} className="text-brand-400 hover:underline">
          Go back
        </button>
      </div>
    )
  }

  const tabs: { key: Tab; label: string; icon: typeof Globe }[] = [
    { key: 'overview', label: 'Overview', icon: MapPin },
    { key: 'website', label: 'Website Preview', icon: Globe },
    { key: 'outreach', label: 'Outreach', icon: Mail },
    { key: 'coach', label: 'AI Deal Coach', icon: Bot },
  ]

  return (
    <div className="p-8">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1.5 text-gray-400 hover:text-white text-sm mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">{lead.businessName}</h1>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-400">
              {lead.category}
            </span>
            {lead.rating && (
              <span className="flex items-center gap-1 text-xs text-amber-400">
                <Star className="w-3 h-3 fill-amber-400" />
                {lead.rating} ({lead.reviewCount} reviews)
              </span>
            )}
            <div className="flex items-center gap-1 text-xs text-red-400">
              <Globe className="w-3 h-3" /> No website
            </div>
          </div>
        </div>

        {/* Status picker */}
        <div className="relative flex-shrink-0">
          <button
            onClick={() => setStatusOpen(!statusOpen)}
            className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm hover:border-gray-600 transition-colors"
          >
            <StatusBadge status={lead.status} />
            <ChevronDown className="w-3 h-3 text-gray-400" />
          </button>
          {statusOpen && (
            <div className="absolute right-0 mt-1 w-44 bg-gray-900 border border-gray-700 rounded-lg shadow-xl z-10 overflow-hidden">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => updateStatus(s)}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-800 transition-colors ${
                    lead.status === s ? 'text-white' : 'text-gray-400'
                  }`}
                >
                  {s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-800 mb-6">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === key
                ? 'border-brand-500 text-white'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-gray-300">Contact Info</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 text-gray-300">
                <MapPin className="w-4 h-4 text-gray-500" />
                {lead.address}, {lead.city}, {lead.state}
              </div>
              {lead.phone && (
                <div className="flex items-center gap-3 text-gray-300">
                  <Phone className="w-4 h-4 text-gray-500" />
                  {lead.phone}
                </div>
              )}
              {lead.email && (
                <div className="flex items-center gap-3 text-gray-300">
                  <Mail className="w-4 h-4 text-gray-500" />
                  {lead.email}
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <h2 className="text-sm font-semibold text-gray-300 mb-4">
              Outreach History ({lead.outreachMessages.length})
            </h2>
            {lead.outreachMessages.length === 0 ? (
              <p className="text-gray-500 text-sm">
                No outreach sent yet.{' '}
                <button onClick={() => setTab('outreach')} className="text-brand-400 hover:underline">
                  Create one →
                </button>
              </p>
            ) : (
              <div className="space-y-2">
                {lead.outreachMessages.map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-3 h-3 text-gray-500" />
                      <span className="text-gray-300 capitalize">{m.channel}</span>
                      {m.subject && (
                        <span className="text-gray-500 truncate max-w-[200px]">— {m.subject}</span>
                      )}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      m.status === 'sent' ? 'bg-green-900 text-green-400' : 'bg-gray-800 text-gray-400'
                    }`}>
                      {m.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Website tab */}
      {tab === 'website' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-400">
              AI-generated website preview for {lead.businessName}
            </p>
            <button
              onClick={generateWebsite}
              disabled={generatingWebsite}
              className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {generatingWebsite ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
              ) : (
                <><RefreshCw className="w-4 h-4" /> {lead.generatedWebsite ? 'Regenerate' : 'Generate Website'}</>
              )}
            </button>
          </div>
          {websiteError && (
            <div className="mb-4 p-4 bg-red-900/30 border border-red-800 rounded-lg text-red-400 text-sm">
              {websiteError}
            </div>
          )}
          {lead.generatedWebsite ? (
            <div className="bg-white rounded-xl overflow-hidden border border-gray-700" style={{ height: '70vh' }}>
              <iframe
                srcDoc={lead.generatedWebsite}
                className="w-full h-full"
                title={`${lead.businessName} website preview`}
                sandbox="allow-scripts"
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 bg-gray-900 border border-gray-800 rounded-xl">
              <div className="text-center">
                <Globe className="w-12 h-12 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-400 text-sm">Click &quot;Generate Website&quot; to create an AI-built preview</p>
                <p className="text-gray-600 text-xs mt-1">Uses Claude AI to build a complete, professional site</p>
              </div>
            </div>
          )}
          {lead.generatedWebsite && (
            <div className="mt-3 flex gap-3">
              <button
                onClick={() => {
                  const blob = new Blob([lead.generatedWebsite!], { type: 'text/html' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `${lead.businessName.replace(/\s+/g, '-').toLowerCase()}.html`
                  a.click()
                }}
                className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-white text-sm rounded-lg transition-colors"
              >
                <ExternalLink className="w-4 h-4" /> Download HTML
              </button>
            </div>
          )}
        </div>
      )}

      {/* Outreach tab */}
      {tab === 'outreach' && (
        <div className="max-w-2xl">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <div className="flex gap-2 mb-5">
              {(['email', 'sms', 'call_script'] as const).map((ch) => (
                <button
                  key={ch}
                  onClick={() => { setOutreachChannel(ch); setOutreachContent(''); setOutreachSubject('') }}
                  className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-colors capitalize ${
                    outreachChannel === ch
                      ? 'bg-brand-600 text-white'
                      : 'bg-gray-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {ch === 'call_script' ? 'Call Script' : ch.toUpperCase()}
                </button>
              ))}
            </div>

            {outreachChannel === 'email' && (
              <input
                type="text"
                placeholder="Email subject"
                value={outreachSubject}
                onChange={(e) => setOutreachSubject(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 mb-3"
              />
            )}

            <textarea
              placeholder={`Write your ${outreachChannel} message here, or use AI to generate one…`}
              value={outreachContent}
              onChange={(e) => setOutreachContent(e.target.value)}
              rows={10}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 resize-none"
            />

            <div className="flex gap-3 mt-4">
              <button
                onClick={generateOutreach}
                disabled={generatingOutreach}
                className="flex items-center gap-2 px-4 py-2 bg-purple-700 hover:bg-purple-600 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {generatingOutreach ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
                ) : (
                  <><Bot className="w-4 h-4" /> AI Generate</>
                )}
              </button>
              <button
                onClick={sendOutreach}
                disabled={sendingOutreach || !outreachContent.trim() || outreachSent}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors disabled:opacity-60 ${
                  outreachSent
                    ? 'bg-green-800 text-green-400 cursor-default'
                    : 'bg-brand-600 hover:bg-brand-500 text-white'
                }`}
              >
                {outreachSent ? (
                  <><Check className="w-4 h-4" /> Saved</>
                ) : (
                  <><Send className="w-4 h-4" /> {sendingOutreach ? 'Saving…' : 'Save & Mark Sent'}</>
                )}
              </button>
            </div>
          </div>

          {/* Previous outreach */}
          {lead.outreachMessages.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Previous Messages</h3>
              <div className="space-y-3">
                {lead.outreachMessages.map((m) => (
                  <div key={m.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-gray-400 capitalize">{m.channel}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        m.status === 'sent' ? 'bg-green-900 text-green-400' : 'bg-gray-800 text-gray-400'
                      }`}>{m.status}</span>
                    </div>
                    {m.subject && <p className="text-sm font-medium text-white mb-1">{m.subject}</p>}
                    <p className="text-sm text-gray-400 whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Deal Coach tab */}
      {tab === 'coach' && (
        <div className="max-w-2xl">
          <div className="bg-gray-900 border border-gray-800 rounded-xl flex flex-col" style={{ height: '60vh' }}>
            <div className="px-4 py-3 border-b border-gray-800 flex items-center gap-2">
              <Bot className="w-4 h-4 text-brand-400" />
              <span className="text-sm font-medium text-white">AI Deal Coach</span>
              <span className="text-xs text-gray-500">— helping you close {lead.businessName}</span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.length === 0 && (
                <div className="text-center py-8">
                  <Bot className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                  <p className="text-gray-400 text-sm">Ask me anything about closing this deal.</p>
                  <div className="mt-4 flex flex-wrap gap-2 justify-center">
                    {[
                      'How do I approach this business?',
                      'Draft a follow-up email',
                      'Handle the "too expensive" objection',
                      'What pricing should I offer?',
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => { setChatInput(prompt); }}
                        className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-full transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {chatMessages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-brand-600 text-white rounded-br-sm'
                        : 'bg-gray-800 text-gray-200 rounded-bl-sm'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-800 rounded-xl px-4 py-3">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-4 border-t border-gray-800">
              <form
                onSubmit={(e) => { e.preventDefault(); sendChat() }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask your AI coach…"
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
                />
                <button
                  type="submit"
                  disabled={chatLoading || !chatInput.trim()}
                  className="px-3 py-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
