// Core data types for the patentability assessment system

export type Industry =
  | 'Generalist'
  | 'Agricultural and Food Technology'
  | 'AI'
  | 'Automotive, transportation, and aerospace'
  | 'Business methods'
  | 'Chemical and materials science'
  | 'Consumer goods'
  | 'Digital communication and telecommunications'
  | 'Electronics and electrical engineering'
  | 'Energy and clean technology'
  | 'Mechanical, industrial, and manufacturing'
  | 'Medical devices and healthcare technologies'
  | 'Pharmaceuticals, biotechnology, and life sciences'
  | 'Semiconductors'
  | 'Software and computer technology'

export interface IdeaBrief {
  id: string
  industry: Industry
  problemStatement: string
  constraints?: string // cost, latency, materials, regulations
  targetUsers?: string
  useCases?: string
  knownCompetitors?: CompetitorInput[]
  designNotes?: string
  sketches?: string
  drawingUrl?: string // URL to uploaded drawing
  drawingComponents?: MachineComponent[] // Extracted components from drawing
  architecture?: string[]
  createdAt: Date
  updatedAt: Date
}

export interface MachineComponent {
  name: string
  type: string
  description?: string
  position?: { x: number; y: number }
  connections?: string[] // IDs of connected components
}

export interface CompetitorInput {
  companyName: string
  productLinks?: string[]
  keywords?: string[]
}

export interface CandidateConcept {
  id: string
  briefId: string
  problem: string
  solution: string
  novelHook: string
  implementationSketch: string
  potentialClaimElements: string[]
  ranking: PatentPotentialRanking
  createdAt: Date
}

export interface PatentPotentialRanking {
  overallScore: number // 0-5
  trendTailwind: {
    score: number // 1-5
    explanation: string
    metrics?: TrendMetrics
  }
  competitorWhitespace: {
    score: number // 1-5
    explanation: string
    competitorMappings?: CompetitorMapping[]
  }
  priorArtDistance: {
    score: number // 1-5
    explanation: string
    topPriorArt?: PriorArtHit[]
  }
  // Formula: 0.35*T + 0.25*C + 0.40*P
}

export interface TrendMetrics {
  publicationVelocity?: number
  patentFilingVelocity?: number
  fundingNewsVelocity?: number
  keywordFrequencyGrowth?: number
  sources?: string[]
  keywords?: string[]
}

export interface CompetitorMapping {
  competitor: string
  overlapFeatures: string[]
  unaddressedPains: string[]
  differentiators: string[]
}

export interface PriorArtHit {
  id: string
  title: string
  publicationNumber?: string
  publicationDate?: string
  assignee?: string
  relevance: number // 0-1
  summary: string
  keyPassages?: string[]
  cpcCodes?: string[]
  url?: string
}

export interface PatentabilityReport {
  id: string
  conceptId: string
  jurisdictions: ('USPTO' | 'EPO')[]
  timeRange?: {
    start?: string
    end?: string
  }
  excludedAssignees?: string[]
  excludedInventors?: string[]
  closestPriorArt: PriorArtHit[]
  noveltyAssessment: NoveltyAssessment
  inventiveStepAssessment: InventiveStepAssessment
  strengtheningSuggestions: StrengtheningSuggestion[]
  createdAt: Date
}

export interface NoveltyAssessment {
  isAnticipated: boolean
  anticipatingReference?: PriorArtHit
  reasoning: string
  featureComparison?: FeatureComparison[]
}

export interface FeatureComparison {
  feature: string
  taughtBy?: PriorArtHit
  notTaught: boolean
  notes: string
}

export interface InventiveStepAssessment {
  combinationRisk: CombinationRisk[]
  technicalEffect: string
  teachingAway: string
  nonObviousnessConclusion: string
}

export interface CombinationRisk {
  references: PriorArtHit[]
  canCombine: boolean
  reasoning: string
  rationale: string
}

export interface StrengtheningSuggestion {
  type: 'element' | 'constraint' | 'sequence' | 'dataStructure' | 'controlLogic'
  description: string
  scope: 'broad' | 'narrow'
  rationale: string
}

export interface SearchProfile {
  id: string
  conceptId: string
  structuralElements: string[]
  functionalElements: string[]
  cpcCodes?: string[]
  keywords: string[]
  synonyms: string[]
  queryExpansions: string[]
}

export interface SearchRun {
  id: string
  profileId: string
  query: string
  filters: SearchFilters
  results: PriorArtHit[]
  clusters?: Cluster[]
  createdAt: Date
}

export interface SearchFilters {
  jurisdictions?: string[]
  dateRange?: {
    start?: string
    end?: string
  }
  assignees?: string[]
  languages?: string[]
}

export interface Cluster {
  id: string
  theme: string
  patents: PriorArtHit[]
  tags: ('core mechanism' | 'implementation detail' | 'adjacent')[]
}

export interface EvidenceSet {
  id: string
  conceptId: string
  priorArtHits: PriorArtHit[]
  notes?: string
  createdAt: Date
}

export interface ClaimVersion {
  id: string
  conceptId: string
  claimType: 'system' | 'method' | 'device' | 'composition'
  targetScope: 'broad' | 'medium' | 'narrow'
  independentClaim: string
  dependentClaims: string[]
  definitions: Record<string, string>
  supportCheck: SupportCheck[]
  refinements?: ClaimRefinement[]
  createdAt: Date
  updatedAt: Date
}

export interface SupportCheck {
  element: string
  supported: boolean
  disclosureText?: string
  location?: string
}

export interface ClaimRefinement {
  version: string
  checks: RefinementCheck[]
  alternativeVersions?: {
    broader?: string
    defensible?: string
    implementationSpecific?: string
  }
}

export interface RefinementCheck {
  type:
    | 'patent eligible'
    | 'antecedent basis'
    | 'consistent terminology'
    | 'functional language'
    | 'unclear relative terms'
    | 'unity'
  passed: boolean
  issue?: string
  suggestion?: string
}

export interface DisclosureDoc {
  id: string
  conceptId: string
  title: string
  field: string
  background: string
  summary: string
  briefDescriptionDrawings?: string
  detailedDescription: string
  advantages: string
  exampleUseCases: string[]
  glossary: Record<string, string>
  claimSet?: string[]
  priorArtAppendix?: PriorArtHit[]
  diagrams?: string[]
  createdAt: Date
}

export interface Project {
  id: string
  name: string
  brief: IdeaBrief
  candidates: CandidateConcept[]
  selectedCandidateId?: string
  patentabilityReport?: PatentabilityReport
  searchRuns: SearchRun[]
  evidenceSet?: EvidenceSet
  claimVersions: ClaimVersion[]
  disclosureDoc?: DisclosureDoc
  createdAt: Date
  updatedAt: Date
}

// Job status for async operations
export type JobStatus = 'queued' | 'running' | 'done' | 'error'

export interface Job<T = any> {
  id: string
  status: JobStatus
  type: 'search' | 'brainstorm' | 'evaluate' | 'claims' | 'disclosure' | 'image_analysis'
  result?: T
  error?: string
  progress?: number // 0-100
  createdAt: Date
  updatedAt: Date
}

