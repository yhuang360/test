'use client'

import Link from 'next/link'
import { Sparkles, FileSearch, FileText, TrendingUp } from 'lucide-react'

export default function Home() {
  // Removed auto-redirect logic - users should see the home page and choose where to go

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-3xl font-bold text-gray-900">
            Patentability Assessment Workspace
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Comprehensive patentability assessment for individual inventors
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            One Workspace, Six Capabilities
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            From idea brief to formal disclosure document - all in one integrated workspace
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <Sparkles className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              A. Brainstorm & Rank
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Generate 3-5 candidate inventions ranked by patent potential (Trend / Competitor / Prior Art)
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <FileSearch className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              B. Evaluate Patentability
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Focused search with novelty & inventive step assessment
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <TrendingUp className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              C. Prior Art Search
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Deep, exportable search with CPC and contextualized synonym search
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <FileText className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              D. Draft Claims
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Suggest first independent claim with dependent claim ideas
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <FileText className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              E. Refine Claims
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Clarity, conciseness, and patent drafting hygiene checks
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <FileText className="w-10 h-10 text-blue-600 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              F. Disclosure Export
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Prepare formal invention disclosure document (DOCX)
            </p>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/projects"
            className="inline-flex items-center px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition text-lg shadow-lg hover:shadow-xl"
          >
            Get Started
          </Link>
        </div>

        <div className="mt-16 bg-white rounded-xl shadow-lg p-8">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">
            How It Works
          </h3>
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <div className="text-2xl font-bold text-blue-600 mb-2">1</div>
              <h4 className="font-semibold text-gray-900 mb-2">Create Project</h4>
              <p className="text-sm text-gray-600">
                Provide industry, problem statement, constraints, competitors, and use cases
              </p>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600 mb-2">2</div>
              <h4 className="font-semibold text-gray-900 mb-2">Brainstorm & Rank</h4>
              <p className="text-sm text-gray-600">
                Generate candidate inventions ranked by patent potential using our transparent scoring model
              </p>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600 mb-2">3</div>
              <h4 className="font-semibold text-gray-900 mb-2">Evaluate & Draft</h4>
              <p className="text-sm text-gray-600">
                Evaluate patentability, search prior art, draft claims, and export disclosure
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-16 bg-white border-t border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-gray-600">
          <p>© 2024 Patentability Assessment Workspace. For informational purposes only.</p>
          <p className="mt-2">This tool provides preliminary assessment and does not constitute legal advice.</p>
        </div>
      </footer>
    </div>
  )
}


