import { NextRequest, NextResponse } from 'next/server'
import { PriorArtHit, SearchFilters, CandidateConcept } from '@/types'
import { getPriorArtProvider } from '@/providers'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { candidate, filters, query, profile }: {
      candidate?: CandidateConcept
      filters?: SearchFilters
      query?: string
      profile?: any
    } = body

    if (!candidate && !query) {
      return NextResponse.json({ error: 'Candidate or query is required' }, { status: 400 })
    }

    const priorArtProvider = getPriorArtProvider()

    // Build search query from candidate or use provided query
    let searchQuery: string
    if (query) {
      searchQuery = query
    } else if (candidate) {
      // Combine problem and solution for search
      searchQuery = `${candidate.problem} ${candidate.solution}`.trim()
    } else {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    let results: PriorArtHit[]

    // Use profile-based search if profile is provided
    if (profile) {
      results = await priorArtProvider.searchWithProfile(profile, filters || {})
    } else {
      // Regular search
      results = await priorArtProvider.search(searchQuery, filters || {}, 100)
    }

    return NextResponse.json({ results })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}





