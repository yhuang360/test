'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Sparkles, TrendingUp, Users, FileSearch, ChevronRight, Lightbulb } from 'lucide-react'
import { Project, CandidateConcept } from '@/types'
import { calculatePatentPotential } from '@/lib/utils'

export default function BrainstormPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params?.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [candidates, setCandidates] = useState<CandidateConcept[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [expandedCandidate, setExpandedCandidate] = useState<string | null>(null)
  const [providerUsed, setProviderUsed] = useState<'openai' | 'mock' | null>(null)
  const [lastCandidateCount, setLastCandidateCount] = useState<number>(0)

  useEffect(() => {
    loadProject()
  }, [projectId])

  const loadProject = () => {
    if (typeof window !== 'undefined' && projectId) {
      const stored = localStorage.getItem('patentProjects')
      if (stored) {
        const projects: Project[] = JSON.parse(stored)
        const found = projects.find((p) => p.id === projectId)
        if (found) {
          setProject(found)
          setCandidates(found.candidates || [])
        }
      }
    }
  }

  const handleBrainstorm = async () => {
    if (!project) return

    setIsGenerating(true)
    try {
      const response = await fetch('/api/brainstorm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief: project.brief }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.error) {
        throw new Error(data.message || 'Failed to generate candidates')
      }

      const newCandidates: CandidateConcept[] = data.candidates
      
      // Track provider and candidate count for debugging
      if (data.providerUsed) {
        setProviderUsed(data.providerUsed)
        console.log('[Brainstorm UI] Provider used:', data.providerUsed)
      }
      if (data.candidateCount !== undefined) {
        setLastCandidateCount(data.candidateCount)
        console.log('[Brainstorm UI] Candidates received:', data.candidateCount)
      }
      
      // Debug: Log environment info if available
      if (data.envHasKey !== undefined) {
        console.log('[Brainstorm UI] Environment check:', {
          envHasKey: data.envHasKey,
          providerName: data.providerName,
          providerReason: data.providerReason,
          nodeEnv: data.nodeEnv,
          currentUrl: window.location.origin,
        })
        
        if (!data.envHasKey && data.providerUsed === 'mock') {
          console.warn('[Brainstorm UI] ⚠️ OPENAI_API_KEY not found in runtime! This server instance does not have the API key.')
          console.warn('[Brainstorm UI] Provider selection reason:', data.providerReason || 'unknown')
          console.warn('[Brainstorm UI] Possible causes:')
          console.warn('  1. Multiple dev servers running (check ports 3000, 3001, etc.)')
          console.warn('  2. Browser is hitting a different port than the one with the env var')
          console.warn('  3. Server needs to be restarted after adding .env.local')
          console.warn('  4. LLM_PROVIDER=mock or USE_MOCK_LLM=true in environment')
        } else if (data.providerReason?.includes('override')) {
          console.warn('[Brainstorm UI] ⚠️ Provider forced by environment override:', data.providerReason)
          console.warn('[Brainstorm UI] Check .env.local for: LLM_PROVIDER or USE_MOCK_LLM')
        }
      }

      if (!newCandidates || newCandidates.length === 0) {
        throw new Error('No candidates generated')
      }

      // Update project with new candidates
      const updatedProject = {
        ...project,
        candidates: newCandidates,
        updatedAt: new Date().toISOString(),
      }

      // Save to localStorage
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('patentProjects')
        if (stored) {
          const projects: Project[] = JSON.parse(stored)
          const updatedProjects = projects.map((p) =>
            p.id === projectId ? updatedProject : p
          )
          localStorage.setItem('patentProjects', JSON.stringify(updatedProjects))
        }
      }

      setProject(updatedProject)
      setCandidates(newCandidates)
    } catch (error) {
      console.error('[Brainstorm UI] Error generating candidates:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      alert(`Error generating candidates: ${errorMessage}`)
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePromoteToEvaluation = (candidateId: string) => {
    if (!project) return

    const updatedProject = {
      ...project,
      selectedCandidateId: candidateId,
      updatedAt: new Date().toISOString(),
    }

    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('patentProjects')
      if (stored) {
        const projects: Project[] = JSON.parse(stored)
        const updatedProjects = projects.map((p) =>
          p.id === projectId ? updatedProject : p
        )
        localStorage.setItem('patentProjects', JSON.stringify(updatedProjects))
      }
    }

    setProject(updatedProject)
    router.push(`/projects/${projectId}/evaluate`)
  }

  const getScoreColor = (score: number) => {
    if (score >= 4) return 'text-green-600 bg-green-50 border-green-200'
    if (score >= 3) return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    return 'text-red-600 bg-red-50 border-red-200'
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading project...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
              <p className="mt-1 text-sm text-gray-600">
                Brainstorm & Rank Patent Ideas by Potential
              </p>
            </div>
            {candidates.length === 0 && (
              <button
                onClick={handleBrainstorm}
                disabled={isGenerating}
                className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition"
              >
                <Sparkles className="w-5 h-5 mr-2" />
                {isGenerating ? 'Generating Candidates...' : 'Generate Candidates'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Provider indicator banner */}
        {providerUsed && (
          <div className={`mb-6 p-4 rounded-lg border-2 ${
            providerUsed === 'openai' 
              ? 'bg-green-50 border-green-200 text-green-800' 
              : 'bg-yellow-50 border-yellow-200 text-yellow-800'
          }`}>
            <div className="flex items-center justify-between">
              <div>
                <strong>Provider:</strong> {providerUsed === 'openai' ? '✅ OpenAI' : '⚠️ Mock'}
                {lastCandidateCount > 0 && (
                  <span className="ml-4">
                    <strong>Candidates generated:</strong> {lastCandidateCount}
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setProviderUsed(null)
                  setLastCandidateCount(0)
                }}
                className="text-sm underline hover:no-underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {candidates.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <Lightbulb className="w-16 h-16 text-blue-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Ready to Brainstorm?
            </h2>
            <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
              We'll analyze your problem statement and generate 3-5 candidate inventions,
              each ranked by patent potential based on trend tailwind, competitor whitespace,
              and prior art distance.
            </p>
            <button
              onClick={handleBrainstorm}
              disabled={isGenerating}
              className="inline-flex items-center px-8 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition text-lg"
            >
              <Sparkles className="w-6 h-6 mr-2" />
              {isGenerating ? 'Generating Candidates...' : 'Start Brainstorming'}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                Ranked Candidate Inventions
              </h2>
              <button
                onClick={handleBrainstorm}
                disabled={isGenerating}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Regenerate
              </button>
            </div>

            {candidates.map((candidate, index) => (
              <div
                key={candidate.id}
                className="bg-white rounded-xl shadow-lg overflow-hidden"
              >
                <div className="p-6">
                  {/* Header with Rank and Overall Score */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-full flex items-center justify-center font-bold text-lg">
                        #{index + 1}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Candidate {index + 1}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-2xl font-bold text-blue-600">
                            {candidate.ranking.overallScore.toFixed(2)}
                          </span>
                          <span className="text-gray-500">/ 5.00</span>
                          <span className="text-sm text-gray-600">Patent Potential</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        setExpandedCandidate(
                          expandedCandidate === candidate.id ? null : candidate.id
                        )
                      }
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      {expandedCandidate === candidate.id ? 'Collapse' : 'View Details'}
                    </button>
                  </div>

                  {/* 3-Part Score Card */}
                  <div className="grid md:grid-cols-3 gap-4 mb-6">
                    {/* Trend Tailwind */}
                    <div
                      className={`p-4 rounded-lg border-2 ${getScoreColor(
                        candidate.ranking.trendTailwind.score
                      )}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4" />
                          <span className="font-semibold text-sm">Trend</span>
                        </div>
                        <span className="text-xl font-bold">
                          {candidate.ranking.trendTailwind.score.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs opacity-90">
                        {candidate.ranking.trendTailwind.explanation}
                      </p>
                    </div>

                    {/* Competitor Whitespace */}
                    <div
                      className={`p-4 rounded-lg border-2 ${getScoreColor(
                        candidate.ranking.competitorWhitespace.score
                      )}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          <span className="font-semibold text-sm">Competitor</span>
                        </div>
                        <span className="text-xl font-bold">
                          {candidate.ranking.competitorWhitespace.score.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs opacity-90">
                        {candidate.ranking.competitorWhitespace.explanation}
                      </p>
                    </div>

                    {/* Prior Art Distance */}
                    <div
                      className={`p-4 rounded-lg border-2 ${getScoreColor(
                        candidate.ranking.priorArtDistance.score
                      )}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <FileSearch className="w-4 h-4" />
                          <span className="font-semibold text-sm">Prior Art</span>
                        </div>
                        <span className="text-xl font-bold">
                          {candidate.ranking.priorArtDistance.score.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs opacity-90">
                        {candidate.ranking.priorArtDistance.explanation}
                      </p>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {expandedCandidate === candidate.id && (
                    <div className="border-t border-gray-200 pt-6 space-y-6">
                      {/* Problem / Solution */}
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">Problem</h4>
                        <p className="text-gray-700">{candidate.problem}</p>
                        <h4 className="font-semibold text-gray-900 mt-4 mb-2">Solution</h4>
                        <p className="text-gray-700">{candidate.solution}</p>
                      </div>

                      {/* Novel Hook */}
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">Novel Hook</h4>
                        <p className="text-gray-700">{candidate.novelHook}</p>
                      </div>

                      {/* Implementation Sketch */}
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">
                          Implementation Sketch
                        </h4>
                        <pre className="bg-gray-50 p-4 rounded-lg text-sm text-gray-700 whitespace-pre-wrap">
                          {candidate.implementationSketch}
                        </pre>
                      </div>

                      {/* Potential Claim Elements */}
                      <div>
                        <h4 className="font-semibold text-gray-900 mb-2">
                          Potential Claim Elements
                        </h4>
                        <ul className="list-disc list-inside space-y-1 text-gray-700">
                          {candidate.potentialClaimElements.map((element, idx) => (
                            <li key={idx}>{element}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Detailed Score Explanations */}
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <h5 className="font-semibold text-sm mb-2 text-gray-900">Why Trend Score?</h5>
                          <p className="text-xs text-gray-600">
                            {candidate.ranking.trendTailwind.explanation}
                          </p>
                        </div>
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <h5 className="font-semibold text-sm mb-2 text-gray-900">
                            Why Competitor Score?
                          </h5>
                          <p className="text-xs text-gray-600">
                            {candidate.ranking.competitorWhitespace.explanation}
                          </p>
                          {candidate.ranking.competitorWhitespace.competitorMappings &&
                            candidate.ranking.competitorWhitespace.competitorMappings.length >
                              0 && (
                              <div className="mt-2">
                                <p className="text-xs font-medium">Differentiators:</p>
                                <ul className="text-xs text-gray-600 list-disc list-inside">
                                  {candidate.ranking.competitorWhitespace.competitorMappings[0].differentiators.slice(0, 2).map(
                                    (diff, idx) => (
                                      <li key={idx}>{diff}</li>
                                    )
                                  )}
                                </ul>
                              </div>
                            )}
                        </div>
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <h5 className="font-semibold text-sm mb-2 text-gray-900">Why Prior Art Score?</h5>
                          <p className="text-xs text-gray-600">
                            {candidate.ranking.priorArtDistance.explanation}
                          </p>
                          {candidate.ranking.priorArtDistance.topPriorArt &&
                            candidate.ranking.priorArtDistance.topPriorArt.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs font-medium">Top Prior Art:</p>
                                <ul className="text-xs text-gray-600 space-y-1 mt-1">
                                  {candidate.ranking.priorArtDistance.topPriorArt
                                    .slice(0, 2)
                                    .map((art, idx) => (
                                      <li key={idx} className="truncate">
                                        {art.title}
                                      </li>
                                    ))}
                                </ul>
                              </div>
                            )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Button */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <button
                      onClick={() => handlePromoteToEvaluation(candidate.id)}
                      className="w-full md:w-auto inline-flex items-center justify-center px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg transition"
                    >
                      Promote to Evaluation
                      <ChevronRight className="w-5 h-5 ml-2" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}





