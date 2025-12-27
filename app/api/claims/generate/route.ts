import { NextRequest, NextResponse } from 'next/server'
import { ClaimVersion, CandidateConcept } from '@/types'
import { generateId } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      candidate,
      claimType,
      targetScope,
    }: {
      candidate: CandidateConcept
      claimType: 'system' | 'method' | 'device' | 'composition'
      targetScope: 'broad' | 'medium' | 'narrow'
    } = body

    if (!candidate) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    // Generate claim based on type and scope
    const independentClaim = generateIndependentClaim(candidate, claimType, targetScope)
    const dependentClaims = generateDependentClaims(candidate, claimType, targetScope)
    const definitions = generateDefinitions(candidate)
    const supportCheck = generateSupportCheck(candidate, independentClaim)

    const claimVersion: ClaimVersion = {
      id: generateId(),
      conceptId: candidate.id,
      claimType,
      targetScope,
      independentClaim,
      dependentClaims,
      definitions,
      supportCheck,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    return NextResponse.json({ claimVersion })
  } catch (error) {
    console.error('Generate claim error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function generateIndependentClaim(
  candidate: CandidateConcept,
  claimType: string,
  scope: string
): string {
  const elements = candidate.potentialClaimElements

  if (claimType === 'system') {
    if (scope === 'broad') {
      return `A system for ${candidate.problem.toLowerCase()}, comprising: ${elements.slice(0, 3).join(', ')}.`
    } else if (scope === 'medium') {
      return `A system for ${candidate.problem.toLowerCase()}, the system comprising: a processing unit configured to ${candidate.solution.toLowerCase()}; a data storage component operatively coupled to the processing unit; and a communication interface configured to facilitate data exchange.`
    } else {
      return `A system for ${candidate.problem.toLowerCase()}, the system comprising: a processing unit configured to ${candidate.solution.toLowerCase()}, the processing unit including a constraint optimization module; a data storage component operatively coupled to the processing unit, the data storage component configured to store real-time data; a communication interface configured to facilitate data exchange between the processing unit and external systems; and a monitoring module configured to track system performance metrics in real-time.`
    }
  } else if (claimType === 'method') {
    return `A method for ${candidate.problem.toLowerCase()}, the method comprising the steps of: receiving input data; processing the input data according to ${candidate.solution.toLowerCase()}; and outputting processed results.`
  } else if (claimType === 'device') {
    return `A device for ${candidate.problem.toLowerCase()}, the device comprising: ${elements.slice(0, 3).join('; ')}.`
  } else {
    return `A composition for ${candidate.problem.toLowerCase()}, the composition comprising: ${elements.slice(0, 2).join(' and ')}.`
  }
}

function generateDependentClaims(
  candidate: CandidateConcept,
  claimType: string,
  scope: string
): string[] {
  const claims: string[] = []

  if (scope !== 'narrow') {
    claims.push(
      `The ${claimType} of claim 1, wherein the processing includes real-time monitoring.`
    )
    claims.push(
      `The ${claimType} of claim 1, further comprising optimization capabilities.`
    )
  }

  candidate.potentialClaimElements.slice(3, 6).forEach((element) => {
    claims.push(`The ${claimType} of claim 1, further comprising ${element.toLowerCase()}.`)
  })

  return claims.slice(0, 5)
}

function generateDefinitions(candidate: CandidateConcept): Record<string, string> {
  return {
    'processing unit': 'A computational component capable of executing algorithms and processing data',
    'data storage component':
      'A memory unit configured to store data, including but not limited to RAM, ROM, or persistent storage',
    'communication interface':
      'A network interface enabling data exchange between system components or external systems',
    constraint: 'A limitation or requirement that must be satisfied',
  }
}

function generateSupportCheck(
  candidate: CandidateConcept,
  claim: string
): Array<{ element: string; supported: boolean; disclosureText?: string }> {
  // Extract claim elements (simplified)
  const elements = candidate.potentialClaimElements

  return elements.slice(0, 5).map((element) => {
    // Check if element is mentioned in the implementation sketch
    const supported = candidate.implementationSketch
      .toLowerCase()
      .includes(element.toLowerCase())

    return {
      element,
      supported,
      disclosureText: supported
        ? `Mentioned in implementation sketch: "${candidate.implementationSketch.substring(0, 100)}..."`
        : undefined,
    }
  })
}

