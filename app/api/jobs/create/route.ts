import { NextRequest, NextResponse } from 'next/server'
import { createJob } from '../[id]/route'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type } = body

    if (!type) {
      return NextResponse.json({ error: 'Job type is required' }, { status: 400 })
    }

    const job = createJob(type)
    
    return NextResponse.json({ jobId: job.id })
  } catch (error) {
    console.error('Error creating job:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}



