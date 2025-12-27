'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { Search, Download, Save, Filter } from 'lucide-react'
import { Project, PriorArtHit } from '@/types'

export default function SearchPage() {
  const params = useParams()
  const projectId = params?.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null)
  const [searchResults, setSearchResults] = useState<PriorArtHit[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [filters, setFilters] = useState({
    jurisdictions: [] as string[],
    dateRange: { start: '', end: '' },
    assignees: [] as string[],
  })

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
        }
      }
    }
  }

  const handleSearch = async () => {
    if (!selectedCandidate) return

    setIsSearching(true)
    try {
      const response = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidate: selectedCandidate,
          filters,
        }),
      })

      const data = await response.json()
      setSearchResults(data.results || [])
    } catch (error) {
      console.error('Error searching:', error)
      alert('Error performing search. Please try again.')
    } finally {
      setIsSearching(false)
    }
  }

  const handleExport = () => {
    // Export to CSV
    const csvContent =
      'Title,Publication Number,Publication Date,Assignee,Relevance,Summary\n' +
      searchResults
        .map(
          (r) =>
            `"${r.title}","${r.publicationNumber || ''}","${r.publicationDate || ''}","${r.assignee || ''}",${r.relevance},"${r.summary}"`
        )
        .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `prior-art-search-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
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
          <h1 className="text-3xl font-bold text-gray-900">Prior Art Search</h1>
          <p className="mt-1 text-sm text-gray-600">
            Deep, exportable search with CPC and contextualized synonym search
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Search Profile (Auto-generated)
          </h2>
          <div className="grid md:grid-cols-2 gap-4 mb-4">
            <div>
              <h3 className="font-medium text-gray-700 mb-2">Structural Elements</h3>
              <ul className="text-sm text-gray-600 list-disc list-inside">
                {selectedCandidate.potentialClaimElements.slice(0, 3).map((el: string, idx: number) => (
                  <li key={idx}>{el}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-medium text-gray-700 mb-2">Functional Elements</h3>
              <ul className="text-sm text-gray-600 list-disc list-inside">
                <li>Processing capability</li>
                <li>Data management</li>
                <li>Real-time monitoring</li>
              </ul>
            </div>
          </div>
          <div className="bg-blue-50 p-3 rounded-lg text-sm text-gray-700">
            <strong>Note:</strong> Search uses CPC codes and contextualized synonym search in
            Google Patents to find relevant prior art.
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <Filter className="w-5 h-5 mr-2" />
              Search Filters
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Jurisdictions
              </label>
              <select
                multiple
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 bg-white"
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions, (option) => option.value)
                  setFilters({ ...filters, jurisdictions: selected })
                }}
              >
                <option value="US">United States</option>
                <option value="EP">Europe</option>
                <option value="WO">WIPO (PCT)</option>
                <option value="JP">Japan</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date Range Start
              </label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 bg-white"
                value={filters.dateRange.start}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    dateRange: { ...filters.dateRange, start: e.target.value },
                  })
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date Range End
              </label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-gray-900 bg-white"
                value={filters.dateRange.end}
                onChange={(e) =>
                  setFilters({
                    ...filters,
                    dateRange: { ...filters.dateRange, end: e.target.value },
                  })
                }
              />
            </div>
          </div>
          <button
            onClick={handleSearch}
            disabled={isSearching}
            className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg transition"
          >
            <Search className="w-5 h-5 mr-2" />
            {isSearching ? 'Searching...' : 'Launch Search'}
          </button>
        </div>

        {searchResults.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">
                Search Results ({searchResults.length})
              </h2>
              <button
                onClick={handleExport}
                className="inline-flex items-center px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-lg transition"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </button>
            </div>

            <div className="space-y-4">
              {searchResults.map((result, idx) => (
                <div
                  key={idx}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">{result.title}</h3>
                      <div className="text-sm text-gray-600 space-y-1">
                        {result.publicationNumber && (
                          <div>Publication: {result.publicationNumber}</div>
                        )}
                        {result.publicationDate && (
                          <div>Date: {result.publicationDate}</div>
                        )}
                        {result.assignee && <div>Assignee: {result.assignee}</div>}
                        <div>Relevance: {(result.relevance * 100).toFixed(0)}%</div>
                      </div>
                    </div>
                    {result.url && (
                      <a
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-700 text-sm ml-4"
                      >
                        View →
                      </a>
                    )}
                  </div>
                  <p className="text-gray-700 text-sm mb-2">{result.summary}</p>
                  {result.cpcCodes && result.cpcCodes.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {result.cpcCodes.map((code, cidx) => (
                        <span
                          key={cidx}
                          className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded"
                        >
                          CPC: {code}
                        </span>
                      ))}
                    </div>
                  )}
                  {result.keyPassages && result.keyPassages.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <h4 className="text-sm font-semibold text-gray-900 mb-1">
                        Key Passages:
                      </h4>
                      <ul className="text-sm text-gray-600 list-disc list-inside">
                        {result.keyPassages.slice(0, 3).map((passage, pidx) => (
                          <li key={pidx}>{passage}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <button className="mt-3 text-sm text-blue-600 hover:text-blue-700">
                    Add to Evidence Set
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {searchResults.length === 0 && !isSearching && (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center">
            <Search className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              No search performed yet
            </h2>
            <p className="text-gray-600">
              Use the filters above to configure your search and click "Launch Search" to find
              relevant prior art.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}





