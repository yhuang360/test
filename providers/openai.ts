// OpenAI provider implementation
import { LLMProvider } from './interfaces'
import { CandidateConcept, IdeaBrief, PatentabilityReport, PriorArtHit } from '@/types'
import { IdeaAnalysis } from '@/lib/schemas'

export class OpenAIProvider implements LLMProvider {
  private apiKey: string
  private baseUrl = 'https://api.openai.com/v1'

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error('OpenAI API key is required')
    }
    this.apiKey = apiKey
  }

  async analyzeIdea(params: {
    industry: string
    ideaText: string
    constraints?: string[]
    targetUsers?: string[]
    useCases?: string[]
    competitors?: Array<{ name: string; product?: string; url?: string; notes?: string }>
  }): Promise<IdeaAnalysis> {
    // Import schema for validation
    const { IdeaAnalysisSchema } = await import('@/lib/schemas')

    const systemPrompt = `You are an IP analyst assistant. You help structure invention ideas into patent-relevant form.
You are NOT a lawyer and you must not give legal advice.

CRITICAL: You MUST return VALID JSON that EXACTLY matches the schema below.
- Do NOT include prose explanations.
- Do NOT include markdown code blocks.
- Do NOT omit required fields.
- All arrays MUST meet minimum length requirements.
- Use ONLY allowed enum values (exactly as specified, no variations).

SCHEMA CONSTRAINTS YOU MUST FOLLOW:

1. implementationSketch.components:
   - MUST be an array with AT LEAST 3 objects
   - Each object MUST have exactly these fields:
     - name: string (minimum 2 characters)
     - role: string (minimum 8 characters, describes the component's function)
     - inputs: array of strings (can be empty [], each string minimum 2 characters)
     - outputs: array of strings (can be empty [], each string minimum 2 characters)

2. potentialClaimElements.claimTypeSuggestion:
   - MUST be exactly one of these strings: "system", "method", "device", or "composition"
   - NOT a description or explanation, just the enum value

3. potentialClaimElements.independentClaimElements:
   - MUST be an array with AT LEAST 6 OBJECTS (not strings!)
   - Each object MUST have these fields:
     - element: string (minimum 10 characters, describes the claim element)
     - type: exactly one of "structure", "step", "data", "parameter", or "constraint"
     - optionality: exactly one of "required", "preferred", or "optional"
     - notes: optional string (0-200 characters) or omit the field entirely

4. potentialClaimElements.fallbackLimitations:
   - MUST be an array with AT LEAST 3 strings (each minimum 10 characters)

5. potentialClaimElements.definitions:
   - MUST be an array with AT LEAST 3 objects (not a single object!)
   - Each object MUST have:
     - term: string (minimum 2 characters)
     - definition: string (minimum 10 characters)

If information is missing, make reasonable assumptions and list them under novelHook.assumptions.
Return ONLY the JSON object, no other text.`

    const userPrompt = `
Industry: ${params.industry}

Idea (raw):
${params.ideaText}

Constraints: ${params.constraints?.join('; ') || 'None provided'}
Target users: ${params.targetUsers?.join('; ') || 'None provided'}
Use cases: ${params.useCases?.join('; ') || 'None provided'}

Known competitors (may be incomplete):
${
  params.competitors
    ?.map(
      (c) =>
        `- ${c.name}${c.product ? ' / ' + c.product : ''}${c.url ? ' (' + c.url + ')' : ''}${
          c.notes ? ': ' + c.notes : ''
        }`
    )
    .join('\n') || 'None provided'
}

Task: Analyze this invention idea and return a JSON object with this EXACT structure:

{
  "title": "string (min 3 chars)",
  "problem": "string (min 10 chars)",
  "solutionSummary": "string (min 10 chars)",
  "novelHook": {
    "oneLiner": "string (min 10 chars)",
    "differentiators": ["string (min 5 chars)", ...], // 2-6 items required
    "technicalEffect": "string (min 10 chars)",
    "assumptions": ["string (min 5 chars)", ...], // 1-6 items required
    "risks": ["string (min 5 chars)", ...] // 0-6 items
  },
  "implementationSketch": {
    "systemOverview": "string (min 20 chars)",
    "components": [ // AT LEAST 3 objects required
      {
        "name": "string (min 2 chars)",
        "role": "string (min 8 chars)",
        "inputs": ["string", ...], // can be empty array
        "outputs": ["string", ...] // can be empty array
      },
      ... // minimum 3 total
    ],
    "steps": ["string (min 10 chars)", ...], // 3-12 items required
    "alternativeEmbodiments": ["string (min 10 chars)", ...] // 1-6 items required
  },
  "potentialClaimElements": {
    "claimTypeSuggestion": "system" | "method" | "device" | "composition", // MUST be exactly one of these
    "independentClaimElements": [ // AT LEAST 6 objects required (NOT strings!)
      {
        "element": "string (min 10 chars)",
        "type": "structure" | "step" | "data" | "parameter" | "constraint", // MUST be exactly one
        "optionality": "required" | "preferred" | "optional", // MUST be exactly one
        "notes": "optional string (0-200 chars)" // optional field
      },
      ... // minimum 6 total
    ],
    "fallbackLimitations": ["string (min 10 chars)", ...], // 3-12 items required
    "definitions": [ // AT LEAST 3 objects required (NOT a single object!)
      {
        "term": "string (min 2 chars)",
        "definition": "string (min 10 chars)"
      },
      ... // minimum 3 total
    ]
  }
}

IMPORTANT: 
- claimTypeSuggestion must be the exact enum value, not a description
- independentClaimElements must be an array of OBJECTS with element, type, optionality fields (not strings!)
- definitions must be an array of objects (not a single object!)

Return ONLY this JSON object, no markdown, no explanations.`

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      const txt = await response.text()
      throw new Error(`OpenAI API error: ${response.status} - ${txt.slice(0, 200)}`)
    }

    const data = await response.json()
    const jsonText = data.choices?.[0]?.message?.content

    if (!jsonText) {
      throw new Error('No content from model')
    }

    let obj: any
    try {
      obj = JSON.parse(jsonText)
    } catch (parseError) {
      console.error('[OpenAIProvider] JSON parse failed. Raw response:', jsonText.slice(0, 500))
      throw new Error(`Failed to parse JSON response: ${parseError}`)
    }

    const validated = IdeaAnalysisSchema.safeParse(obj)

    if (!validated.success) {
      console.error('[OpenAIProvider] Schema validation failed. Issues:', JSON.stringify(validated.error.issues, null, 2))
      console.error('[OpenAIProvider] Received object keys:', Object.keys(obj))
      if (obj.potentialClaimElements) {
        console.error('[OpenAIProvider] claimTypeSuggestion type:', typeof obj.potentialClaimElements.claimTypeSuggestion)
        console.error('[OpenAIProvider] claimTypeSuggestion value:', obj.potentialClaimElements.claimTypeSuggestion)
        console.error('[OpenAIProvider] independentClaimElements type:', typeof obj.potentialClaimElements.independentClaimElements)
        console.error('[OpenAIProvider] independentClaimElements is array?', Array.isArray(obj.potentialClaimElements.independentClaimElements))
        if (Array.isArray(obj.potentialClaimElements.independentClaimElements) && obj.potentialClaimElements.independentClaimElements.length > 0) {
          console.error('[OpenAIProvider] First element type:', typeof obj.potentialClaimElements.independentClaimElements[0])
          console.error('[OpenAIProvider] First element:', obj.potentialClaimElements.independentClaimElements[0])
        }
      }
      throw new Error(`Schema validation failed: ${JSON.stringify(validated.error.issues, null, 2)}`)
    }

    return validated.data
  }

  // Generate candidates by analyzing the idea and converting to CandidateConcept format
  async generateCandidates(brief: IdeaBrief): Promise<CandidateConcept[]> {
    // 1) Build the best ideaText you have (this is a very common bug source)
    const ideaText =
      brief.problemStatement?.trim() ||
      ''

    if (!ideaText) {
      throw new Error('IdeaBrief missing problem statement.')
    }

    // 2) Convert your competitor model to what analyzeIdea expects
    const competitors =
      brief.knownCompetitors?.map((c) => ({
        name: c.companyName,
        product: c.productLinks?.[0], // optional "product"
        url: c.productLinks?.[0] ?? undefined, // prefer product link if exists
        notes: c.keywords?.join(', '),
      })) ?? []

    console.log('[OpenAIProvider] Generating candidates for idea:', {
      industry: brief.industry,
      ideaTextLength: ideaText.length,
      competitorCount: competitors.length,
    })

    const analysis = await this.analyzeIdea({
      industry: brief.industry,
      ideaText,
      constraints: brief.constraints ? [brief.constraints] : [],
      targetUsers: brief.targetUsers ? [brief.targetUsers] : [],
      useCases: brief.useCases ? [brief.useCases] : [],
      competitors,
    })

    console.log('[OpenAIProvider] Analysis received, converting to candidates')

    // 3) Convert analysis -> candidates
    const { generateId } = await import('@/lib/utils')
    
    const baseCandidate: CandidateConcept = {
      id: generateId(),
      briefId: brief.id,
      problem: analysis.problem,
      solution: analysis.solutionSummary,
      novelHook: analysis.novelHook.oneLiner,
      implementationSketch: this.formatImplementationSketch(analysis.implementationSketch),
      potentialClaimElements: analysis.potentialClaimElements.independentClaimElements.map(
        el => el.element
      ),
      // Ranking will be calculated by the route after generation
      ranking: {
        overallScore: 0,
        trendTailwind: { score: 0, explanation: '' },
        competitorWhitespace: { score: 0, explanation: '' },
        priorArtDistance: { score: 0, explanation: '' },
      },
      createdAt: new Date(),
    }

    // 4) Make 2 simple variations (no extra LLM cost)
    // Variant 1: Defensible variant (emphasizes fallback limitations)
    const alt1: CandidateConcept = {
      ...baseCandidate,
      id: generateId(),
      novelHook: `${baseCandidate.novelHook} Focus: ${analysis.potentialClaimElements.fallbackLimitations?.[0] ?? 'added limitation for defensibility'}`,
      solution: `${baseCandidate.solution} This variant emphasizes ${analysis.potentialClaimElements.fallbackLimitations?.[0] ?? 'specific limitations'} to strengthen patent defensibility.`,
    }

    // Variant 2: Implementation variant (emphasizes alternative embodiments)
    const alt2Sketch = this.formatImplementationSketch({
      ...analysis.implementationSketch,
      systemOverview: `${analysis.implementationSketch.systemOverview}\n\nVariant Implementation: ${analysis.implementationSketch.alternativeEmbodiments?.[0] ?? 'alternate embodiment approach'}`,
    })

    const alt2: CandidateConcept = {
      ...baseCandidate,
      id: generateId(),
      implementationSketch: alt2Sketch,
      solution: `${baseCandidate.solution} This variant implements an alternative embodiment using ${analysis.implementationSketch.alternativeEmbodiments?.[0] ?? 'different technical approach'}.`,
    }

    console.log('[OpenAIProvider] Generated 3 candidates')
    return [baseCandidate, alt1, alt2]
  }

  private formatImplementationSketch(sketch: IdeaAnalysis['implementationSketch']): string {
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

  async evaluatePatentability(
    candidate: CandidateConcept,
    priorArt: PriorArtHit[]
  ): Promise<PatentabilityReport> {
    // This would be implemented to call OpenAI for evaluation
    throw new Error('Not yet implemented')
  }

  async generateClaims(
    candidate: CandidateConcept,
    claimType: 'system' | 'method' | 'device' | 'composition',
    targetScope: 'broad' | 'medium' | 'narrow'
  ): Promise<{ independentClaim: string; dependentClaims: string[]; definitions: Record<string, string> }> {
    // This would be implemented to call OpenAI for claim generation
    throw new Error('Not yet implemented')
  }

  async analyzeDrawing(imageUrl: string, description?: string): Promise<{ components: Array<{ name: string; type: string; description?: string }> }> {
    // This would use OpenAI Vision API
    throw new Error('Not yet implemented')
  }

  async refineClaims(claim: string): Promise<{
    checks: Array<{ type: string; passed: boolean; issue?: string; suggestion?: string }>
    alternativeVersions?: {
      broader?: string
      defensible?: string
      implementationSpecific?: string
    }
  }> {
    // This would call OpenAI for claim refinement
    throw new Error('Not yet implemented')
  }
}

