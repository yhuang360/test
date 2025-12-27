// Mock implementations of providers for development/testing
// These can be replaced with real implementations using environment variables

import {
  PriorArtProvider,
  LLMProvider,
  TrendProvider,
  CPCProvider,
} from './interfaces'
import { PriorArtHit, SearchFilters, SearchProfile, CandidateConcept, IdeaBrief, PatentabilityReport } from '@/types'
import { generateId } from '@/lib/utils'

export class MockPriorArtProvider implements PriorArtProvider {
  async search(query: string, filters: SearchFilters, maxResults: number = 10): Promise<PriorArtHit[]> {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // Return mock results
    return Array.from({ length: Math.min(maxResults, 5) }, (_, i) => ({
      id: generateId(),
      title: `Mock Patent ${i + 1}: ${query.substring(0, 30)}...`,
      publicationNumber: `US${2020 + i}-${String(Math.floor(Math.random() * 1000000)).padStart(6, '0')}A1`,
      publicationDate: new Date(2020 + i, 0, 1).toISOString().split('T')[0],
      assignee: `Mock Assignee ${i + 1}`,
      relevance: 1 - (i * 0.1),
      summary: `This is a mock patent result related to "${query}". It demonstrates a system that addresses similar problems.`,
      keyPassages: [`Mock key passage ${i + 1}`, `Another relevant passage ${i + 1}`],
      cpcCodes: [`G06F${i}`],
      url: `https://patents.google.com/patent/US${2020 + i}000000`,
    }))
  }

  async searchWithProfile(profile: SearchProfile, filters: SearchFilters): Promise<PriorArtHit[]> {
    const query = [...profile.keywords, ...profile.structuralElements, ...profile.functionalElements].join(' ')
    return this.search(query, filters)
  }

  async getPatent(publicationNumber: string): Promise<PriorArtHit | null> {
    await new Promise(resolve => setTimeout(resolve, 300))
    return {
      id: generateId(),
      title: `Mock Patent: ${publicationNumber}`,
      publicationNumber,
      publicationDate: new Date().toISOString().split('T')[0],
      assignee: 'Mock Assignee',
      relevance: 0.9,
      summary: 'This is a mock patent detail.',
      cpcCodes: ['G06F17/30'],
    }
  }

  async getSimilarPatents(patentId: string, maxResults: number = 5): Promise<PriorArtHit[]> {
    return this.search('similar patent', {}, maxResults)
  }
}

export class MockLLMProvider implements LLMProvider {
  async generateCandidates(brief: IdeaBrief): Promise<CandidateConcept[]> {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    return Array.from({ length: 3 }, (_, i) => ({
      id: generateId(),
      briefId: brief.id,
      problem: brief.problemStatement,
      solution: `Mock solution ${i + 1} for ${brief.problemStatement.substring(0, 50)}...`,
      novelHook: `This invention uniquely addresses ${brief.problemStatement.substring(0, 30)}...`,
      implementationSketch: `Mock implementation sketch ${i + 1}`,
      potentialClaimElements: [`Element 1${i}`, `Element 2${i}`, `Element 3${i}`],
      ranking: {
        overallScore: 4.5 - i * 0.3,
        trendTailwind: {
          score: 4 - i * 0.2,
          explanation: `Trend analysis shows moderate activity in this area.`,
        },
        competitorWhitespace: {
          score: 4.2 - i * 0.2,
          explanation: `Competitive landscape analysis indicates opportunities.`,
        },
        priorArtDistance: {
          score: 4.3 - i * 0.3,
          explanation: `Prior art search shows good separation from existing patents.`,
        },
      },
      createdAt: new Date(),
    }))
  }

  async evaluatePatentability(
    candidate: CandidateConcept,
    priorArt: PriorArtHit[]
  ): Promise<PatentabilityReport> {
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    return {
      id: generateId(),
      conceptId: candidate.id,
      jurisdictions: ['USPTO'],
      closestPriorArt: priorArt.slice(0, 5),
      noveltyAssessment: {
        isAnticipated: false,
        reasoning: 'The invention appears novel based on the prior art analysis.',
        featureComparison: [
          {
            feature: 'Feature 1',
            notTaught: true,
            notes: 'This feature is not taught in the prior art.',
          },
        ],
      },
      inventiveStepAssessment: {
        technicalEffect: 'Mock technical effect description',
        teachingAway: 'Mock teaching away analysis',
        nonObviousnessConclusion: 'The invention likely meets non-obviousness requirements.',
        combinationRisk: [
          {
            references: priorArt.slice(0, 2),
            canCombine: false,
            reasoning: 'Mock reasoning',
            rationale: 'Mock rationale',
          },
        ],
      },
      strengtheningSuggestions: [],
      createdAt: new Date(),
    }
  }

  async generateClaims(
    candidate: CandidateConcept,
    claimType: 'system' | 'method' | 'device' | 'composition',
    targetScope: 'broad' | 'medium' | 'narrow'
  ) {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    return {
      independentClaim: `A ${claimType} for ${candidate.solution.substring(0, 100)}...`,
      dependentClaims: [
        `The ${claimType} of claim 1, wherein...`,
        `The ${claimType} of claim 1, further comprising...`,
      ],
      definitions: {
        'term1': 'Definition 1',
        'term2': 'Definition 2',
      },
    }
  }

  async analyzeDrawing(imageUrl: string, description?: string) {
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    return {
      components: [
        { name: 'Main Housing', type: 'enclosure', description: 'Primary structural component' },
        { name: 'Sensor Array', type: 'sensor', description: 'Detection and measurement sensors' },
        { name: 'Processor Unit', type: 'electronics', description: 'Control and processing unit' },
        { name: 'Power Supply', type: 'power', description: 'Energy source component' },
      ],
    }
  }

  async refineClaims(claim: string) {
    await new Promise(resolve => setTimeout(resolve, 800))
    
    return {
      checks: [
        { type: 'patent eligible', passed: true },
        { type: 'antecedent basis', passed: true },
        { type: 'consistent terminology', passed: true },
      ],
      alternativeVersions: {
        broader: `Broader version: ${claim.substring(0, 100)}...`,
        defensible: `Defensible version: ${claim.substring(0, 100)}...`,
      },
    }
  }

  async analyzeIdea(params: {
    industry: string
    ideaText: string
    constraints?: string[]
    targetUsers?: string[]
    useCases?: string[]
    competitors?: Array<{ name: string; product?: string; url?: string; notes?: string }>
  }) {
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Return mock structured analysis
    return {
      title: `Solution for ${params.ideaText.substring(0, 50)}...`,
      problem: params.ideaText,
      solutionSummary: `A system that addresses ${params.ideaText.substring(0, 100)} through an integrated approach.`,
      novelHook: {
        oneLiner: 'Unique combination of existing technologies in a novel architecture',
        differentiators: [
          'Novel integration approach',
          'Improved efficiency compared to existing solutions',
          'Better constraint handling',
        ],
        technicalEffect: 'Significantly improves processing efficiency and reduces latency',
        assumptions: [
          'Standard hardware and software infrastructure available',
          'Industry-standard communication protocols',
        ],
        risks: ['Potential prior art in similar domains'],
      },
      implementationSketch: {
        systemOverview: 'The system consists of multiple interconnected modules working together to achieve the desired functionality.',
        components: [
          { name: 'Processing Module', role: 'Core processing logic', inputs: ['Input Data'], outputs: ['Processed Data'] },
          { name: 'Storage Module', role: 'Data persistence', inputs: ['Data'], outputs: ['Stored Data'] },
          { name: 'Interface Module', role: 'User interaction', inputs: ['User Input'], outputs: ['Response'] },
        ],
        steps: [
          'Initialize system components',
          'Process input data',
          'Store results',
          'Return output to user',
        ],
        alternativeEmbodiments: [
          'Cloud-based deployment',
          'Edge computing variant',
        ],
      },
      potentialClaimElements: {
        claimTypeSuggestion: 'system' as const,
        independentClaimElements: [
          { element: 'A processing module configured to...', type: 'structure' as const, optionality: 'required' as const },
          { element: 'A storage module operatively connected to...', type: 'structure' as const, optionality: 'required' as const },
          { element: 'An interface module configured to...', type: 'structure' as const, optionality: 'preferred' as const },
        ],
        fallbackLimitations: [
          'Wherein the processing module uses algorithm X',
          'Wherein the storage module implements encryption',
        ],
        definitions: [
          { term: 'Processing Module', definition: 'A computational unit that performs data transformations' },
          { term: 'Storage Module', definition: 'A persistent data storage system' },
        ],
      },
    }
  }
}

export class MockTrendProvider implements TrendProvider {
  async analyzeTrend(industry: string, keywords: string[]): Promise<{
    score: number
    explanation: string
    metrics: any
  }> {
    await new Promise(resolve => setTimeout(resolve, 600))
    
    return {
      score: 4.0,
      explanation: `Trend analysis for ${industry} shows moderate activity. Keywords: ${keywords.join(', ')}`,
      metrics: {
        publicationVelocity: 15,
        patentFilingVelocity: 12,
        keywordFrequencyGrowth: 0.25,
        sources: ['Mock Source 1', 'Mock Source 2'],
        keywords,
      },
    }
  }
}

export class MockCPCProvider implements CPCProvider {
  async getCPCCodes(description: string, industry?: string): Promise<string[]> {
    await new Promise(resolve => setTimeout(resolve, 400))
    return ['G06F17/30', 'H04L29/08']
  }

  async expandCPCCodes(cpcCodes: string[]): Promise<string[]> {
    await new Promise(resolve => setTimeout(resolve, 300))
    return [...cpcCodes, ...cpcCodes.map(code => `${code}/08`)]
  }

  async searchByCPC(cpcCodes: string[], filters?: SearchFilters): Promise<PriorArtHit[]> {
    const mockPriorArt = new MockPriorArtProvider()
    return mockPriorArt.search(cpcCodes.join(' '), filters || {})
  }
}



