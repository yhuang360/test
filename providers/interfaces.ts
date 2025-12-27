// Provider abstraction interfaces
// This allows switching between mock and real implementations via environment variables

import { PriorArtHit, SearchFilters, SearchProfile } from '@/types'
import { CandidateConcept, IdeaBrief } from '@/types'
import { PatentabilityReport } from '@/types'

/**
 * Prior Art Provider Interface
 * Handles patent database searches and prior art retrieval
 */
export interface PriorArtProvider {
  /**
   * Search for prior art patents
   */
  search(query: string, filters: SearchFilters, maxResults?: number): Promise<PriorArtHit[]>

  /**
   * Search using a search profile with expanded terms
   */
  searchWithProfile(profile: SearchProfile, filters: SearchFilters): Promise<PriorArtHit[]>

  /**
   * Get patent details by publication number
   */
  getPatent(publicationNumber: string): Promise<PriorArtHit | null>

  /**
   * Get similar patents to a given patent
   */
  getSimilarPatents(patentId: string, maxResults?: number): Promise<PriorArtHit[]>
}

/**
 * LLM Provider Interface
 * Handles all LLM-based operations (brainstorming, claim generation, etc.)
 */
export interface LLMProvider {
  /**
   * Generate candidate inventions from a problem statement
   */
  generateCandidates(brief: IdeaBrief): Promise<CandidateConcept[]>

  /**
   * Evaluate patentability and generate report
   */
  evaluatePatentability(
    candidate: CandidateConcept,
    priorArt: PriorArtHit[]
  ): Promise<PatentabilityReport>

  /**
   * Generate patent claims
   */
  generateClaims(
    candidate: CandidateConcept,
    claimType: 'system' | 'method' | 'device' | 'composition',
    targetScope: 'broad' | 'medium' | 'narrow'
  ): Promise<{ independentClaim: string; dependentClaims: string[]; definitions: Record<string, string> }>

  /**
   * Analyze image/drawing to extract machine components
   */
  analyzeDrawing(imageUrl: string, description?: string): Promise<{ components: Array<{ name: string; type: string; description?: string }> }>

  /**
   * Analyze an invention idea and generate structured analysis
   */
  analyzeIdea(params: {
    industry: string
    ideaText: string
    constraints?: string[]
    targetUsers?: string[]
    useCases?: string[]
    competitors?: Array<{ name: string; product?: string; url?: string; notes?: string }>
  }): Promise<import('@/lib/schemas').IdeaAnalysis>

  /**
   * Refine patent claims
   */
  refineClaims(claim: string): Promise<{
    checks: Array<{ type: string; passed: boolean; issue?: string; suggestion?: string }>
    alternativeVersions?: {
      broader?: string
      defensible?: string
      implementationSpecific?: string
    }
  }>
}

/**
 * Trend Provider Interface
 * Handles trend analysis for patent potential scoring
 */
export interface TrendProvider {
  /**
   * Analyze trend tailwind for a given technology area
   */
  analyzeTrend(industry: string, keywords: string[]): Promise<{
    score: number // 1-5
    explanation: string
    metrics: {
      publicationVelocity?: number
      patentFilingVelocity?: number
      fundingNewsVelocity?: number
      keywordFrequencyGrowth?: number
      sources?: string[]
      keywords?: string[]
    }
  }>
}

/**
 * CPC Provider Interface
 * Handles CPC code operations and searches
 */
export interface CPCProvider {
  /**
   * Get CPC codes for a given technology description
   */
  getCPCCodes(description: string, industry?: string): Promise<string[]>

  /**
   * Expand CPC codes to related codes
   */
  expandCPCCodes(cpcCodes: string[]): Promise<string[]>

  /**
   * Search patents by CPC codes
   */
  searchByCPC(cpcCodes: string[], filters?: SearchFilters): Promise<PriorArtHit[]>
}



