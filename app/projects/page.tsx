'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, FileText, Calendar, Trash2 } from 'lucide-react'
import { Project } from '@/types'
import { formatDate } from '@/lib/utils'

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])

  useEffect(() => {
    // Load projects from localStorage
    loadProjects()
  }, [])

  const loadProjects = () => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('patentProjects')
      if (stored) {
        setProjects(JSON.parse(stored))
      }
    }
  }

  const handleDeleteProject = (projectId: string, projectName: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!confirm(`Are you sure you want to delete "${projectName}"? This action cannot be undone.`)) {
      return
    }

    if (typeof window !== 'undefined') {
      // Remove project from localStorage
      const stored = localStorage.getItem('patentProjects')
      if (stored) {
        const projects: Project[] = JSON.parse(stored)
        const updatedProjects = projects.filter((p) => p.id !== projectId)
        localStorage.setItem('patentProjects', JSON.stringify(updatedProjects))
        
        // If deleted project is the current project, remove it
        const currentProject = localStorage.getItem('currentProject')
        if (currentProject) {
          try {
            const current = JSON.parse(currentProject)
            if (current.id === projectId) {
              localStorage.removeItem('currentProject')
            }
          } catch (e) {
            // Invalid JSON, ignore
          }
        }
        
        // Update state
        setProjects(updatedProjects)
      }
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Patentability Workspace
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                Manage your patentability assessment projects
              </p>
            </div>
            <Link
              href="/projects/new"
              className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
            >
              <Plus className="w-5 h-5 mr-2" />
              New Project
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {projects.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No projects yet
            </h2>
            <p className="text-gray-600 mb-6">
              Get started by creating your first patentability assessment project
            </p>
            <Link
              href="/projects/new"
              className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create Project
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div
                key={project.id}
                className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition relative group"
              >
                <Link
                  href={`/projects/${project.id}`}
                  className="block"
                >
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {project.name}
                  </h3>
                  <p className="text-sm text-gray-600 mb-4">
                    {project.brief.industry}
                  </p>
                  <div className="flex items-center text-sm text-gray-500">
                    <Calendar className="w-4 h-4 mr-2" />
                    {formatDate(project.createdAt)}
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                      {project.candidates.length} candidate{project.candidates.length !== 1 ? 's' : ''}
                    </span>
                    {project.selectedCandidateId && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                        Active
                      </span>
                    )}
                  </div>
                </Link>
                <button
                  onClick={(e) => handleDeleteProject(project.id, project.name, e)}
                  className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition opacity-0 group-hover:opacity-100"
                  title="Delete project"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}





