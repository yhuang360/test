import { NextRequest, NextResponse } from 'next/server'
import { getLLMProvider } from '@/providers'
import { createJob, updateJob } from '../jobs/[id]/route'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const imageFile = formData.get('image') as File
    const description = formData.get('description') as string | null

    if (!imageFile) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 })
    }

    // Convert file to base64 or upload to storage (for MVP, we'll use a mock approach)
    // In production, upload to S3/Cloud Storage and get URL
    const imageUrl = await uploadImageToStorage(imageFile)

    // Create job for async processing
    const job = createJob('image_analysis')

    // For now, process synchronously (in production, this would be async)
    try {
      const llmProvider = getLLMProvider()
      const analysis = await llmProvider.analyzeDrawing(imageUrl, description || undefined)

      const updatedJob = updateJob(job.id, {
        status: 'done',
        result: analysis,
      })

      return NextResponse.json({
        jobId: job.id,
        components: analysis.components,
      })
    } catch (error) {
      updateJob(job.id, {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      })
      throw error
    }
  } catch (error) {
    console.error('Error analyzing drawing:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Mock image upload - in production, use real storage (S3, Cloudinary, etc.)
async function uploadImageToStorage(file: File): Promise<string> {
  // For MVP, convert File to buffer then to base64 data URL
  // In production, upload to S3/Cloud Storage and return URL
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)
  const base64 = buffer.toString('base64')
  const mimeType = file.type || 'image/png'
  return `data:${mimeType};base64,${base64}`
}

