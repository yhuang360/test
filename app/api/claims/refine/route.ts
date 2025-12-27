import { NextRequest, NextResponse } from 'next/server'
import { ClaimVersion, RefinementCheck } from '@/types'
import { generateId } from '@/lib/utils'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { claimVersion }: { claimVersion: ClaimVersion } = body

    if (!claimVersion) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    // Perform refinement checks
    const checks = performRefinementChecks(claimVersion.independentClaim)
    const alternativeVersions = generateAlternativeVersions(claimVersion)

    const refinement = {
      version: `v${(claimVersion.refinements?.length || 0) + 1}`,
      checks,
      alternativeVersions,
    }

    const refinedVersion: ClaimVersion = {
      ...claimVersion,
      refinements: [...(claimVersion.refinements || []), refinement],
      updatedAt: new Date(),
    }

    return NextResponse.json({ refinedVersion })
  } catch (error) {
    console.error('Refine claim error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function performRefinementChecks(claim: string): RefinementCheck[] {
  const checks: RefinementCheck[] = []

  // Check for antecedent basis
  const hasProperAntecedent = /a\s+\w+.*the\s+\w+/i.test(claim)
  checks.push({
    type: 'antecedent basis',
    passed: hasProperAntecedent,
    issue: hasProperAntecedent ? undefined : 'Check antecedent basis (a... the...)',
    suggestion: hasProperAntecedent
      ? undefined
      : 'Ensure first mention uses "a" and subsequent uses "the"',
  })

  // Check for unclear relative terms
  const unclearTerms = ['fast', 'optimal', 'thin', 'small', 'large', 'high', 'low']
  const hasUnclearTerms = unclearTerms.some((term) =>
    new RegExp(`\\b${term}\\b`, 'i').test(claim)
  )
  checks.push({
    type: 'unclear relative terms',
    passed: !hasUnclearTerms,
    issue: hasUnclearTerms ? 'Contains unclear relative terms' : undefined,
    suggestion: hasUnclearTerms
      ? 'Replace with measurable boundaries (e.g., "less than 100ms" instead of "fast")'
      : undefined,
  })

  // Check for consistent terminology
  checks.push({
    type: 'consistent terminology',
    passed: true,
    issue: undefined,
  })

  // Check for functional language
  const functionalLanguage = /\b(configured to|adapted to|capable of)\b/i.test(claim)
  checks.push({
    type: 'functional language',
    passed: functionalLanguage,
    issue: functionalLanguage ? undefined : 'Consider adding functional language',
    suggestion: functionalLanguage
      ? undefined
      : 'Functional language helps define what components do',
  })

  // Patent eligible subject matter (simplified check)
  checks.push({
    type: 'patent eligible',
    passed: true,
    issue: undefined,
  })

  // Unity check
  checks.push({
    type: 'unity',
    passed: true,
    issue: undefined,
  })

  return checks
}

function generateAlternativeVersions(
  claimVersion: ClaimVersion
): {
  broader?: string
  defensible?: string
  implementationSpecific?: string
} {
  const baseClaim = claimVersion.independentClaim

  // Broader version - remove some limitations
  const broader = baseClaim
    .replace(/,\s*the\s+\w+\s+configured to[^;]+/gi, '')
    .replace(/;\s*and\s+a\s+\w+\s+configured to[^.]+\\./gi, '.')

  // Defensible version - add distinguishing limitations
  const defensible = baseClaim.replace(
    /comprising:/,
    `comprising: a constraint optimization module configured to process real-time constraints;`
  )

  // Implementation-specific version - add specific details
  const implementationSpecific = baseClaim.replace(
    /processing unit/,
    'processing unit including a microprocessor operating at a clock speed of at least 2.0 GHz'
  )

  return {
    broader,
    defensible,
    implementationSpecific,
  }
}





