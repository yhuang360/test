import { NextRequest, NextResponse } from 'next/server'
import { IdeaBrief, CandidateConcept, PatentPotentialRanking } from '@/types'
import { generateId } from '@/lib/utils'
import { getLLMProvider, getLLMProviderReason } from '@/providers'
import { getPriorArtProvider } from '@/providers'
import { calculatePatentPotential } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { brief }: { brief: IdeaBrief } = body

    if (!brief || !brief.problemStatement || !brief.industry) {
      return NextResponse.json(
        { error: 'Invalid brief data' },
        { status: 400 }
      )
    }

    const llmProvider = getLLMProvider()
    const providerName = llmProvider.constructor.name
    const isOpenAI = providerName === 'OpenAIProvider'
    const providerReason = getLLMProviderReason()

    console.log('[Brainstorm] Starting candidate generation for brief:', brief.id)
    console.log('[Brainstorm] brief.industry:', brief.industry)
    console.log('[Brainstorm] ideaText length:', (brief.problemStatement || '').length)
    console.log('[Brainstorm] Using provider:', providerName)
    console.log('[Brainstorm] Provider reason:', providerReason)
    console.log('[Brainstorm] OPENAI_API_KEY present?', !!process.env.OPENAI_API_KEY)

    // Generate candidates using LLM provider
    const candidates = await generateCandidates(brief)

    console.log('[Brainstorm] Generated', candidates.length, 'candidate(s)')

    return NextResponse.json({
      candidates,
      providerUsed: isOpenAI ? 'openai' : 'mock',
      candidateCount: candidates.length,
      // Debug fields to help identify environment issues
      envHasKey: !!process.env.OPENAI_API_KEY,
      providerName,
      providerReason,
      nodeEnv: process.env.NODE_ENV,
    })
  } catch (error) {
    console.error('[Brainstorm] Error:', error)
    return NextResponse.json(
      { 
        error: true,
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

async function generateCandidates(brief: IdeaBrief): Promise<CandidateConcept[]> {
  const llmProvider = getLLMProvider()

  try {
    // Use the provider's generateCandidates method (which internally uses analyzeIdea)
    const candidates = await llmProvider.generateCandidates(brief)
    
    console.log('[Brainstorm] Provider returned', candidates.length, 'candidate(s)')

    // Calculate ranking for each candidate (requires prior art search)
    // Re-use analyzeIdea result if possible, but for now calculate ranking separately
    const candidatesWithRanking = await Promise.all(
      candidates.map(async (candidate) => {
        // For ranking, we can use the candidate's novelHook and solution to build a search query
        // This avoids calling analyzeIdea again if we can extract enough info
        try {
          // Build a simpler ranking calculation using the candidate data
          const trendScore = await calculateTrendScore(brief)
          const competitorScore = await calculateCompetitorScore(brief, 1) // Use variant 1 as default
          
          // Quick prior art search using novelHook
          const priorArtProvider = getPriorArtProvider()
          const searchQuery = `${candidate.novelHook} ${candidate.solution.substring(0, 200)}`
          let priorArtResults: any[] = []
          try {
            priorArtResults = await priorArtProvider.search(searchQuery, {}, 5)
          } catch (e) {
            console.warn('[Brainstorm] Prior art search failed for ranking:', e)
          }
          
          const priorArtScore = calculatePriorArtDistanceScore(priorArtResults)
          
          const overallScore = Math.round(
            (0.35 * trendScore.score +
              0.25 * competitorScore.score +
              0.4 * priorArtScore.score) *
              100
          ) / 100

          return {
            ...candidate,
            ranking: {
              overallScore,
              trendTailwind: trendScore,
              competitorWhitespace: competitorScore,
              priorArtDistance: priorArtScore,
            },
          }
        } catch (rankingError) {
          console.warn('[Brainstorm] Ranking calculation failed for candidate:', rankingError)
          // Return candidate with zero ranking if calculation fails
          return candidate
        }
      })
    )

    return candidatesWithRanking
  } catch (error) {
    console.warn('[Brainstorm] LLM candidate generation failed, falling back to mock:', error)
    // Fall back to mock implementation if LLM fails
    return generateMockCandidates(brief)
  }
}

function formatImplementationSketch(sketch: {
  systemOverview: string
  components: Array<{ name: string; role: string; inputs: string[]; outputs: string[] }>
  steps: string[]
  alternativeEmbodiments: string[]
}): string {
  const parts = [
    sketch.systemOverview,
    '',
    'Components:',
    ...sketch.components.map(c => 
      `- ${c.name}: ${c.role}${c.inputs.length > 0 ? ` (Inputs: ${c.inputs.join(', ')})` : ''}${c.outputs.length > 0 ? ` (Outputs: ${c.outputs.join(', ')})` : ''}`
    ),
    '',
    'Steps:',
    ...sketch.steps.map((s, i) => `${i + 1}. ${s}`),
  ]

  if (sketch.alternativeEmbodiments.length > 0) {
    parts.push('', 'Alternative Embodiments:', ...sketch.alternativeEmbodiments.map(e => `- ${e}`))
  }

  return parts.join('\n')
}

async function calculateRankingFromAnalysis(
  analysis: import('@/lib/schemas').IdeaAnalysis,
  brief: IdeaBrief
): Promise<PatentPotentialRanking> {
  // Use the prior art provider to search for similar patents
  const priorArtProvider = getPriorArtProvider()
  
  // Build search query from LLM analysis
  const searchQuery = [
    analysis.title,
    analysis.novelHook.oneLiner,
    ...analysis.novelHook.differentiators.slice(0, 3),
  ].join(' ')

  let priorArtResults: any[] = []
  try {
    const priorArt = await priorArtProvider.search(searchQuery, {}, 10)
    priorArtResults = priorArt
  } catch (error) {
    console.warn('[Brainstorm] Prior art search failed:', error)
  }

  // Calculate trend score
  const trendScore = await calculateTrendScore(brief)

  // Calculate competitor score
  const competitorScore = await calculateCompetitorScore(brief, analysis)

  // Calculate prior art distance
  const priorArtScore = calculatePriorArtDistanceScore(priorArtResults)

  // Overall: 0.35*T + 0.25*C + 0.40*P
  const overallScore = Math.round(
    (0.35 * trendScore.score +
      0.25 * competitorScore.score +
      0.4 * priorArtScore.score) *
      100
  ) / 100

  return {
    overallScore,
    trendTailwind: trendScore,
    competitorWhitespace: competitorScore,
    priorArtDistance: priorArtScore,
  }
}

function calculatePriorArtDistanceScore(priorArt: any[]): {
  score: number
  explanation: string
  topPriorArt?: any[]
} {
  if (priorArt.length === 0) {
    return {
      score: 4.5,
      explanation: 'No similar prior art found in initial search. Good separation from existing patents.',
    }
  }

  // Calculate average relevance (lower is better for patentability)
  const avgRelevance = priorArt.reduce((sum, art) => sum + (art.relevance || 0.5), 0) / priorArt.length
  const score = Math.max(1, Math.min(5, Math.round((1 - avgRelevance) * 4) + 1))

  let explanation = ''
  if (score >= 4) {
    explanation = 'Good separation from prior art. Core novel mechanisms appear distinct from existing solutions.'
  } else if (score >= 3) {
    explanation = 'Moderate distance from prior art. Some novel elements identified, but closer examination recommended.'
  } else {
    explanation = 'Close to existing prior art. Significant refinement or additional differentiators needed.'
  }

  return {
    score,
    explanation,
    topPriorArt: priorArt.slice(0, 3),
  }
}

// Fallback mock implementation
async function generateMockCandidates(brief: IdeaBrief): Promise<CandidateConcept[]> {
  const baseProblem = brief.problemStatement.toLowerCase()
  const industry = brief.industry.toLowerCase()

  const candidates: CandidateConcept[] = []

  // Candidate 1: Direct solution
  const candidate1: CandidateConcept = {
    id: generateId(),
    briefId: brief.id,
    problem: brief.problemStatement,
    solution: generateSolution(brief, 1),
    novelHook: generateNovelHook(brief, 1),
    implementationSketch: generateImplementationSketch(brief, 1),
    potentialClaimElements: generateClaimElements(brief, 1),
    ranking: await calculateRanking(brief, 1),
    createdAt: new Date(),
  }
  candidates.push(candidate1)

  // Candidate 2: Alternative approach
  if (brief.problemStatement.length > 50) {
    const candidate2: CandidateConcept = {
      id: generateId(),
      briefId: brief.id,
      problem: brief.problemStatement,
      solution: generateSolution(brief, 2),
      novelHook: generateNovelHook(brief, 2),
      implementationSketch: generateImplementationSketch(brief, 2),
      potentialClaimElements: generateClaimElements(brief, 2),
      ranking: await calculateRanking(brief, 2),
      createdAt: new Date(),
    }
    candidates.push(candidate2)
  }

  // Candidate 3: Optimized variant
  if (brief.useCases) {
    const candidate3: CandidateConcept = {
      id: generateId(),
      briefId: brief.id,
      problem: brief.problemStatement,
      solution: generateSolution(brief, 3),
      novelHook: generateNovelHook(brief, 3),
      implementationSketch: generateImplementationSketch(brief, 3),
      potentialClaimElements: generateClaimElements(brief, 3),
      ranking: await calculateRanking(brief, 3),
      createdAt: new Date(),
    }
    candidates.push(candidate3)
  }

  candidates.sort((a, b) => b.ranking.overallScore - a.ranking.overallScore)
  return candidates
}

function generateSolution(brief: IdeaBrief, variant: number): string {
  const base = brief.problemStatement
  if (variant === 1) {
    return `A system that addresses ${base} through an integrated approach combining automated processing with real-time monitoring capabilities.`
  } else if (variant === 2) {
    return `An alternative methodology focusing on ${brief.constraints || 'optimization'} while maintaining core functionality to solve ${base}.`
  } else {
    return `An optimized solution that specifically targets ${brief.useCases || 'key use cases'} by implementing ${base} with enhanced efficiency.`
  }
}

function generateNovelHook(brief: IdeaBrief, variant: number): string {
  if (variant === 1) {
    return `Unique combination of existing technologies in a novel architecture that addresses previously unaddressed constraints.`
  } else if (variant === 2) {
    return `Innovative algorithmic approach that reduces computational complexity while maintaining accuracy.`
  } else {
    return `Novel data processing pipeline that enables real-time decision-making with improved reliability.`
  }
}

function generateImplementationSketch(brief: IdeaBrief, variant: number): string {
  if (brief.architecture && brief.architecture.length > 0) {
    return brief.architecture.join('\n') + `\n\nVariant ${variant} focuses on ${variant === 1 ? 'core functionality' : variant === 2 ? 'optimization' : 'scalability'}.`
  }
  return `Implementation involves:\n1. Core processing module\n2. Integration layer\n3. User interface components\n4. Data management system\n\nVariant ${variant} emphasizes ${variant === 1 ? 'robustness' : variant === 2 ? 'efficiency' : 'flexibility'}.`
}

function generateClaimElements(brief: IdeaBrief, variant: number): string[] {
  const base = [
    'Processing unit',
    'Data storage component',
    'Communication interface',
  ]
  
  if (variant === 1) {
    return [...base, 'Real-time monitoring module', 'Control logic']
  } else if (variant === 2) {
    return [...base, 'Optimization engine', 'Configuration manager']
  } else {
    return [...base, 'Scalability module', 'Load balancer']
  }
}

async function calculateRanking(
  brief: IdeaBrief,
  variant: number
): Promise<PatentPotentialRanking> {
  // Calculate Trend Tailwind (T) - score 1-5
  const trendScore = await calculateTrendScore(brief)

  // Calculate Competitor Whitespace (C) - score 1-5
  const competitorScore = await calculateCompetitorScore(brief, variant)

  // Calculate Prior Art Distance (P) - score 1-5
  const priorArtScore = await calculatePriorArtScore(brief, variant)

  // Overall: 0.35*T + 0.25*C + 0.40*P
  const overallScore = Math.round(
    (0.35 * trendScore.score +
      0.25 * competitorScore.score +
      0.4 * priorArtScore.score) *
      100
  ) / 100

  return {
    overallScore,
    trendTailwind: trendScore,
    competitorWhitespace: competitorScore,
    priorArtDistance: priorArtScore,
  }
}

async function calculateTrendScore(
  brief: IdeaBrief
): Promise<{
  score: number
  explanation: string
  metrics?: any
}> {
  // Mock trend analysis - in production, this would analyze:
  // - Publication velocity
  // - Patent filing velocity
  // - Funding/news velocity
  // - Keyword frequency growth

  const industry = brief.industry.toLowerCase()
  let score = 3 // Base score
  let explanation = ''

  if (industry.includes('ai') || industry.includes('software')) {
    score = 4
    explanation =
      'Strong growth in AI and software patents. High publication velocity and funding activity in this space.'
  } else if (
    industry.includes('medical') ||
    industry.includes('biotech') ||
    industry.includes('pharma')
  ) {
    score = 4
    explanation =
      'Consistent high activity in medical and biotech fields. Steady patent filing velocity.'
  } else if (industry.includes('energy') || industry.includes('clean')) {
    score = 4
    explanation =
      'Growing interest in clean technology. Increasing patent filings and funding in energy sector.'
  } else {
    score = 3
    explanation =
      'Moderate activity in this technology area. Standard publication and filing rates.'
  }

  return {
    score,
    explanation,
    metrics: {
      publicationVelocity: score * 0.8,
      patentFilingVelocity: score * 0.7,
      keywordFrequencyGrowth: score * 0.9,
    },
  }
}

async function calculateCompetitorScore(
  brief: IdeaBrief,
  variantOrAnalysis: number | any
): Promise<{
  score: number
  explanation: string
  competitorMappings?: any[]
}> {
  // Support both old variant-based and new analysis-based scoring
  const variant = typeof variantOrAnalysis === 'number' ? variantOrAnalysis : 1
  const analysis = typeof variantOrAnalysis === 'object' ? variantOrAnalysis : null
  // Analyze competitor whitespace
  const competitors = brief.knownCompetitors || []
  let score = 3 // Base score

  if (competitors.length === 0) {
    score = 4
    return {
      score,
      explanation:
        'No known direct competitors identified. Opportunity for first-mover advantage.',
    }
  }

  // Penalize crowded spaces, reward unaddressed pains
  if (competitors.length > 3) {
    score = 2
  } else if (competitors.length <= 2) {
    score = 4
  }

  const competitorMappings = competitors.map((comp) => ({
    competitor: comp.companyName,
    overlapFeatures: ['Basic functionality', 'Core features'],
    unaddressedPains: [
      `Constraint handling: ${brief.constraints || 'unspecified'}`,
      'Advanced optimization',
    ],
    differentiators: analysis?.novelHook?.differentiators || [
      'Novel architecture approach',
      'Enhanced efficiency',
      variant === 1
        ? 'Real-time capabilities'
        : variant === 2
        ? 'Optimization focus'
        : 'Scalability features',
    ],
  }))

  let explanation = ''
  if (score >= 4) {
    explanation =
      'Limited direct competition. Strong differentiators identified that address unaddressed market needs.'
  } else if (score >= 3) {
    explanation =
      'Some competitive overlap exists, but unique differentiators provide market positioning opportunities.'
  } else {
    explanation =
      'Crowded competitive space. Focus on unique technical advantages and unaddressed pain points is critical.'
  }

  return {
    score,
    explanation,
    competitorMappings,
  }
}

async function calculatePriorArtScore(
  brief: IdeaBrief,
  variant: number
): Promise<{
  score: number
  explanation: string
  topPriorArt?: any[]
}> {
  // Mock prior art analysis - in production, this would:
  // - Search Google Patents using CPC codes
  // - Use contextualized synonym search
  // - Analyze similarity and missing elements

  // Simulate prior art search results
  const mockPriorArt = [
    {
      id: 'art-1',
      title: 'Related System for Similar Problems',
      publicationNumber: 'US2020XXXXXXX',
      publicationDate: '2020',
      relevance: 0.6,
      summary:
        'Addresses similar problem domain but uses different technical approach.',
      keyPassages: [
        'Uses traditional methods',
        'Does not address constraint optimization',
      ],
      cpcCodes: ['G06F', 'H04L'],
    },
    {
      id: 'art-2',
      title: 'Alternative Solution Approach',
      publicationNumber: 'US2019XXXXXXX',
      publicationDate: '2019',
      relevance: 0.5,
      summary:
        'Partially addresses the problem but lacks key novel elements.',
      keyPassages: ['Basic functionality present', 'Missing advanced features'],
      cpcCodes: ['G06F'],
    },
  ]

  // Calculate distance score (higher = more distance = better)
  // Lower relevance = higher distance = better score
  const avgRelevance =
    mockPriorArt.reduce((sum, art) => sum + art.relevance, 0) /
    mockPriorArt.length

  let score = Math.round((1 - avgRelevance) * 4) + 1 // Convert to 1-5 scale
  score = Math.max(1, Math.min(5, score))

  let explanation = ''
  if (score >= 4) {
    explanation =
      'Good separation from prior art. Core novel mechanisms appear distinct from existing solutions.'
  } else if (score >= 3) {
    explanation =
      'Moderate distance from prior art. Some novel elements identified, but closer examination recommended.'
  } else {
    explanation =
      'Close to existing prior art. Significant refinement or additional differentiators needed.'
  }

  return {
    score,
    explanation,
    topPriorArt: mockPriorArt.slice(0, 3),
  }
}





