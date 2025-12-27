import { NextRequest, NextResponse } from 'next/server'
import { DisclosureDoc, Project } from '@/types'
import { generateId } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { project }: { project: Project } = body

    if (!project) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const candidate = project.candidates.find(
      (c) => c.id === project.selectedCandidateId
    ) || project.candidates[0]

    if (!candidate) {
      return NextResponse.json({ error: 'No candidate selected' }, { status: 400 })
    }

    const disclosure = generateDisclosure(project, candidate)

    return NextResponse.json({ disclosure })
  } catch (error) {
    console.error('Generate disclosure error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function generateDisclosure(project: Project, candidate: any): DisclosureDoc {
  const title = `${candidate.problem} - Solution System`
  const field = `This invention relates to the field of ${project.brief.industry}, and more particularly to ${candidate.problem.toLowerCase()}.`

  const background = `In the field of ${project.brief.industry}, there exists a need for ${candidate.problem.toLowerCase()}. 

Current solutions in this field face several limitations, including ${project.brief.constraints || 'various constraints'}.

The present invention addresses these limitations and provides an improved solution.`

  const summary = `The present invention provides ${candidate.solution}.

In one aspect, the invention includes ${candidate.potentialClaimElements.slice(0, 3).join(', ')}.

The invention offers advantages including improved efficiency, enhanced functionality, and better constraint handling.`

  const detailedDescription = `Embodiments of the present invention will now be described with reference to the accompanying description.

${candidate.implementationSketch}

In one embodiment, the system comprises:
${candidate.potentialClaimElements.map((el, idx) => `${idx + 1}. ${el}`).join('\n')}

Variations and modifications of the above-described embodiments are within the scope of the invention.`

  const advantages = `The present invention provides several advantages:

1. ${candidate.novelHook}

2. Improved efficiency in processing and data management

3. Enhanced real-time capabilities

4. Better constraint handling and optimization

These advantages result in measurable technical improvements over existing solutions.`

  const exampleUseCases = candidate.problem
    ? [
        `Use case 1: ${candidate.problem} in ${project.brief.useCases || 'standard applications'}`,
        `Use case 2: Enhanced performance scenarios`,
        `Use case 3: Constraint-optimized implementations`,
      ]
    : []

  // Build glossary from claim definitions if available
  const glossary: Record<string, string> = {
    'processing unit': 'A computational component capable of executing algorithms and processing data',
    'data storage': 'A memory unit configured to store data',
    'communication interface': 'A network interface enabling data exchange',
  }

  // Add claim set if available
  const claimSet: string[] = []
  if (project.claimVersions && project.claimVersions.length > 0) {
    const latestClaim = project.claimVersions[project.claimVersions.length - 1]
    claimSet.push(latestClaim.independentClaim)
    claimSet.push(...latestClaim.dependentClaims)
  }

  // Add prior art appendix
  const priorArtAppendix =
    project.patentabilityReport?.closestPriorArt || []

  const disclosure: DisclosureDoc = {
    id: generateId(),
    conceptId: candidate.id,
    title,
    field,
    background,
    summary,
    detailedDescription,
    advantages,
    exampleUseCases,
    glossary,
    claimSet: claimSet.length > 0 ? claimSet : undefined,
    priorArtAppendix: priorArtAppendix.length > 0 ? priorArtAppendix : undefined,
    createdAt: new Date(),
  }

  return disclosure
}





