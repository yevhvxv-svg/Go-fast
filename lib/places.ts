export interface PlacesSearchResult {
  googlePlaceId: string
  businessName: string
  address: string
  city: string
  state: string
  phone?: string
  category: string
  hasWebsite: boolean
  existingWebsite?: string
  rating?: number
  reviewCount?: number
}

export async function searchBusinessesWithoutWebsites(
  query: string,
  location: string,
  radius = 10000
): Promise<PlacesSearchResult[]> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY

  if (!apiKey) {
    return getMockResults(query, location)
  }

  try {
    const searchUrl = new URL('https://maps.googleapis.com/maps/api/place/textsearch/json')
    searchUrl.searchParams.set('query', `${query} in ${location}`)
    searchUrl.searchParams.set('key', apiKey)

    const searchRes = await fetch(searchUrl.toString())
    const searchData = await searchRes.json()

    if (searchData.status !== 'OK') {
      console.warn('Google Places API error:', searchData.status)
      return getMockResults(query, location)
    }

    const results: PlacesSearchResult[] = []

    for (const place of searchData.results.slice(0, 20)) {
      const detailUrl = new URL('https://maps.googleapis.com/maps/api/place/details/json')
      detailUrl.searchParams.set('place_id', place.place_id)
      detailUrl.searchParams.set('fields', 'name,formatted_address,formatted_phone_number,website,rating,user_ratings_total,address_components,types')
      detailUrl.searchParams.set('key', apiKey)

      const detailRes = await fetch(detailUrl.toString())
      const detailData = await detailRes.json()
      const detail = detailData.result

      const hasWebsite = !!detail.website
      if (hasWebsite) continue

      const addressComponents: Array<{ long_name: string; short_name: string; types: string[] }> =
        detail.address_components || []
      const city =
        addressComponents.find((c) => c.types.includes('locality'))?.long_name || ''
      const state =
        addressComponents.find((c) => c.types.includes('administrative_area_level_1'))
          ?.short_name || ''

      results.push({
        googlePlaceId: place.place_id,
        businessName: detail.name,
        address: detail.formatted_address?.split(',')[0] || '',
        city,
        state,
        phone: detail.formatted_phone_number,
        category: (detail.types?.[0] || 'business')
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c: string) => c.toUpperCase()),
        hasWebsite: false,
        rating: detail.rating,
        reviewCount: detail.user_ratings_total,
      })
    }

    return results
  } catch (err) {
    console.error('Google Places search failed, using mock data:', err)
    return getMockResults(query, location)
  }
}

function getMockResults(query: string, location: string): PlacesSearchResult[] {
  const [city = 'Dallas', state = 'TX'] = location.split(',').map((s) => s.trim())
  const category = query
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/s$/, '')

  const names = generateBusinessNames(category)

  return names.map((name, i) => ({
    googlePlaceId: `mock-search-${Date.now()}-${i}`,
    businessName: name,
    address: `${100 + i * 111} ${['Main St', 'Oak Ave', 'Elm Blvd', 'Park Rd', 'Commerce Dr'][i % 5]}`,
    city,
    state,
    phone: `(${Math.floor(Math.random() * 900) + 100}) 555-${String(Math.floor(Math.random() * 9000) + 1000)}`,
    category,
    hasWebsite: false,
    rating: parseFloat((4 + Math.random()).toFixed(1)),
    reviewCount: Math.floor(Math.random() * 300) + 20,
  }))
}

function generateBusinessNames(category: string): string[] {
  const prefixes = ['City', 'Premier', 'Quality', 'Family', 'Pro', 'Elite', 'Trusted', 'Local']
  const suffixes = ['Services', 'Solutions', 'Experts', 'Pros', 'Co.', 'LLC', 'Group', 'Team']
  const personal = ['Johnson\'s', 'Smith\'s', 'Garcia\'s', 'Brown\'s', 'Davis\'s']

  return [
    `${personal[0]} ${category}`,
    `${prefixes[0]} ${category} ${suffixes[0]}`,
    `${prefixes[1]} ${category}`,
    `${personal[1]} ${category} ${suffixes[2]}`,
    `${prefixes[2]} ${category} ${suffixes[1]}`,
    `${personal[2]} ${category}`,
    `${prefixes[4]} ${category} ${suffixes[0]}`,
    `${prefixes[5]} ${category} ${suffixes[4]}`,
  ]
}
