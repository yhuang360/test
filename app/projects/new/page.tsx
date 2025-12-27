'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Industry, MachineComponent } from '@/types'
import { generateId } from '@/lib/utils'

const industries: Industry[] = [
  'Generalist',
  'Agricultural and Food Technology',
  'AI',
  'Automotive, transportation, and aerospace',
  'Business methods',
  'Chemical and materials science',
  'Consumer goods',
  'Digital communication and telecommunications',
  'Electronics and electrical engineering',
  'Energy and clean technology',
  'Mechanical, industrial, and manufacturing',
  'Medical devices and healthcare technologies',
  'Pharmaceuticals, biotechnology, and life sciences',
  'Semiconductors',
  'Software and computer technology',
]

interface CompetitorInput {
  companyName: string
  productLinks: string[]
  keywords: string[]
}

export default function NewProjectPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [formData, setFormData] = useState({
    projectName: '',
    industry: '' as Industry | '',
    problemStatement: '',
    constraints: '',
    targetUsers: '',
    useCases: '',
    designNotes: '',
    architecture: '',
  })
  const [competitors, setCompetitors] = useState<CompetitorInput[]>([])
  const [currentCompetitor, setCurrentCompetitor] = useState<CompetitorInput>({
    companyName: '',
    productLinks: [],
    keywords: [],
  })
  const [isLoading, setIsLoading] = useState(false)
  const [drawingFile, setDrawingFile] = useState<File | null>(null)
  const [drawingPreview, setDrawingPreview] = useState<string | null>(null)
  const [drawingComponents, setDrawingComponents] = useState<MachineComponent[]>([])
  const [isAnalyzingDrawing, setIsAnalyzingDrawing] = useState(false)

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  const addCompetitor = () => {
    if (currentCompetitor.companyName.trim()) {
      setCompetitors([...competitors, { ...currentCompetitor }])
      setCurrentCompetitor({ companyName: '', productLinks: [], keywords: [] })
    }
  }

  const removeCompetitor = (index: number) => {
    setCompetitors(competitors.filter((_, i) => i !== index))
  }

  const handleDrawingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file')
      return
    }

    setDrawingFile(file)

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setDrawingPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleAnalyzeDrawing = async () => {
    if (!drawingFile) return

    setIsAnalyzingDrawing(true)
    try {
      const formDataToSend = new FormData()
      formDataToSend.append('image', drawingFile)
      if (formData.designNotes) {
        formDataToSend.append('description', formData.designNotes)
      }

      const response = await fetch('/api/analyze-drawing', {
        method: 'POST',
        body: formDataToSend,
      })

      if (!response.ok) {
        throw new Error('Failed to analyze drawing')
      }

      const data = await response.json()
      setDrawingComponents(data.components.map((comp: any) => ({
        name: comp.name,
        type: comp.type,
        description: comp.description,
      })))
    } catch (error) {
      console.error('Error analyzing drawing:', error)
      alert('Failed to analyze drawing. Please try again.')
    } finally {
      setIsAnalyzingDrawing(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const projectId = generateId()
      const briefId = generateId()

      const project = {
        id: projectId,
        name: formData.projectName || `Project ${new Date().toLocaleDateString()}`,
        brief: {
          id: briefId,
          industry: formData.industry as Industry,
          problemStatement: formData.problemStatement,
          constraints: formData.constraints || undefined,
          targetUsers: formData.targetUsers || undefined,
          useCases: formData.useCases || undefined,
          knownCompetitors: competitors.length > 0 ? competitors : undefined,
          designNotes: formData.designNotes || undefined,
          drawingUrl: drawingPreview || undefined,
          drawingComponents: drawingComponents.length > 0 ? drawingComponents : undefined,
          architecture: formData.architecture
            ? formData.architecture.split('\n').filter((line) => line.trim())
            : undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        candidates: [],
        searchRuns: [],
        claimVersions: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      // Save to localStorage
      if (typeof window !== 'undefined') {
        const existing = localStorage.getItem('patentProjects')
        const projects = existing ? JSON.parse(existing) : []
        projects.push(project)
        localStorage.setItem('patentProjects', JSON.stringify(projects))
        localStorage.setItem('currentProject', JSON.stringify(project))
      }

      router.push(`/projects/${projectId}/brainstorm`)
    } catch (error) {
      console.error('Error creating project:', error)
      alert('An error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-3xl font-bold text-gray-900">New Project</h1>
          <p className="mt-1 text-sm text-gray-600">
            Create a new patentability assessment workspace
          </p>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Project Name */}
            <div>
              <label htmlFor="projectName" className="block text-sm font-medium text-gray-700 mb-2">
                Project Name
              </label>
              <input
                type="text"
                id="projectName"
                name="projectName"
                value={formData.projectName}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="e.g., Smart Sensor Network System"
              />
            </div>

            {/* Industry */}
            <div>
              <label htmlFor="industry" className="block text-sm font-medium text-gray-700 mb-2">
                Industry <span className="text-red-500">*</span>
              </label>
              <select
                id="industry"
                name="industry"
                required
                value={formData.industry}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
              >
                <option value="">Select an industry</option>
                {industries.map((industry) => (
                  <option key={industry} value={industry}>
                    {industry}
                  </option>
                ))}
              </select>
            </div>

            {/* Problem Statement */}
            <div>
              <label htmlFor="problemStatement" className="block text-sm font-medium text-gray-700 mb-2">
                Problem Statement <span className="text-red-500">*</span>
              </label>
              <textarea
                id="problemStatement"
                name="problemStatement"
                required
                rows={5}
                value={formData.problemStatement}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-gray-900"
                placeholder="Describe the problem your invention aims to solve..."
              />
            </div>

            {/* Constraints */}
            <div>
              <label htmlFor="constraints" className="block text-sm font-medium text-gray-700 mb-2">
                Constraints (cost, latency, materials, regulations)
              </label>
              <textarea
                id="constraints"
                name="constraints"
                rows={3}
                value={formData.constraints}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-gray-900"
                placeholder="Any constraints or limitations to consider..."
              />
            </div>

            {/* Target Users */}
            <div>
              <label htmlFor="targetUsers" className="block text-sm font-medium text-gray-700 mb-2">
                Target Users
              </label>
              <input
                type="text"
                id="targetUsers"
                name="targetUsers"
                value={formData.targetUsers}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900"
                placeholder="Who will use this invention?"
              />
            </div>

            {/* Use Cases */}
            <div>
              <label htmlFor="useCases" className="block text-sm font-medium text-gray-700 mb-2">
                Use Cases
              </label>
              <textarea
                id="useCases"
                name="useCases"
                rows={4}
                value={formData.useCases}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-gray-900"
                placeholder="Describe specific use cases..."
              />
            </div>

            {/* Competitors */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Known Competitors
              </label>
              <div className="space-y-3">
                {competitors.map((comp, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <div className="font-medium">{comp.companyName}</div>
                      {comp.keywords.length > 0 && (
                        <div className="text-sm text-gray-600">
                          Keywords: {comp.keywords.join(', ')}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCompetitor(index)}
                      className="text-red-600 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={currentCompetitor.companyName}
                    onChange={(e) =>
                      setCurrentCompetitor({
                        ...currentCompetitor,
                        companyName: e.target.value,
                      })
                    }
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        addCompetitor()
                      }
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900"
                    placeholder="Company name"
                  />
                  <button
                    type="button"
                    onClick={addCompetitor}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            {/* Design Notes */}
            <div>
              <label htmlFor="designNotes" className="block text-sm font-medium text-gray-700 mb-2">
                Design Notes / Sketches (optional)
              </label>
              <textarea
                id="designNotes"
                name="designNotes"
                rows={4}
                value={formData.designNotes}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-gray-900 mb-3"
                placeholder="Draft design notes, sketches descriptions, etc."
              />
              
              {/* Drawing Upload */}
              <div className="mt-4">
                <label htmlFor="drawing" className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Drawing / Sketch (optional)
                </label>
                <div className="flex flex-col gap-3">
                  <input
                    type="file"
                    id="drawing"
                    accept="image/*"
                    onChange={handleDrawingChange}
                    className="block w-full text-sm text-gray-900 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                  
                  {drawingPreview && (
                    <div className="mt-2">
                      <img
                        src={drawingPreview}
                        alt="Drawing preview"
                        className="max-w-full max-h-64 rounded-lg border border-gray-300"
                      />
                      <button
                        type="button"
                        onClick={handleAnalyzeDrawing}
                        disabled={isAnalyzingDrawing}
                        className="mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-semibold rounded-lg transition"
                      >
                        {isAnalyzingDrawing ? 'Analyzing...' : 'Analyze Drawing for Components'}
                      </button>
                    </div>
                  )}

                  {drawingComponents.length > 0 && (
                    <div className="mt-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="font-semibold text-gray-900 mb-2">Identified Components:</h4>
                      <ul className="space-y-1">
                        {drawingComponents.map((comp, idx) => (
                          <li key={idx} className="text-sm text-gray-700">
                            <span className="font-medium">{comp.name}</span>
                            {comp.type && <span className="text-gray-600"> ({comp.type})</span>}
                            {comp.description && (
                              <span className="text-gray-600"> - {comp.description}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-gray-600 mt-2 italic">
                        These components will be incorporated into prior art searches.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Architecture */}
            <div>
              <label htmlFor="architecture" className="block text-sm font-medium text-gray-700 mb-2">
                Architecture Bullets (optional)
              </label>
              <textarea
                id="architecture"
                name="architecture"
                rows={4}
                value={formData.architecture}
                onChange={handleInputChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-gray-900"
                placeholder="One bullet point per line..."
              />
            </div>

            {/* Submit */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-4 px-6 rounded-lg transition"
              >
                {isLoading ? 'Creating Project...' : 'Create Project & Start Brainstorm'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  )
}





