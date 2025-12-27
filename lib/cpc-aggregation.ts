// Utility functions for CPC code aggregation and analysis

import { PriorArtHit } from '@/types'

export interface CPCAggregation {
  code: string
  count: number
  description?: string
  patents: PriorArtHit[]
}

/**
 * Aggregate CPC codes from prior art search results
 * Returns top CPC codes sorted by frequency
 */
export function aggregateCPCCodes(
  priorArt: PriorArtHit[],
  topN: number = 10
): CPCAggregation[] {
  const cpcMap = new Map<string, PriorArtHit[]>()

  // Collect all CPC codes
  priorArt.forEach((patent) => {
    if (patent.cpcCodes && patent.cpcCodes.length > 0) {
      patent.cpcCodes.forEach((code) => {
        // Normalize code (use subclass level: "H04L29" from "H04L29/08")
        const normalizedCode = code.split('/')[0]
        if (!cpcMap.has(normalizedCode)) {
          cpcMap.set(normalizedCode, [])
        }
        cpcMap.get(normalizedCode)!.push(patent)
      })
    }
  })

  // Convert to array and sort by count
  const aggregations: CPCAggregation[] = Array.from(cpcMap.entries())
    .map(([code, patents]) => ({
      code,
      count: patents.length,
      patents,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, topN)

  return aggregations
}

/**
 * Extract CPC codes from prior art for use in subsequent searches
 */
export function extractCPCCodesForSearch(priorArt: PriorArtHit[]): string[] {
  const codeSet = new Set<string>()

  priorArt.forEach((patent) => {
    if (patent.cpcCodes && patent.cpcCodes.length > 0) {
      patent.cpcCodes.forEach((code) => {
        // Use subclass level for broader matching
        const normalizedCode = code.split('/')[0]
        codeSet.add(normalizedCode)
      })
    }
  })

  return Array.from(codeSet)
}

/**
 * Get CPC section from a CPC code
 * e.g., "H04L29" -> "H"
 */
export function getCPCSection(cpcCode: string): string {
  return cpcCode.charAt(0)
}

/**
 * Format CPC code for display
 */
export function formatCPCCode(code: string): string {
  // If it's already formatted like "H04L29/08", return as-is
  if (code.includes('/')) {
    return code
  }
  // Otherwise, assume it's a subclass like "H04L29"
  return code
}

