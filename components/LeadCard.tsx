'use client'

import { useState } from 'react'
import { Star, Phone, MapPin, Globe, PlusCircle, Check } from 'lucide-react'

interface LeadCardProps {
  businessName: string
  category: string
  address: string
  city: string
  state: string
  phone?: string
  rating?: number
  reviewCount?: number
  googlePlaceId: string
  onAdd: (data: object) => Promise<void>
}

export default function LeadCard({
  businessName,
  category,
  address,
  city,
  state,
  phone,
  rating,
  reviewCount,
  googlePlaceId,
  onAdd,
}: LeadCardProps) {
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)

  async function handleAdd() {
    setAdding(true)
    await onAdd({ businessName, category, address, city, state, phone, rating, reviewCount, googlePlaceId, hasWebsite: false })
    setAdded(true)
    setAdding(false)
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition-colors">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="font-semibold text-white text-sm">{businessName}</h3>
          <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-400">
            {category}
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs text-amber-400 flex-shrink-0">
          <Star className="w-3 h-3 fill-amber-400" />
          <span className="font-medium">{rating?.toFixed(1) ?? '—'}</span>
          {reviewCount && <span className="text-gray-500">({reviewCount})</span>}
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-gray-400 mb-4">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3 h-3 flex-shrink-0" />
          <span>{address}, {city}, {state}</span>
        </div>
        {phone && (
          <div className="flex items-center gap-1.5">
            <Phone className="w-3 h-3 flex-shrink-0" />
            <span>{phone}</span>
          </div>
        )}
        <div className="flex items-center gap-1.5 text-red-400">
          <Globe className="w-3 h-3 flex-shrink-0" />
          <span>No website found</span>
        </div>
      </div>

      <button
        onClick={handleAdd}
        disabled={adding || added}
        className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${
          added
            ? 'bg-green-900 text-green-400 cursor-default'
            : 'bg-brand-600 hover:bg-brand-500 text-white disabled:opacity-60'
        }`}
      >
        {added ? (
          <><Check className="w-4 h-4" /> Added to Pipeline</>
        ) : (
          <><PlusCircle className="w-4 h-4" /> {adding ? 'Adding…' : 'Add to Pipeline'}</>
        )}
      </button>
    </div>
  )
}
