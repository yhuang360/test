'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { FileText, Edit, CheckCircle, AlertCircle } from 'lucide-react'
import { Project, ClaimVersion } from '@/types'
import { generateId } from '@/lib/utils'

export default function ClaimsPage() {
  const params = useParams()
  const projectId = params?.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null)
  const [claimVersions, setClaimVersions] = useState<ClaimVersion[]>([])
  const [selectedVersion, setSelectedVersion] = useState<ClaimVersion | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [claimType, setClaimType] = useState<'system' | 'method' | 'device' | 'composition'>('system')
  const [targetScope, setTargetScope] = useState<'broad' | 'medium' | 'narrow'>('medium')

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
          const candidate = found.candidates.find(
            (c) => c.id === found.selectedCandidateId
          ) || found.candidates[0]
          setSelectedCandidate(candidate)
          setClaimVersions(found.claimVersions || [])
          if (found.claimVersions && found.claimVersions.length > 0) {
            setSelectedVersion(found.claimVersions[found.claimVersions.length - 1])
          }
        }
      }
    }
  }

  const handleGenerateClaim = async () => {
    if (!selectedCandidate) return

    setIsGenerating(true)
    try {
      const response = await fetch('/api/claims/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate: selectedCandidate,
          claimType,
          targetScope,
        }),
      })

      const data = await response.json()
      const newVersion: ClaimVersion = data.claimVersion

      // Update project
      const updatedProject = {
        ...project!,
        claimVersions: [...(project?.claimVersions || []), newVersion],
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
      setClaimVersions(updatedProject.claimVersions)
      setSelectedVersion(newVersion)
    } catch (error) {
      console.error('Error generating claim:', error)
      alert('Error generating claim. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRefine = async (versionId: string) => {
    setIsGenerating(true)
    try {
      const response = await fetch('/api/claims/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          claimVersion: claimVersions.find((v) => v.id === versionId),
        }),
      })

      const data = await response.json()
      const refined: ClaimVersion = data.refinedVersion

      // Update project
      const updatedVersions = claimVersions.map((v) =>
        v.id === versionId ? refined : v
      )

      const updatedProject = {
        ...project!,
        claimVersions: updatedVersions,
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
      setClaimVersions(updatedVersions)
      setSelectedVersion(refined)
    } catch (error) {
      console.error('Error refining claim:', error)
      alert('Error refining claim. Please try again.')
    } finally {
      setIsGenerating(false)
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
          <h1 className="text-3xl font-bold text-gray-900">Draft & Refine Claims</h1>
          <p className="mt-1 text-sm text-gray-600">
            Suggest first independent claim and refine for clarity
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {claimVersions.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Generate First Claim
            </h2>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Claim Type
                </label>
                <select
                  value={claimType}
                  onChange={(e) =>
                    setClaimType(e.target.value as typeof claimType)
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 bg-white"
                >
                  <option value="system">System</option>
                  <option value="method">Method</option>
                  <option value="device">Device</option>
                  <option value="composition">Composition</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Scope
                </label>
                <select
                  value={targetScope}
                  onChange={(e) =>
                    setTargetScope(e.target.value as typeof targetScope)
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900 bg-white"
                >
                  <option value="broad">Broad</option>
                  <option value="medium">Medium</option>
                  <option value="narrow">Narrow</option>
                </select>
              </div>
            </div>
            <button
              onClick={handleGenerateClaim}
              disabled={isGenerating}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition"
            >
              {isGenerating ? 'Generating...' : 'Generate Claim'}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Version Selector */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Claim Versions
              </h2>
              <div className="flex flex-wrap gap-2">
                {claimVersions.map((version, idx) => (
                  <button
                    key={version.id}
                    onClick={() => setSelectedVersion(version)}
                    className={`px-4 py-2 rounded-lg border transition ${
                      selectedVersion?.id === version.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    Version {idx + 1}
                  </button>
                ))}
                <button
                  onClick={handleGenerateClaim}
                  disabled={isGenerating}
                  className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition"
                >
                  + New
                </button>
              </div>
            </div>

            {selectedVersion && (
              <>
                {/* Independent Claim */}
                <div className="bg-white rounded-xl shadow-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold text-gray-900">
                      Independent Claim
                    </h2>
                    <button
                      onClick={() => handleRefine(selectedVersion.id)}
                      disabled={isGenerating}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Refine
                    </button>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-900 leading-relaxed">
                      {selectedVersion.independentClaim}
                    </p>
                  </div>
                </div>

                {/* Dependent Claims */}
                {selectedVersion.dependentClaims.length > 0 && (
                  <div className="bg-white rounded-xl shadow-lg p-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">
                      Dependent Claims
                    </h2>
                    <div className="space-y-3">
                      {selectedVersion.dependentClaims.map((claim, idx) => (
                        <div key={idx} className="bg-gray-50 p-4 rounded-lg">
                          <p className="text-gray-900 leading-relaxed">
                            {idx + 2}. {claim}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Definitions */}
                {Object.keys(selectedVersion.definitions).length > 0 && (
                  <div className="bg-white rounded-xl shadow-lg p-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">
                      Definitions / Glossary
                    </h2>
                    <dl className="space-y-2">
                      {Object.entries(selectedVersion.definitions).map(([term, def]) => (
                        <div key={term} className="border-l-4 border-blue-500 pl-4">
                          <dt className="font-semibold text-gray-900">{term}</dt>
                          <dd className="text-gray-700">{def}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {/* Support Check */}
                {selectedVersion.supportCheck.length > 0 && (
                  <div className="bg-white rounded-xl shadow-lg p-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">
                      Specification Support Check
                    </h2>
                    <div className="space-y-2">
                      {selectedVersion.supportCheck.map((check, idx) => (
                        <div
                          key={idx}
                          className={`flex items-start p-3 rounded-lg ${
                            check.supported ? 'bg-green-50' : 'bg-red-50'
                          }`}
                        >
                          {check.supported ? (
                            <CheckCircle className="w-5 h-5 text-green-600 mr-2 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-5 h-5 text-red-600 mr-2 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <div className="font-medium text-gray-900">{check.element}</div>
                            {check.disclosureText && (
                              <div className="text-sm text-gray-600 mt-1">
                                Support: {check.disclosureText}
                              </div>
                            )}
                            {!check.supported && (
                              <div className="text-sm text-red-600 mt-1">
                                ⚠️ This element needs specification support
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Refinements */}
                {selectedVersion.refinements &&
                  selectedVersion.refinements.length > 0 && (
                    <div className="bg-white rounded-xl shadow-lg p-6">
                      <h2 className="text-xl font-semibold text-gray-900 mb-4">
                        Refinement Checks
                      </h2>
                      <div className="space-y-4">
                        {selectedVersion.refinements.map((refinement, idx) => (
                          <div key={idx} className="border border-gray-200 rounded-lg p-4">
                            <h3 className="font-semibold text-gray-900 mb-3">
                              Version: {refinement.version}
                            </h3>
                            <div className="space-y-2 mb-4">
                              {refinement.checks.map((check, cidx) => (
                                <div
                                  key={cidx}
                                  className={`flex items-center p-2 rounded ${
                                    check.passed ? 'bg-green-50' : 'bg-yellow-50'
                                  }`}
                                >
                                  {check.passed ? (
                                    <CheckCircle className="w-4 h-4 text-green-600 mr-2" />
                                  ) : (
                                    <AlertCircle className="w-4 h-4 text-yellow-600 mr-2" />
                                  )}
                                  <span className="text-sm text-gray-700">
                                    {check.type}: {check.issue || 'OK'}
                                  </span>
                                  {check.suggestion && (
                                    <span className="text-xs text-gray-600 ml-2">
                                      ({check.suggestion})
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                            {refinement.alternativeVersions && (
                              <div className="space-y-3 mt-4">
                                {refinement.alternativeVersions.broader && (
                                  <div>
                                    <h4 className="font-medium text-gray-900 mb-1">
                                      Broader Version:
                                    </h4>
                                    <p className="text-sm text-gray-700 bg-blue-50 p-2 rounded">
                                      {refinement.alternativeVersions.broader}
                                    </p>
                                  </div>
                                )}
                                {refinement.alternativeVersions.defensible && (
                                  <div>
                                    <h4 className="font-medium text-gray-900 mb-1">
                                      Defensible Version:
                                    </h4>
                                    <p className="text-sm text-gray-700 bg-green-50 p-2 rounded">
                                      {refinement.alternativeVersions.defensible}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  )
}





