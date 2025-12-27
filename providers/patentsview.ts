// PatentsView API provider implementation
// See: https://patentsview.org/apis/api-query-language

import { PriorArtProvider } from './interfaces'
import { PriorArtHit, SearchFilters, SearchProfile } from '@/types'

interface PatentsViewPatent {
  patent_id: string
  patent_title?: string
  patent_date?: string
  patent_abstract?: string
  assignees?: Array<{
    assignee_organization?: string
  }>
  cpc_current?: Array<{
    cpc_section?: string
    cpc_class?: string
    cpc_subclass?: string
    cpc_group?: string
    cpc_subgroup?: string
  }>
}

interface PatentsViewResponse {
  error: boolean
  count: number
  total_hits: number
  patents?: PatentsViewPatent[]
}

export class PatentsViewProvider implements PriorArtProvider {
  private apiKey: string
  private baseUrl = 'https://search.patentsview.org/api/v1'

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('PatentsView API key is required')
    }
    this.apiKey = apiKey
  }

  async search(
    query: string,
    filters: SearchFilters,
    maxResults: number = 25
  ): Promise<PriorArtHit[]> {
    const and: any[] = [
      // Use _text_all for full-text search on abstract (more performant)
      {
        _or: [
          { _text_all: { patent_abstract: query } },
          { _text_all: { patent_title: query } },
        ],
      },
    ]

    // Add date range filters
    if (filters.dateRange?.start) {
      and.push({ _gte: { patent_date: filters.dateRange.start } })
    }
    if (filters.dateRange?.end) {
      and.push({ _lte: { patent_date: filters.dateRange.end } })
    }

    // Add assignee filters
    if (filters.assignees && filters.assignees.length > 0) {
      and.push({
        'assignees.assignee_organization': filters.assignees,
      })
    }

    const body = {
      q: { _and: and },
      f: [
        'patent_id',
        'patent_title',
        'patent_date',
        'patent_abstract',
        'assignees.assignee_organization',
        'cpc_current.cpc_section',
        'cpc_current.cpc_class',
        'cpc_current.cpc_subclass',
        'cpc_current.cpc_group',
        'cpc_current.cpc_subgroup',
      ],
      s: [{ patent_date: 'desc' }, { patent_id: 'asc' }],
      o: {
        size: Math.min(maxResults, 1000), // Max 1000 per request
        exclude_withdrawn: true,
      },
    }

    const response = await this.makeRequest('/patent/', body)

    if (!response.patents) {
      return []
    }

    return this.convertToPriorArtHits(response.patents)
  }

  async searchWithProfile(
    profile: SearchProfile,
    filters: SearchFilters
  ): Promise<PriorArtHit[]> {
    // Combine keywords, structural elements, and functional elements
    const searchTerms = [
      ...profile.keywords,
      ...profile.structuralElements,
      ...profile.functionalElements,
    ].join(' ')

    const and: any[] = [
      {
        _or: [
          { _text_all: { patent_abstract: searchTerms } },
          { _text_all: { patent_title: searchTerms } },
        ],
      },
    ]

    // Add CPC filters if available
    if (profile.cpcCodes && profile.cpcCodes.length > 0) {
      // PatentsView uses nested field format: cpc_current.cpc_subclass
      // We'll match on subclass for now
      const cpcConditions = profile.cpcCodes.map((code) => {
        // Handle different CPC code formats
        // If code is like "H04L29/08", extract the subclass part
        const parts = code.split('/')
        if (parts.length > 0) {
          return { 'cpc_current.cpc_subclass': parts[0] }
        }
        return { 'cpc_current.cpc_subclass': code }
      })
      if (cpcConditions.length === 1) {
        and.push(cpcConditions[0])
      } else if (cpcConditions.length > 1) {
        and.push({ _or: cpcConditions })
      }
    }

    // Add date range filters
    if (filters.dateRange?.start) {
      and.push({ _gte: { patent_date: filters.dateRange.start } })
    }
    if (filters.dateRange?.end) {
      and.push({ _lte: { patent_date: filters.dateRange.end } })
    }

    const body = {
      q: { _and: and },
      f: [
        'patent_id',
        'patent_title',
        'patent_date',
        'patent_abstract',
        'assignees.assignee_organization',
        'cpc_current.cpc_section',
        'cpc_current.cpc_class',
        'cpc_current.cpc_subclass',
        'cpc_current.cpc_group',
        'cpc_current.cpc_subgroup',
      ],
      s: [{ patent_date: 'desc' }, { patent_id: 'asc' }],
      o: {
        size: 100, // Default size for profile searches
        exclude_withdrawn: true,
      },
    }

    const response = await this.makeRequest('/patent/', body)

    if (!response.patents) {
      return []
    }

    return this.convertToPriorArtHits(response.patents)
  }

  async getPatent(publicationNumber: string): Promise<PriorArtHit | null> {
    const body = {
      q: { patent_id: publicationNumber },
      f: [
        'patent_id',
        'patent_title',
        'patent_date',
        'patent_abstract',
        'assignees.assignee_organization',
        'cpc_current.cpc_section',
        'cpc_current.cpc_class',
        'cpc_current.cpc_subclass',
        'cpc_current.cpc_group',
        'cpc_current.cpc_subgroup',
      ],
      o: {
        size: 1,
        exclude_withdrawn: true,
      },
    }

    const response = await this.makeRequest('/patent/', body)

    if (!response.patents || response.patents.length === 0) {
      return null
    }

    const hits = this.convertToPriorArtHits(response.patents)
    return hits[0] || null
  }

  async getSimilarPatents(
    patentId: string,
    maxResults: number = 5
  ): Promise<PriorArtHit[]> {
    // Get the patent first to extract CPC codes
    const patent = await this.getPatent(patentId)
    if (!patent || !patent.cpcCodes || patent.cpcCodes.length === 0) {
      return []
    }

    // Search for patents with similar CPC codes
    const cpcConditions = patent.cpcCodes.map((code) => ({
      'cpc_current.cpc_subclass': code.split('/')[0] || code,
    }))

    const body = {
      q: {
        _and: [
          { _or: cpcConditions },
          { _neq: { patent_id: patentId } }, // Exclude the original patent
        ],
      },
      f: [
        'patent_id',
        'patent_title',
        'patent_date',
        'patent_abstract',
        'assignees.assignee_organization',
        'cpc_current.cpc_section',
        'cpc_current.cpc_class',
        'cpc_current.cpc_subclass',
      ],
      s: [{ patent_date: 'desc' }, { patent_id: 'asc' }],
      o: {
        size: Math.min(maxResults, 100),
        exclude_withdrawn: true,
      },
    }

    const response = await this.makeRequest('/patent/', body)

    if (!response.patents) {
      return []
    }

    return this.convertToPriorArtHits(response.patents)
  }

  private async makeRequest(endpoint: string, body: any): Promise<PatentsViewResponse> {
    const url = `${this.baseUrl}${endpoint}`

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'X-Api-Key': this.apiKey,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After')
      throw new Error(
        `Rate limit exceeded (45 requests/minute). Retry after ${retryAfter || '60'} seconds.`
      )
    }

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`PatentsView API error: ${response.status} - ${errorText.slice(0, 200)}`)
    }

    return response.json()
  }

  private convertToPriorArtHits(patents: PatentsViewPatent[]): PriorArtHit[] {
    return patents.map((patent) => {
      // Extract CPC codes
      const cpcCodes: string[] = []
      if (patent.cpc_current) {
        patent.cpc_current.forEach((cpc) => {
          if (cpc.cpc_section && cpc.cpc_class && cpc.cpc_subclass) {
            // Format as "H04L29" (section + class + subclass)
            const code = `${cpc.cpc_section}${cpc.cpc_class}${cpc.cpc_subclass}`
            if (cpc.cpc_group) {
              // Add group if available: "H04L29/08"
              cpcCodes.push(`${code}/${cpc.cpc_group}`)
            } else {
              cpcCodes.push(code)
            }
          }
        })
      }

      // Get assignee
      const assignee =
        patent.assignees && patent.assignees.length > 0
          ? patent.assignees[0].assignee_organization
          : undefined

      // Generate URL
      const url = `https://patentsview.org/patent/${patent.patent_id}`

      return {
        id: patent.patent_id,
        title: patent.patent_title || 'Untitled Patent',
        publicationNumber: patent.patent_id,
        publicationDate: patent.patent_date,
        assignee,
        relevance: 1.0, // PatentsView doesn't provide relevance scores
        summary: patent.patent_abstract || '',
        keyPassages: patent.patent_abstract
          ? [patent.patent_abstract.substring(0, 500)]
          : [],
        cpcCodes: cpcCodes.length > 0 ? Array.from(new Set(cpcCodes)) : undefined,
        url,
      }
    })
  }
}

