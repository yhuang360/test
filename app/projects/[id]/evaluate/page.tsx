'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { FileSearch, AlertCircle, CheckCircle, XCircle, ArrowRight } from 'lucide-react'
import { Project, PatentabilityReport } from '@/types'
import { generateId } from '@/lib/utils'

export default function EvaluatePage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params?.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null)
  const [jurisdictions, setJurisdictions] = useState<('USPTO' | 'EPO')[]>(['USPTO'])
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [report, setReport] = useState<PatentabilityReport | null>(null)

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
          if (found.selectedCandidateId) {
            const candidate = found.candidates.find((c) => c.id === found.selectedCandidateId)
            setSelectedCandidate(candidate)
            if (found.patentabilityReport) {
              setReport(found.patentabilityReport)
            }
          } else if (found.candidates.length > 0) {
            setSelectedCandidate(found.candidates[0])
          }
        }
      }
    }
  }

  const handleEvaluate = async () => {
    if (!selectedCandidate || !project) return

    setIsEvaluating(true)
    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate: selectedCandidate,
          jurisdictions,
        }),
      })

      const data = await response.json()
      const newReport: PatentabilityReport = data.report

      // Update project
      const updatedProject = {
        ...project,
        patentabilityReport: newReport,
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
      setReport(newReport)
    } catch (error) {
      console.error('Error evaluating:', error)
      alert('Error evaluating patentability. Please try again.')
    } finally {
      setIsEvaluating(false)
    }
  }

  if (!project || !selectedCandidate) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-3xl font-bold text-gray-900">Evaluate Patentability</h1>
          <p className="mt-1 text-sm text-gray-600">
            Focused search + novelty & inventive step assessment
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!report ? (
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Selected Candidate
              </h2>
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Problem</h3>
                <p className="text-gray-700 mb-4">{selectedCandidate.problem}</p>
                <h3 className="font-semibold text-gray-900 mb-2">Solution</h3>
                <p className="text-gray-700">{selectedCandidate.solution}</p>
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Jurisdictions
              </label>
              <div className="space-y-2">
                <label className="flex items-center text-gray-900">
                  <input
                    type="checkbox"
                    checked={jurisdictions.includes('USPTO')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setJurisdictions([...jurisdictions, 'USPTO'])
                      } else {
                        setJurisdictions(jurisdictions.filter((j) => j !== 'USPTO'))
                      }
                    }}
                    className="mr-2"
                  />
                  USPTO (United States)
                </label>
                <label className="flex items-center text-gray-900">
                  <input
                    type="checkbox"
                    checked={jurisdictions.includes('EPO')}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setJurisdictions([...jurisdictions, 'EPO'])
                      } else {
                        setJurisdictions(jurisdictions.filter((j) => j !== 'EPO'))
                      }
                    }}
                    className="mr-2"
                  />
                  EPO (Europe)
                </label>
              </div>
            </div>

            <button
              onClick={handleEvaluate}
              disabled={isEvaluating || jurisdictions.length === 0}
              className="w-full md:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition"
            >
              {isEvaluating ? 'Evaluating...' : 'Evaluate Patentability'}
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Novelty Assessment */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-semibold text-gray-900">Novelty Assessment</h2>
                {report.noveltyAssessment.isAnticipated ? (
                  <div className="flex items-center text-red-600">
                    <XCircle className="w-5 h-5 mr-2" />
                    <span className="font-semibold">Anticipated</span>
                  </div>
                ) : (
                  <div className="flex items-center text-green-600">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    <span className="font-semibold">Novel</span>
                  </div>
                )}
              </div>
              <p className="text-gray-700 mb-4">{report.noveltyAssessment.reasoning}</p>

              {report.noveltyAssessment.featureComparison && (
                <div className="mt-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Feature Comparison</h3>
                  <div className="space-y-2">
                    {report.noveltyAssessment.featureComparison.map((comp, idx) => (
                      <div key={idx} className="bg-gray-50 p-3 rounded">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-gray-900">{comp.feature}</span>
                          {comp.notTaught ? (
                            <span className="text-green-600 text-sm">Not taught</span>
                          ) : (
                            <span className="text-yellow-600 text-sm">
                              Taught by: {comp.taughtBy?.title}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{comp.notes}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Inventive Step Assessment */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Inventive Step / Non-Obviousness Assessment
              </h2>

              <div className="mb-4">
                <h3 className="font-semibold text-gray-900 mb-2">Technical Effect</h3>
                <p className="text-gray-700">{report.inventiveStepAssessment.technicalEffect}</p>
              </div>

              <div className="mb-4">
                <h3 className="font-semibold text-gray-900 mb-2">Teaching Away</h3>
                <p className="text-gray-700">{report.inventiveStepAssessment.teachingAway}</p>
              </div>

              <div className="mb-4">
                <h3 className="font-semibold text-gray-900 mb-2">Combination Risk</h3>
                <div className="space-y-3">
                  {report.inventiveStepAssessment.combinationRisk.map((risk, idx) => (
                    <div key={idx} className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-gray-900">
                          References: {risk.references.map((r) => r.title).join(', ')}
                        </span>
                        {risk.canCombine ? (
                          <span className="text-red-600 text-sm font-medium">
                            Can combine
                          </span>
                        ) : (
                          <span className="text-green-600 text-sm font-medium">
                            Cannot combine
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{risk.reasoning}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Conclusion</h3>
                <p className="text-gray-700">
                  {report.inventiveStepAssessment.nonObviousnessConclusion}
                </p>
              </div>
            </div>

            {/* Closest Prior Art */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Closest Prior Art
              </h2>
              <div className="space-y-4">
                {report.closestPriorArt.map((art, idx) => (
                  <div key={idx} className="border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-gray-900 mb-2">{art.title}</h3>
                    {art.publicationNumber && (
                      <p className="text-sm text-gray-600 mb-2">
                        {art.publicationNumber} ({art.publicationDate})
                      </p>
                    )}
                    <p className="text-gray-700 mb-2">{art.summary}</p>
                    {art.keyPassages && art.keyPassages.length > 0 && (
                      <div className="mt-2">
                        <h4 className="text-sm font-semibold text-gray-900 mb-1">
                          Key Passages:
                        </h4>
                        <ul className="text-sm text-gray-600 list-disc list-inside">
                          {art.keyPassages.map((passage, pidx) => (
                            <li key={pidx}>{passage}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {art.url && (
                      <a
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 text-sm"
                      >
                        View Patent →
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Strengthening Suggestions */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Strengthening Suggestions
              </h2>
              <div className="space-y-3">
                {report.strengtheningSuggestions.map((suggestion, idx) => (
                  <div key={idx} className="border-l-4 border-blue-500 pl-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-gray-900">
                        {suggestion.type.charAt(0).toUpperCase() + suggestion.type.slice(1)} -{' '}
                        {suggestion.scope}
                      </span>
                    </div>
                    <p className="text-gray-700 mb-1">{suggestion.description}</p>
                    <p className="text-sm text-gray-600 italic">{suggestion.rationale}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Objection Simulator */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                Objection Simulator
              </h2>
              <div className="space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <AlertCircle className="w-5 h-5 text-yellow-600 mr-2 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-1">
                        Examiner might say...
                      </h3>
                      <p className="text-gray-700">
                        "The combination of references X and Y would be obvious to a person
                        skilled in the art because..."
                      </p>
                    </div>
                  </div>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-600 mr-2 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-gray-900 mb-1">Response angle...</h3>
                      <p className="text-gray-700">
                        "The references teach away from the combination because... The technical
                        effect achieved is unexpected because..."
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}





