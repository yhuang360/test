// Zod schemas for LLM API validation
import { z } from 'zod'

export const IdeaAnalysisSchema = z.object({
  title: z.string().min(3),
  problem: z.string().min(10),
  solutionSummary: z.string().min(10),

  novelHook: z.object({
    oneLiner: z.string().min(10),
    differentiators: z.array(z.string().min(5)).min(2).max(6),
    technicalEffect: z.string().min(10),
    assumptions: z.array(z.string().min(5)).min(1).max(6),
    risks: z.array(z.string().min(5)).min(0).max(6),
  }),

  implementationSketch: z.object({
    systemOverview: z.string().min(20),
    components: z
      .array(
        z.object({
          name: z.string().min(2),
          role: z.string().min(8),
          inputs: z.array(z.string().min(2)).default([]),
          outputs: z.array(z.string().min(2)).default([]),
        })
      )
      .min(3)
      .max(12),
    steps: z.array(z.string().min(10)).min(3).max(12),
    alternativeEmbodiments: z.array(z.string().min(10)).min(1).max(6),
  }),

  potentialClaimElements: z.object({
    claimTypeSuggestion: z.enum(['system', 'method', 'device', 'composition']),
    independentClaimElements: z
      .array(
        z.object({
          element: z.string().min(10),
          type: z.enum(['structure', 'step', 'data', 'parameter', 'constraint']),
          optionality: z.enum(['required', 'preferred', 'optional']),
          notes: z.string().min(0).max(200).optional(),
        })
      )
      .min(6)
      .max(20),
    fallbackLimitations: z.array(z.string().min(10)).min(3).max(12),
    definitions: z
      .array(
        z.object({
          term: z.string().min(2),
          definition: z.string().min(10),
        })
      )
      .min(3)
      .max(12),
  }),
})

export type IdeaAnalysis = z.infer<typeof IdeaAnalysisSchema>





