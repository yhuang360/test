// LLM route handler for analyzing invention ideas
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { IdeaAnalysisSchema } from '@/lib/schemas'

export const runtime = 'nodejs'

const ReqSchema = z.object({
  industry: z.string().min(2),
  ideaText: z.string().min(20),
  constraints: z.array(z.string()).optional().default([]),
  targetUsers: z.array(z.string()).optional().default([]),
  useCases: z.array(z.string()).optional().default([]),
  competitors: z
    .array(
      z.object({
        name: z.string(),
        product: z.string().optional(),
        url: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .optional()
    .default([]),
})

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: true, message: 'Missing OPENAI_API_KEY environment variable' },
      { status: 500 }
    )
  }

  try {
    const parsed = ReqSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: true, message: parsed.error.message },
        { status: 400 }
      )
    }

    const input = parsed.data

    // System prompt: tell the model EXACTLY what you want + forbid extra text
    const systemPrompt = `You are an IP analyst assistant. You help structure invention ideas into patent-relevant form.
You are NOT a lawyer and you must not give legal advice.
Return ONLY valid JSON that matches the provided schema. Do not include markdown code blocks or extra text.
Be specific and technical, but do not invent nonexistent competitor features.
If information is missing, make reasonable assumptions and list them under novelHook.assumptions.`

    const userPrompt = `
Industry: ${input.industry}

Idea (raw):
${input.ideaText}

Constraints: ${input.constraints.join('; ') || 'None provided'}
Target users: ${input.targetUsers.join('; ') || 'None provided'}
Use cases: ${input.useCases.join('; ') || 'None provided'}

Known competitors (may be incomplete):
${
  input.competitors
    .map(
      (c) =>
        `- ${c.name}${c.product ? ' / ' + c.product : ''}${c.url ? ' (' + c.url + ')' : ''}${
          c.notes ? ': ' + c.notes : ''
        }`
    )
    .join('\n') || 'None provided'
}

Task:
1) Produce a concise title, problem, and solutionSummary.
2) Produce novelHook: one-liner, differentiators, technicalEffect, assumptions, risks.
3) Produce implementationSketch: systemOverview, components (with inputs/outputs), steps, alternativeEmbodiments.
4) Produce potentialClaimElements: claimTypeSuggestion, independentClaimElements (structure vs steps), fallbackLimitations, definitions.

Return your response as valid JSON only, matching the schema.`

    // Call OpenAI Chat Completions API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini', // Using gpt-4o-mini as it's more cost-effective
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' }, // Force JSON output
        temperature: 0.7,
      }),
    })

    if (!response.ok) {
      const txt = await response.text()
      console.error('OpenAI API error:', response.status, txt)
      return NextResponse.json(
        { error: true, status: response.status, message: txt.slice(0, 2000) },
        { status: 502 }
      )
    }

    const data = await response.json()

    // Extract JSON from response
    const jsonText = data.choices?.[0]?.message?.content

    if (!jsonText) {
      return NextResponse.json(
        { error: true, message: 'No content from model' },
        { status: 502 }
      )
    }

    // Parse JSON
    let obj: unknown
    try {
      obj = JSON.parse(jsonText)
    } catch (e) {
      console.error('JSON parse error:', e, 'Text:', jsonText.slice(0, 500))
      return NextResponse.json(
        { error: true, message: 'Model did not return valid JSON' },
        { status: 502 }
      )
    }

    // Validate against schema
    const validated = IdeaAnalysisSchema.safeParse(obj)
    if (!validated.success) {
      console.error('Schema validation error:', validated.error.issues)
      return NextResponse.json(
        {
          error: true,
          message: 'JSON did not match schema',
          issues: validated.error.issues,
        },
        { status: 502 }
      )
    }

    return NextResponse.json({ error: false, analysis: validated.data })
  } catch (error) {
    console.error('LLM analyze-idea error:', error)
    return NextResponse.json(
      {
        error: true,
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}





