# Patentability Assessment Workspace

A comprehensive web application for individual inventors to assess patentability from idea brief to formal disclosure document. The workspace includes six integrated capabilities in a single unified system.

## Features - Six Capabilities

### A. Brainstorm & Rank Patent Ideas
- Generate 3-5 candidate inventions from problem statement
- Rank by patent potential using transparent scoring:
  - **Trend Tailwind (35%)**: Tech area activity and growth
  - **Competitor Whitespace (25%)**: Market positioning and differentiators
  - **Prior Art Distance (40%)**: Separation from existing patents
- Visual score cards with detailed explanations
- One-click promotion to evaluation

### B. Evaluate Patentability
- Focused prior art search
- Novelty assessment (single reference anticipation check)
- Inventive step / non-obviousness analysis
- Combination risk assessment
- Technical effect and teaching away analysis
- Strengthening suggestions

### C. Prior Art Search
- Deep, exportable search functionality
- CPC code-based searching
- Contextualized synonym search
- Filter by jurisdiction, date range, assignee
- Export results to CSV
- Save to evidence set

### D. Draft Claims
- Suggest first independent claim
- Generate dependent claim ideas
- Support check linking to disclosure
- Definitions/glossary generation
- Multiple claim type support (system, method, device, composition)
- Scope targeting (broad, medium, narrow)

### E. Refine Claims
- Patent drafting hygiene checks:
  - Antecedent basis
  - Consistent terminology
  - Functional language warnings
  - Unclear relative terms detection
  - Patent eligible subject matter
- Alternative versions (broader, defensible, implementation-specific)

### F. Disclosure Export
- Generate formal invention disclosure document
- Includes: title, field, background, summary, detailed description, advantages, use cases, glossary, claim set, prior art appendix
- Export to DOCX format (ready for attorneys)
- Professional formatting

## Prerequisites

- Node.js 18+ and npm

## Installation

1. Navigate to the project directory
2. Install dependencies:
```bash
npm install
```

## Running the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Building for Production

```bash
npm run build
npm start
```

## Project Structure

```
├── app/
│   ├── api/
│   │   ├── brainstorm/          # Candidate generation & ranking
│   │   ├── evaluate/            # Patentability evaluation
│   │   ├── search/              # Prior art search
│   │   ├── claims/
│   │   │   ├── generate/        # Claim generation
│   │   │   └── refine/          # Claim refinement
│   │   └── disclosure/
│   │       ├── generate/        # Disclosure generation
│   │       └── export/          # DOCX export
│   ├── projects/
│   │   ├── new/                 # Project creation
│   │   ├── [id]/
│   │   │   ├── brainstorm/      # Ranked brainstorm board
│   │   │   ├── evaluate/        # Patentability evaluation
│   │   │   ├── search/          # Prior art search
│   │   │   ├── claims/          # Claim drafting
│   │   │   └── disclosure/      # Disclosure export
│   │   └── page.tsx             # Projects list
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                 # Home page
├── types/
│   └── index.ts                 # TypeScript type definitions
├── lib/
│   └── utils.ts                 # Utility functions
└── package.json
```

## How It Works

1. **Create Project**: Provide industry, problem statement, constraints, competitors, use cases
2. **Brainstorm**: System generates and ranks candidate inventions
3. **Evaluate**: Deep patentability assessment with prior art analysis
4. **Search**: Additional prior art search with filters
5. **Draft Claims**: Generate and refine patent claims
6. **Export**: Create formal disclosure document

## Data Storage

Currently uses browser localStorage for persistence. In production, integrate with a database (PostgreSQL, MongoDB, etc.).

## PatentsView API Integration

This application integrates with the PatentsView API for real prior art searches. See [PATENTSVIEW_SETUP.md](./PATENTSVIEW_SETUP.md) for setup instructions.

## LLM Integration (OpenAI)

This application integrates with OpenAI's API for generating structured invention analysis. See [README_LLM.md](./README_LLM.md) for setup instructions.

**Quick Setup:**
1. Get an API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. Add to `.env.local`: `OPENAI_API_KEY=your_key_here`
3. The application will automatically use OpenAI when the key is available

**Features:**
- Structured idea analysis (Novel Hook, Implementation Sketch, Claim Elements)
- JSON schema validation using Zod
- Automatic fallback to mock provider if API key is not set

**Quick Setup:**
1. Get an API key from [PatentsView Help Center](https://patentsview.org/apis/api-endpoint/patent#authentication)
2. Add to `.env.local`: `PATENTSVIEW_API_KEY=your_key_here`
3. The application will automatically use PatentsView when the key is available

**Features:**
- Real US patent and publication searches
- CPC code extraction and aggregation
- Rate limit handling (45 requests/minute)
- Automatic fallback to mock provider if API key is not set

## Technology Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Document Generation**: docx library
- **Deployment**: Ready for Vercel, Netlify, or any Node.js hosting

## Implementation Notes

### Mock Data
The current implementation uses mock data for:
- Trend analysis metrics
- Prior art search results
- Competitor analysis

For production, integrate with:
- Google Patents API for prior art search
- Patent databases (USPTO, EPO) APIs
- News/funding APIs for trend analysis
- Competitor product analysis APIs

### AI/ML Integration Points
The system is designed to integrate with:
- LLMs for candidate generation
- NLP models for claim analysis
- Vector embeddings for prior art similarity
- Classification models for CPC code prediction

## Notes

- This tool provides **preliminary assessment only** and does not constitute legal advice
- For actual patent filing, consult with a qualified patent attorney
- Prior art search is currently simulated - integrate with real patent databases for production use

## License

Private project - All rights reserved
