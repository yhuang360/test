# PatentsView API Integration

This application integrates with the [PatentsView API](https://patentsview.org/apis/api-query-language) for real prior art searches using US patents and publications.

## Setup

### 1. Get API Key

1. Visit the [PatentsView Help Center](https://patentsview.org/apis/api-endpoint/patent#authentication)
2. Request an API key through their service desk
3. You will receive an API key via email

### 2. Configure Environment Variable

Add your API key to your `.env.local` file:

```bash
PATENTSVIEW_API_KEY=your_api_key_here
```

### 3. Provider Configuration

The application will automatically use PatentsView if:
- `PATENTSVIEW_API_KEY` is set in environment variables
- The provider factory will auto-detect and use PatentsView

To explicitly set the provider, use:

```bash
PRIOR_ART_PROVIDER=patentsview
```

Or set to `mock` to use mock data:

```bash
PRIOR_ART_PROVIDER=mock
```

## Usage Limits

- **Rate Limit**: 45 requests per minute per API key
- **Max Results**: 1,000 records per request
- The application handles 429 (rate limit) responses and includes retry information

## Integration Points

### 1. Brainstorm Ranking (Prior Art Distance)

The brainstorm route uses PatentsView to:
- Search for relevant patents based on problem statement
- Extract CPC codes from results
- Calculate prior art distance scores
- Aggregate CPC codes for subsequent searches

### 2. Evaluate Patentability

The evaluate route uses PatentsView to:
- Perform focused prior art searches
- Filter by CPC codes, date ranges, and assignees
- Return closest prior art references
- Support novelty and non-obviousness analysis

### 3. Deep Prior Art Search

The search route supports:
- Large result sets (up to 1,000 per request)
- Cursor-based pagination using `o.after`
- Multiple filter combinations
- CPC code extraction and aggregation

## CPC Code Extraction

The application includes utilities for:
- **Aggregating CPC codes** from search results
- **Extracting CPC codes** for use in subsequent searches
- **Identifying CPC sections** for filtering

Example:

```typescript
import { aggregateCPCCodes, extractCPCCodesForSearch } from '@/lib/cpc-aggregation'

const results = await priorArtProvider.search(query, filters)
const topCPCs = aggregateCPCCodes(results, 10) // Top 10 CPC codes
const cpcCodesForSearch = extractCPCCodesForSearch(results) // All unique CPCs
```

## API Routes

### `/api/prior-art/patentsview`

Direct PatentsView API wrapper (server-side only):

```typescript
POST /api/prior-art/patentsview
{
  "text": "search query",
  "size": 25,
  "fromDate": "2020-01-01",
  "toDate": "2024-12-31",
  "cpcSection": "H",
  "cpcSubclass": "H04L29"
}
```

### `/api/search`

Uses the provider abstraction (automatically uses PatentsView if configured):

```typescript
POST /api/search
{
  "candidate": { ... },
  "filters": {
    "dateRange": {
      "start": "2020-01-01",
      "end": "2024-12-31"
    },
    "jurisdictions": ["USPTO"]
  }
}
```

## Query Language

The PatentsView provider uses the official query language:

- `_text_all`: Full-text search (all words must match)
- `_text_any`: Full-text search (any word matches)
- `_text_phrase`: Exact phrase matching
- `_and`, `_or`, `_not`: Logical operators
- `_gte`, `_lte`: Date range filters

## Error Handling

The integration handles:

- **429 Rate Limit**: Returns retry-after information
- **API Key Missing**: Falls back to mock provider with warning
- **Network Errors**: Returns appropriate error messages
- **Invalid Queries**: Validates input and returns clear error messages

## Best Practices

1. **Cache Results**: Consider caching search results to reduce API calls
2. **Batch Searches**: Combine multiple searches when possible
3. **Use CPC Filters**: Narrow searches using CPC codes for better performance
4. **Respect Rate Limits**: Implement exponential backoff for 429 responses
5. **Server-Side Only**: Never call PatentsView from the browser (API key protection)

## Mock Provider Fallback

If `PATENTSVIEW_API_KEY` is not set, the application automatically falls back to the mock provider, which:
- Returns sample patent data
- Simulates API delays
- Allows development/testing without API access

