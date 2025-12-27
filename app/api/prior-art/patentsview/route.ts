// PatentsView API route handler
// This wraps the PatentsView API calls server-side to protect the API key

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

export const runtime = 'nodejs'

const ReqSchema = z.object({
  text: z.string().min(3),
  size: z.number().int().min(1).max(1000).default(25),
  fromDate: z.string().optional(), // YYYY-MM-DD
  toDate: z.string().optional(), // YYYY-MM-DD
  // pagination
  after: z.union([z.string(), z.array(z.union([z.string(), z.number()]))]).optional(),
  // CPC filters
  cpcSection: z.string().length(1).optional(), // e.g. "H"
  cpcSubclass: z.string().optional(), // e.g. "H04L29"
})

export async function POST(req: NextRequest) {
  const apiKey = process.env.PATENTSVIEW_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: true, message: 'Missing PATENTSVIEW_API_KEY environment variable' },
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

    const { text, size, fromDate, toDate, after, cpcSection, cpcSubclass } = parsed.data

    const and: any[] = [
      // Full-text operator recommended for performance on text fields
      {
        _or: [
          { _text_all: { patent_abstract: text } },
          { _text_all: { patent_title: text } },
        ],
      },
    ]

    if (fromDate) and.push({ _gte: { patent_date: fromDate } })
    if (toDate) and.push({ _lte: { patent_date: toDate } })
    if (cpcSection) and.push({ 'cpc_current.cpc_section': cpcSection })
    if (cpcSubclass) and.push({ 'cpc_current.cpc_subclass': cpcSubclass })

    const body = {
      q: { _and: and },
      f: [
        'patent_id',
        'patent_title',
        'patent_date',
        'patent_abstract',
        'assignees.assignee_organization',
        'cpc_current.cpc_section',
        'cpc_current.cpc_class',
        'cpc_current.cpc_subclass',
        'cpc_current.cpc_group',
        'cpc_current.cpc_subgroup',
      ],
      s: [{ patent_date: 'desc' }, { patent_id: 'asc' }],
      o: after ? { size, after, exclude_withdrawn: true } : { size, exclude_withdrawn: true },
    }

    const res = await fetch('https://search.patentsview.org/api/v1/patent/', {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (res.status === 429) {
      const retryAfter = res.headers.get('Retry-After')
      return NextResponse.json(
        {
          error: true,
          message: 'Rate limit exceeded (45 requests/minute). Please retry after waiting.',
          retryAfter,
        },
        { status: 429 }
      )
    }

    if (!res.ok) {
      const txt = await res.text()
      return NextResponse.json(
        { error: true, status: res.status, message: txt.slice(0, 2000) },
        { status: 502 }
      )
    }

    const json = await res.json()
    return NextResponse.json(json)
  } catch (error) {
    console.error('PatentsView API error:', error)
    return NextResponse.json(
      { error: true, message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

