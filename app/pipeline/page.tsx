'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { GitBranch, Star, MapPin, Loader2, Globe, Mail } from 'lucide-react'

interface Lead {
  id: string
  businessName: string
  category: string
  city: string
  state: string
  rating?: number
  status: string
  _count: { outreachMessages: number }
}

const STAGES = [
  { key: 'new', label: 'New', color: 'border-gray-600' },
  { key: 'contacted', label: 'Contacted', color: 'border-blue-600' },
  { key: 'interested', label: 'Interested', color: 'border-purple-600' },
  { key: 'proposal_sent', label: 'Proposal Sent', color: 'border-yellow-600' },
  { key: 'negotiating', label: 'Negotiating', color: 'border-orange-600' },
  { key: 'closed_won', label: 'Won', color: 'border-green-600' },
  { key: 'closed_lost', label: 'Lost', color: 'border-red-600' },
]

export default function PipelinePage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [dragging, setDragging] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/leads')
      .then((r) => r.json())
      .then((d) => setLeads(d.leads))
      .finally(() => setLoading(false))
  }, [])

  async function moveToStage(leadId: string, status: string) {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)))
    await fetch(`/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
  }

  function handleDragStart(e: React.DragEvent, leadId: string) {
    e.dataTransfer.setData('leadId', leadId)
    setDragging(leadId)
  }

  function handleDrop(e: React.DragEvent, status: string) {
    e.preventDefault()
    const leadId = e.dataTransfer.getData('leadId')
    if (leadId) moveToStage(leadId, status)
    setDragging(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-brand-400" />
      </div>
    )
  }

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <GitBranch className="w-6 h-6 text-brand-400" />
          Pipeline
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Drag leads between stages to track deals. {leads.length} total leads.
        </p>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 flex-1">
        {STAGES.map(({ key, label, color }) => {
          const stageLeads = leads.filter((l) => l.status === key)
          return (
            <div
              key={key}
              className="flex-shrink-0 w-64"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, key)}
            >
              <div className={`flex items-center justify-between px-3 py-2 mb-3 border-l-4 ${color} bg-gray-900 rounded-lg`}>
                <span className="text-sm font-semibold text-white">{label}</span>
                <span className="text-xs text-gray-400 bg-gray-800 px-2 py-0.5 rounded-full">
                  {stageLeads.length}
                </span>
              </div>

              <div className="space-y-2 min-h-[200px]">
                {stageLeads.map((lead) => (
                  <div
                    key={lead.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, lead.id)}
                    className={`bg-gray-900 border border-gray-800 rounded-lg p-3 cursor-grab active:cursor-grabbing hover:border-gray-700 transition-all ${
                      dragging === lead.id ? 'opacity-50 scale-95' : ''
                    }`}
                  >
                    <Link href={`/leads/${lead.id}`} onClick={(e) => e.stopPropagation()}>
                      <p className="text-sm font-medium text-white hover:text-brand-300 transition-colors mb-1">
                        {lead.businessName}
                      </p>
                    </Link>
                    <p className="text-xs text-gray-500 mb-2">{lead.category}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-500 flex-wrap">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-2.5 h-2.5" />
                        {lead.city}
                      </span>
                      {lead.rating && (
                        <span className="flex items-center gap-1 text-amber-500">
                          <Star className="w-2.5 h-2.5 fill-amber-500" />
                          {lead.rating}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      {lead._count.outreachMessages > 0 && (
                        <span className="flex items-center gap-1 text-xs text-blue-400">
                          <Mail className="w-2.5 h-2.5" />
                          {lead._count.outreachMessages}
                        </span>
                      )}
                    </div>
                  </div>
                ))}

                {stageLeads.length === 0 && (
                  <div className="border-2 border-dashed border-gray-800 rounded-lg h-24 flex items-center justify-center">
                    <p className="text-xs text-gray-700">Drop here</p>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
