'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { FileText, Download, Edit } from 'lucide-react'
import { Project, DisclosureDoc } from '@/types'

export default function DisclosurePage() {
  const params = useParams()
  const projectId = params?.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [disclosure, setDisclosure] = useState<DisclosureDoc | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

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
          if (found.disclosureDoc) {
            setDisclosure(found.disclosureDoc)
          }
        }
      }
    }
  }

  const handleGenerate = async () => {
    if (!project) return

    setIsGenerating(true)
    try {
      const response = await fetch('/api/disclosure/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project }),
      })

      const data = await response.json()
      const newDisclosure: DisclosureDoc = data.disclosure

      // Update project
      const updatedProject = {
        ...project,
        disclosureDoc: newDisclosure,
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
      setDisclosure(newDisclosure)
    } catch (error) {
      console.error('Error generating disclosure:', error)
      alert('Error generating disclosure. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleExport = async () => {
    if (!disclosure) return

    setIsExporting(true)
    try {
      const response = await fetch('/api/disclosure/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ disclosure }),
      })

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `disclosure-${disclosure.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.docx`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting disclosure:', error)
      alert('Error exporting disclosure. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  if (!project) {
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Formal Invention Disclosure
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                Prepare and export your disclosure document
              </p>
            </div>
            {disclosure && (
              <button
                onClick={handleExport}
                disabled={isExporting}
                className="inline-flex items-center px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold rounded-lg transition"
              >
                <Download className="w-5 h-5 mr-2" />
                {isExporting ? 'Exporting...' : 'Export DOCX'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!disclosure ? (
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <FileText className="w-16 h-16 text-blue-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              Generate Disclosure Document
            </h2>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              We'll compile all your project information into a well-formed disclosure document
              including title, field, background, summary, detailed description, advantages, use
              cases, glossary, and claim set.
            </p>
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="inline-flex items-center px-8 py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition text-lg"
            >
              <FileText className="w-6 h-6 mr-2" />
              {isGenerating ? 'Generating...' : 'Generate Disclosure'}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Title */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{disclosure.title}</h2>
            </div>

            {/* Field */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Field of the Invention</h3>
              <p className="text-gray-700">{disclosure.field}</p>
            </div>

            {/* Background */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Background</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{disclosure.background}</p>
            </div>

            {/* Summary */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Summary</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{disclosure.summary}</p>
            </div>

            {/* Brief Description of Drawings */}
            {disclosure.briefDescriptionDrawings && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Brief Description of Drawings
                </h3>
                <p className="text-gray-700 whitespace-pre-wrap">
                  {disclosure.briefDescriptionDrawings}
                </p>
              </div>
            )}

            {/* Detailed Description */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Detailed Description
              </h3>
              <div className="text-gray-700 whitespace-pre-wrap">
                {disclosure.detailedDescription}
              </div>
            </div>

            {/* Advantages */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Advantages / Technical Effect
              </h3>
              <p className="text-gray-700 whitespace-pre-wrap">{disclosure.advantages}</p>
            </div>

            {/* Example Use Cases */}
            {disclosure.exampleUseCases.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Example Use Cases</h3>
                <ul className="list-disc list-inside space-y-2 text-gray-700">
                  {disclosure.exampleUseCases.map((useCase, idx) => (
                    <li key={idx}>{useCase}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Glossary */}
            {Object.keys(disclosure.glossary).length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Glossary</h3>
                <dl className="space-y-3">
                  {Object.entries(disclosure.glossary).map(([term, definition]) => (
                    <div key={term} className="border-l-4 border-blue-500 pl-4">
                      <dt className="font-semibold text-gray-900">{term}</dt>
                      <dd className="text-gray-700">{definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {/* Claim Set */}
            {disclosure.claimSet && disclosure.claimSet.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Claim Set</h3>
                <div className="space-y-3">
                  {disclosure.claimSet.map((claim, idx) => (
                    <div key={idx} className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-gray-900 leading-relaxed">
                        {idx + 1}. {claim}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Prior Art Appendix */}
            {disclosure.priorArtAppendix && disclosure.priorArtAppendix.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Prior Art Appendix</h3>
                <div className="space-y-3">
                  {disclosure.priorArtAppendix.map((art, idx) => (
                    <div key={idx} className="border border-gray-200 rounded-lg p-4">
                      <h4 className="font-semibold text-gray-900">{art.title}</h4>
                      {art.publicationNumber && (
                        <p className="text-sm text-gray-600">
                          {art.publicationNumber} ({art.publicationDate})
                        </p>
                      )}
                      <p className="text-sm text-gray-700 mt-2">{art.summary}</p>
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
            )}
          </div>
        )}
      </main>
    </div>
  )
}





