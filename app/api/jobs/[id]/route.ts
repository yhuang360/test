import { NextRequest, NextResponse } from 'next/server'
import { Job, JobStatus } from '@/types'

// In-memory job store (replace with database in production)
const jobs = new Map<string, Job>()

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const jobId = params.id

  const job = jobs.get(jobId)
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 })
  }

  return NextResponse.json(job)
}

// Internal function to create a job
export function createJob(type: Job['type']): Job {
  const job: Job = {
    id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    status: 'queued',
    type,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  jobs.set(job.id, job)
  return job
}

// Internal function to update job status
export function updateJob(jobId: string, updates: Partial<Job>): Job | null {
  const job = jobs.get(jobId)
  if (!job) return null

  const updated: Job = {
    ...job,
    ...updates,
    updatedAt: new Date(),
  }
  jobs.set(jobId, updated)
  return updated
}

// Internal function to get job
export function getJob(jobId: string): Job | null {
  return jobs.get(jobId) || null
}



