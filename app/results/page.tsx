'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface AssessmentResult {
  score: number
  novelty: {
    score: number
    reasoning: string
    riskLevel: 'low' | 'medium' | 'high'
  }
  nonObviousness: {
    score: number
    reasoning: string
    riskLevel: 'low' | 'medium' | 'high'
  }
  utility: {
    score: number
    reasoning: string
    riskLevel: 'low' | 'medium' | 'high'
  }
  priorArt: {
    found: number
    similar: Array<{
      title: string
      year: number
      relevance: string
    }>
  }
  recommendations: string[]
  overallAssessment: string
}

function getScoreColor(score: number): string {
  if (score >= 70) return 'text-green-600'
  if (score >= 50) return 'text-yellow-600'
  return 'text-red-600'
}

function getRiskColor(riskLevel: string): string {
  if (riskLevel === 'low') return 'bg-green-100 text-green-800 border-green-300'
  if (riskLevel === 'medium') return 'bg-yellow-100 text-yellow-800 border-yellow-300'
  return 'bg-red-100 text-red-800 border-red-300'
}

export default function ResultsPage() {
  const router = useRouter()
  const [result, setResult] = useState<AssessmentResult | null>(null)

  useEffect(() => {
    // Retrieve result from sessionStorage
    if (typeof window !== 'undefined') {
      const storedResult = sessionStorage.getItem('assessmentResult')
      if (storedResult) {
        setResult(JSON.parse(storedResult))
      } else {
        // Redirect to home if no result
        router.push('/')
      }
    }
  }, [router])

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading results...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Patentability Assessment Results
              </h1>
              <p className="mt-1 text-sm text-gray-600">
                Detailed analysis of your invention's patentability
              </p>
            </div>
            <Link
              href="/"
              className="px-4 py-2 text-blue-600 hover:text-blue-700 font-medium"
            >
              New Assessment
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Overall Score */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="text-center">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">
              Overall Patentability Score
            </h2>
            <div className="inline-flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white mb-4">
              <span className="text-4xl font-bold">{result.score}</span>
              <span className="text-xl ml-1">/100</span>
            </div>
            <p className="text-gray-700 text-lg max-w-3xl mx-auto">
              {result.overallAssessment}
            </p>
          </div>
        </div>

        {/* Assessment Criteria */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Novelty */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Novelty</h3>
              <span className={`text-2xl font-bold ${getScoreColor(result.novelty.score)}`}>
                {result.novelty.score}
              </span>
            </div>
            <div className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${getRiskColor(result.novelty.riskLevel)} mb-4`}>
              {result.novelty.riskLevel.toUpperCase()} RISK
            </div>
            <p className="text-sm text-gray-600">{result.novelty.reasoning}</p>
          </div>

          {/* Non-Obviousness */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Non-Obviousness</h3>
              <span className={`text-2xl font-bold ${getScoreColor(result.nonObviousness.score)}`}>
                {result.nonObviousness.score}
              </span>
            </div>
            <div className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${getRiskColor(result.nonObviousness.riskLevel)} mb-4`}>
              {result.nonObviousness.riskLevel.toUpperCase()} RISK
            </div>
            <p className="text-sm text-gray-600">{result.nonObviousness.reasoning}</p>
          </div>

          {/* Utility */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Utility</h3>
              <span className={`text-2xl font-bold ${getScoreColor(result.utility.score)}`}>
                {result.utility.score}
              </span>
            </div>
            <div className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${getRiskColor(result.utility.riskLevel)} mb-4`}>
              {result.utility.riskLevel.toUpperCase()} RISK
            </div>
            <p className="text-sm text-gray-600">{result.utility.reasoning}</p>
          </div>
        </div>

        {/* Prior Art */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">
            Prior Art Analysis
          </h3>
          <p className="text-gray-600 mb-4">
            Found {result.priorArt.found} potentially similar patent(s) in preliminary search.
          </p>
          {result.priorArt.similar.length > 0 && (
            <div className="space-y-3">
              {result.priorArt.similar.map((patent, index) => (
                <div
                  key={index}
                  className="p-4 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{patent.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">
                        Year: {patent.year} • Relevance: {patent.relevance}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-sm text-gray-500 mt-4 italic">
            Note: This is a preliminary analysis. A comprehensive prior art search using professional patent databases is recommended.
          </p>
        </div>

        {/* Recommendations */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">
            Recommendations
          </h3>
          <ul className="space-y-3">
            {result.recommendations.map((rec, index) => (
              <li key={index} className="flex items-start">
                <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-semibold mr-3 mt-0.5">
                  {index + 1}
                </span>
                <span className="text-gray-700 flex-1">{rec}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 justify-center">
          <Link
            href="/"
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition duration-200 shadow-lg hover:shadow-xl"
          >
            Start New Assessment
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-16 bg-white border-t border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-gray-600">
          <p>© 2026 Patentability Assessment Tool. For informational purposes only.</p>
          <p className="mt-2">This tool provides preliminary assessment and does not constitute legal advice.</p>
        </div>
      </footer>
    </div>
  )
}

