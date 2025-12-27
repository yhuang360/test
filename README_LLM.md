# LLM Integration Guide

This application integrates with OpenAI's API to generate structured analysis of invention ideas, including Novel Hooks, Implementation Sketches, and Potential Claim Elements.

## Setup

### 1. Get OpenAI API Key

1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create an account or sign in
3. Generate a new API key

### 2. Configure Environment Variable

Add your API key to `.env.local`:

```bash
OPENAI_API_KEY=sk-your-api-key-here
```

### 3. Provider Configuration

The application will automatically use OpenAI if:
- `OPENAI_API_KEY` is set in environment variables
- The provider factory will auto-detect and use OpenAI

To explicitly set the provider:

```bash
LLM_PROVIDER=openai
```

Or set to `mock` to use mock data:

```bash
LLM_PROVIDER=mock
```

## API Endpoint

### `/api/llm/analyze-idea`

Analyzes an invention idea and returns structured analysis including:

- **Title**: Concise title for the invention
- **Problem**: Clear problem statement
- **Solution Summary**: High-level solution description
- **Novel Hook**: What's different and why it matters
  - One-liner
  - Differentiators
  - Technical effect
  - Assumptions
  - Risks
- **Implementation Sketch**: How it could be built
  - System overview
  - Components (with inputs/outputs)
  - Steps
  - Alternative embodiments
- **Potential Claim Elements**: Patent claim structure
  - Claim type suggestion
  - Independent claim elements
  - Fallback limitations
  - Definitions

#### Request

```typescript
POST /api/llm/analyze-idea
{
  "industry": "AI",
  "ideaText": "A system that uses machine learning to optimize patent searches...",
  "constraints": ["Must process in real-time", "Cost-effective"],
  "targetUsers": ["Patent attorneys", "Inventors"],
  "useCases": ["Prior art search", "Patentability assessment"],
  "competitors": [
    {
      "name": "Competitor A",
      "product": "Product X",
      "url": "https://example.com",
      "notes": "Uses traditional keyword search"
    }
  ]
}
```

#### Response

```typescript
{
  "error": false,
  "analysis": {
    "title": "...",
    "problem": "...",
    "solutionSummary": "...",
    "novelHook": { ... },
    "implementationSketch": { ... },
    "potentialClaimElements": { ... }
  }
}
```

## Integration with Brainstorm

The brainstorm route can use LLM analysis to generate better candidates:

1. Call `/api/llm/analyze-idea` with the idea brief
2. Use the analysis to generate search queries for PatentsView
3. Create candidate concepts from the analysis
4. Score candidates using prior art distance

## Integration with PatentsView

After getting LLM analysis, build better search queries:

```typescript
const analysis = await analyzeIdea(brief)

// Build search query from LLM output
const searchQuery = [
  analysis.title,
  analysis.novelHook.oneLiner,
  ...analysis.novelHook.differentiators.slice(0, 3),
  ...analysis.implementationSketch.components.map(c => c.name)
].join(' ')

// Search PatentsView with improved query
const priorArt = await priorArtProvider.search(searchQuery, filters)
```

This significantly improves search relevance.

## Error Handling

The integration handles:

- **Missing API Key**: Falls back to mock provider with warning
- **Invalid Schema**: Returns validation errors
- **API Errors**: Returns appropriate error messages
- **JSON Parse Errors**: Returns clear error messages

## Cost Considerations

The implementation uses `gpt-4o-mini` which is cost-effective:
- ~$0.15 per 1M input tokens
- ~$0.60 per 1M output tokens

Typical request: ~2,000 input tokens, ~1,500 output tokens ≈ $0.001 per request

## Best Practices

1. **Cache Results**: Cache analysis results to reduce API calls
2. **Validate Input**: Ensure ideaText is at least 20 characters
3. **Handle Rate Limits**: Implement exponential backoff if needed
4. **Server-Side Only**: Never call OpenAI from the browser (API key protection)
5. **Structured Output**: Always use `response_format: { type: 'json_object' }`

## Schema Validation

All LLM responses are validated using Zod schemas defined in `lib/schemas.ts`. This ensures:
- Type safety
- Consistent structure
- Error detection for malformed responses

## Mock Provider

If `OPENAI_API_KEY` is not set, the application automatically falls back to the mock provider, which:
- Returns sample structured data
- Simulates API delays
- Allows development/testing without API access





