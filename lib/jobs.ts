// Job management utilities

import { Job, JobStatus } from '@/types'

const API_BASE = typeof window !== 'undefined' ? '' : 'http://localhost:3000'

/**
 * Poll a job until it's complete
 */
export async function pollJob(jobId: string, onProgress?: (job: Job) => void): Promise<Job> {
  const maxAttempts = 60 // 60 attempts
  const interval = 2000 // 2 seconds between attempts
  let attempts = 0

  while (attempts < maxAttempts) {
    const response = await fetch(`${API_BASE}/api/jobs/${jobId}`)
    if (!response.ok) {
      throw new Error(`Failed to fetch job: ${response.statusText}`)
    }

    const job: Job = await response.json()

    if (onProgress) {
      onProgress(job)
    }

    if (job.status === 'done' || job.status === 'error') {
      return job
    }

    await new Promise(resolve => setTimeout(resolve, interval))
    attempts++
  }

  throw new Error('Job polling timeout')
}

/**
 * Create a job and return jobId
 */
export async function createJob(type: Job['type']): Promise<string> {
  // In a real implementation, this would call an API to create the job
  // For now, we'll use the server-side function via API
  const response = await fetch(`${API_BASE}/api/jobs/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type }),
  })

  if (!response.ok) {
    throw new Error('Failed to create job')
  }

  const { jobId } = await response.json()
  return jobId
}



