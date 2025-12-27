import { NextRequest, NextResponse } from 'next/server'
import { PatentabilityReport, CandidateConcept, PriorArtHit } from '@/types'
import { generateId } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { candidate, jurisdictions }: { candidate: CandidateConcept; jurisdictions: ('USPTO' | 'EPO')[] } = body

    if (!candidate || !jurisdictions || jurisdictions.length === 0) {
      return NextResponse.json(
        { error: 'Invalid request data' },
        { status: 400 }
      )
    }

    // Generate patentability report
    const report = await generatePatentabilityReport(candidate, jurisdictions)

    return NextResponse.json({ report })
  } catch (error) {
    console.error('Evaluate error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function generatePatentabilityReport(
  candidate: CandidateConcept,
  jurisdictions: ('USPTO' | 'EPO')[]
): Promise<PatentabilityReport> {
  // Mock prior art search - in production, this would use Google Patents API
  // with CPC codes and contextualized synonym search
  const closestPriorArt: PriorArtHit[] = [
    {
      id: 'art-1',
      title: 'System for Similar Problem Domain',
      publicationNumber: 'US20201234567A1',
      publicationDate: '2020',
      assignee: 'Example Corp',
      relevance: 0.75,
      summary:
        'This reference teaches a system addressing similar problems but uses a different technical approach. Key difference is in the data processing methodology.',
      keyPassages: [
        'Describes a method for processing data streams',
        'Uses batch processing rather than real-time',
        'Does not address constraint optimization',
      ],
      cpcCodes: ['G06F17/30', 'H04L29/08'],
      url: 'https://patents.google.com/patent/US20201234567A1',
    },
    {
      id: 'art-2',
      title: 'Alternative Implementation Approach',
      publicationNumber: 'EP3123456A1',
      publicationDate: '2019',
      assignee: 'Tech Inc',
      relevance: 0.65,
      summary:
        'Partially addresses the problem domain but lacks key novel elements present in the candidate invention.',
      keyPassages: [
        'Basic functionality is present',
        'Missing advanced optimization features',
        'Different architecture pattern',
      ],
      cpcCodes: ['G06F9/50'],
      url: 'https://patents.google.com/patent/EP3123456A1',
    },
  ]

  // Novelty Assessment
  const noveltyAssessment = {
    isAnticipated: false,
    reasoning:
      'The candidate invention appears novel. While prior art addresses similar problem domains, none of the references teach all the elements in combination. The specific implementation details and constraint optimization approach differentiate this invention.',
    featureComparison: candidate.potentialClaimElements.map((element, idx) => ({
      feature: element,
      taughtBy: idx < 2 ? closestPriorArt[0] : undefined,
      notTaught: idx >= 2,
      notes:
        idx < 2
          ? 'Similar concepts exist but with different implementation'
          : 'This element is not taught in the prior art',
    })),
  }

  // Inventive Step Assessment
  const inventiveStepAssessment = {
    combinationRisk: [
      {
        references: [closestPriorArt[0], closestPriorArt[1]],
        canCombine: false,
        reasoning:
          'While both references address similar domains, they use incompatible approaches. Reference 1 uses batch processing while Reference 2 uses event-driven architecture. Combining them would require significant modification.',
        rationale:
          'The references teach away from combination due to architectural incompatibilities. The skilled person would not combine them without inventive step.',
      },
    ],
    technicalEffect:
      'The invention achieves improved efficiency and real-time processing capabilities that are not achievable through simple combination of known elements. The constraint optimization provides measurable performance improvements.',
    teachingAway:
      'The prior art references suggest that batch processing or event-driven approaches are sufficient. They do not teach or suggest the need for real-time constraint optimization as claimed.',
    nonObviousnessConclusion:
      'The invention demonstrates non-obviousness. The combination of elements produces an unexpected technical effect, and the prior art teaches away from such combination. The skilled person would not arrive at this solution without inventive step.',
  }

  // Strengthening Suggestions
  const strengtheningSuggestions = [
    {
      type: 'element' as const,
      description: 'Add specific constraint optimization algorithm details',
      scope: 'narrow' as const,
      rationale: 'Narrowing to specific algorithms provides stronger differentiation from prior art',
    },
    {
      type: 'constraint' as const,
      description: 'Specify latency requirements (<100ms)',
      scope: 'narrow' as const,
      rationale: 'Quantified constraints provide clear boundaries and avoid "fast" or "optimal" issues',
    },
    {
      type: 'sequence' as const,
      description: 'Define specific processing sequence with dependencies',
      scope: 'medium' as const,
      rationale: 'Sequence limitations can provide additional non-obviousness support',
    },
    {
      type: 'controlLogic' as const,
      description: 'Include adaptive control mechanism details',
      scope: 'narrow' as const,
      rationale: 'Specific control logic adds technical character and distinguishes from abstract implementations',
    },
  ]

  const report: PatentabilityReport = {
    id: generateId(),
    conceptId: candidate.id,
    jurisdictions,
    closestPriorArt,
    noveltyAssessment,
    inventiveStepAssessment,
    strengtheningSuggestions,
    createdAt: new Date(),
  }

  return report
}





