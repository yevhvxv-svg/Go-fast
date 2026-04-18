'use client'

import { useState } from 'react'
import { Search, Loader2, MapPin, Filter } from 'lucide-react'
import LeadCard from '@/components/LeadCard'

interface SearchResult {
  googlePlaceId: string
  businessName: string
  category: string
  address: string
  city: string
  state: string
  phone?: string
  rating?: number
  reviewCount?: number
  hasWebsite: boolean
}

const CATEGORIES = [
  'Plumbers', 'Electricians', 'HVAC', 'Roofers', 'Landscaping',
  'Auto Repair', 'Dentists', 'Chiropractors', 'Restaurants',
  'Hair Salons', 'Gyms', 'Cleaners', 'Pet Grooming', 'Lawyers',
]

export default function LeadsPage() {
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState('')

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim() || !location.trim()) return
    setLoading(true)
    setError('')
    setSearched(true)
    try {
      const res = await fetch(
        `/api/search?query=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}`
      )
      const data = await res.json()
      setResults(data.results ?? [])
    } catch {
      setError('Search failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function addLead(lead: object) {
    await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lead),
    })
  }

  function useCategory(cat: string) {
    setQuery(cat)
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Search className="w-6 h-6 text-brand-400" />
          Find Leads
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Discover local businesses without websites — your best prospects.
        </p>
      </div>

      {/* Search form */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Business type (e.g. plumbers, dentists)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
            />
          </div>
          <div className="flex-1 relative">
            <MapPin className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="City, State (e.g. Dallas, TX)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim() || !location.trim()}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 flex-shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        {/* Quick category picks */}
        <div className="mt-4">
          <p className="text-xs text-gray-500 mb-2">Quick categories:</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => useCategory(cat)}
                className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                  query === cat
                    ? 'bg-brand-600 border-brand-500 text-white'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-4 bg-red-900/30 border border-red-800 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Results */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-brand-400 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">Scanning for businesses without websites…</p>
          </div>
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="text-center py-20">
          <p className="text-gray-400">No businesses found. Try a different category or location.</p>
        </div>
      )}

      {!loading && results.length > 0 && (
        <>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-400">
              Found <span className="text-white font-semibold">{results.length}</span> businesses without websites
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {results.map((r) => (
              <LeadCard
                key={r.googlePlaceId}
                {...r}
                onAdd={addLead}
              />
            ))}
          </div>
        </>
      )}

      {!searched && (
        <div className="text-center py-20">
          <Search className="w-12 h-12 text-gray-700 mx-auto mb-4" />
          <p className="text-gray-400">Enter a business type and location to find prospects.</p>
          <p className="text-gray-600 text-sm mt-2">
            No Google Places API key? Realistic demo data will be shown.
          </p>
        </div>
      )}
    </div>
  )
}
