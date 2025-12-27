'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Sparkles,
  FileSearch,
  FileText,
  CheckCircle,
  ArrowRight,
  ClipboardList,
} from 'lucide-react'
import { Project } from '@/types'

export default function ProjectDetailPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params?.id as string
  const [project, setProject] = useState<Project | null>(null)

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
        }
      }
    }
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

  const steps = [
    {
      id: 'brainstorm',
      name: 'Brainstorm Ideas',
      description: 'Generate and rank candidate inventions',
      icon: Sparkles,
      href: `/projects/${projectId}/brainstorm`,
      completed: project.candidates.length > 0,
    },
    {
      id: 'evaluate',
      name: 'Evaluate Patentability',
      description: 'Focused search + novelty & inventive step',
      icon: FileSearch,
      href: `/projects/${projectId}/evaluate`,
      completed: !!project.patentabilityReport,
    },
    {
      id: 'search',
      name: 'Prior Art Search',
      description: 'Deep, exportable search',
      icon: ClipboardList,
      href: `/projects/${projectId}/search`,
      completed: project.searchRuns.length > 0,
    },
    {
      id: 'claims',
      name: 'Draft Claims',
      description: 'Suggest and refine claims',
      icon: FileText,
      href: `/projects/${projectId}/claims`,
      completed: project.claimVersions.length > 0,
    },
    {
      id: 'disclosure',
      name: 'Disclosure Document',
      description: 'Prepare formal invention disclosure',
      icon: CheckCircle,
      href: `/projects/${projectId}/disclosure`,
      completed: !!project.disclosureDoc,
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
              <p className="mt-1 text-sm text-gray-600">{project.brief.industry}</p>
            </div>
            <Link
              href="/projects"
              className="text-gray-600 hover:text-gray-900 font-medium"
            >
              Back to Projects
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Workflow Steps</h2>
          <p className="text-gray-600">
            Complete each step to build your comprehensive patentability assessment
          </p>
        </div>

        <div className="space-y-4">
          {steps.map((step, index) => {
            const Icon = step.icon
            const isActive = index === 0 || steps[index - 1].completed

            return (
              <Link
                key={step.id}
                href={step.href}
                className={`block bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition ${
                  !isActive ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                onClick={(e) => {
                  if (!isActive) e.preventDefault()
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                        step.completed
                          ? 'bg-green-100 text-green-600'
                          : isActive
                          ? 'bg-blue-100 text-blue-600'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {step.completed ? (
                        <CheckCircle className="w-6 h-6" />
                      ) : (
                        <Icon className="w-6 h-6" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{step.name}</h3>
                      <p className="text-sm text-gray-600">{step.description}</p>
                    </div>
                  </div>
                  <ArrowRight
                    className={`w-5 h-5 ${
                      isActive ? 'text-gray-400' : 'text-gray-300'
                    }`}
                  />
                </div>
              </Link>
            )
          })}
        </div>

        {/* Quick Stats */}
        <div className="mt-12 grid md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-gray-900">
              {project.candidates.length}
            </div>
            <div className="text-sm text-gray-600">Candidates</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-gray-900">
              {project.searchRuns.length}
            </div>
            <div className="text-sm text-gray-600">Search Runs</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-gray-900">
              {project.claimVersions.length}
            </div>
            <div className="text-sm text-gray-600">Claim Versions</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-gray-900">
              {project.disclosureDoc ? 'Yes' : 'No'}
            </div>
            <div className="text-sm text-gray-600">Disclosure Ready</div>
          </div>
        </div>
      </main>
    </div>
  )
}





