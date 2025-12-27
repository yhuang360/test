// Provider factory - switches between mock and real providers based on environment variables

import {
  PriorArtProvider,
  LLMProvider,
  TrendProvider,
  CPCProvider,
} from './interfaces'
import {
  MockPriorArtProvider,
  MockLLMProvider,
  MockTrendProvider,
  MockCPCProvider,
} from './mock'
import { PatentsViewProvider } from './patentsview'
import { OpenAIProvider } from './openai'

// Environment variable keys
// Note: Only use explicit env vars if set, otherwise auto-detect based on API keys
const PROVIDER_ENV = {
  PRIOR_ART: process.env.PRIOR_ART_PROVIDER,
  LLM: process.env.LLM_PROVIDER,
  TREND: process.env.TREND_PROVIDER,
  CPC: process.env.CPC_PROVIDER,
}

// Check for legacy/alternative env var names that might override
const USE_MOCK_LLM = process.env.USE_MOCK_LLM === 'true' || process.env.USE_MOCK_LLM === '1'

// Singleton instances
let priorArtProvider: PriorArtProvider | null = null
let llmProvider: LLMProvider | null = null
let trendProvider: TrendProvider | null = null
let cpcProvider: CPCProvider | null = null

// Track selection reasons (for debugging)
let llmProviderReason: string | null = null

/**
 * Get Prior Art Provider instance
 * Uses PatentsView if API key is available, otherwise falls back to mock
 */
export function getPriorArtProvider(): PriorArtProvider {
  if (!priorArtProvider) {
    const patentsViewKey = process.env.PATENTSVIEW_API_KEY
    const explicitProvider = PROVIDER_ENV.PRIOR_ART?.toLowerCase()
    
    if (explicitProvider === 'patentsview') {
      if (!patentsViewKey) {
        console.warn('[PriorArtFactory] PRIOR_ART_PROVIDER=patentsview but PATENTSVIEW_API_KEY not found, falling back to mock')
        priorArtProvider = new MockPriorArtProvider()
      } else {
        priorArtProvider = new PatentsViewProvider(patentsViewKey)
        console.log('[PriorArtFactory] Using provider: PatentsViewProvider (env override)')
      }
    } else if (explicitProvider === 'mock') {
      priorArtProvider = new MockPriorArtProvider()
      console.log('[PriorArtFactory] Using provider: MockPriorArtProvider (env override)')
    } else {
      // Auto-detect: use PatentsView if API key is available
      if (patentsViewKey) {
        priorArtProvider = new PatentsViewProvider(patentsViewKey)
        console.log('[PriorArtFactory] Using provider: PatentsViewProvider (auto-detect)')
      } else {
        priorArtProvider = new MockPriorArtProvider()
        console.log('[PriorArtFactory] Using provider: MockPriorArtProvider (no key)')
      }
    }
  }
  return priorArtProvider
}

/**
 * Get LLM Provider instance
 * Priority order:
 * 1. Explicit LLM_PROVIDER env var override (if set)
 * 2. USE_MOCK_LLM=true override (if set)
 * 3. Auto-detect based on OPENAI_API_KEY presence
 * 4. Fallback to mock
 */
export function getLLMProvider(): LLMProvider {
  if (!llmProvider) {
    const openAIKey = process.env.OPENAI_API_KEY
    const explicitProvider = PROVIDER_ENV.LLM?.toLowerCase()
    
    let providerName: string
    let reason: string

    // Priority 1: Explicit LLM_PROVIDER override
    if (explicitProvider === 'openai') {
      if (!openAIKey) {
        console.warn('[LLMFactory] LLM_PROVIDER=openai but OPENAI_API_KEY not found, falling back to mock')
        llmProvider = new MockLLMProvider()
        providerName = 'MockLLMProvider'
        reason = 'env override (openai) but no key'
      } else {
        llmProvider = new OpenAIProvider(openAIKey)
        providerName = 'OpenAIProvider'
        reason = 'env override (openai)'
      }
    }
    // Priority 2: Explicit mock override (either LLM_PROVIDER=mock or USE_MOCK_LLM=true)
    else if (explicitProvider === 'mock' || USE_MOCK_LLM) {
      llmProvider = new MockLLMProvider()
      providerName = 'MockLLMProvider'
      reason = explicitProvider === 'mock' 
        ? 'env override (mock)' 
        : 'USE_MOCK_LLM=true override'
    }
    // Priority 3: Auto-detect based on API key
    else if (openAIKey) {
      llmProvider = new OpenAIProvider(openAIKey)
      providerName = 'OpenAIProvider'
      reason = 'key present (auto-detect)'
    }
    // Priority 4: Fallback to mock
    else {
      llmProvider = new MockLLMProvider()
      providerName = 'MockLLMProvider'
      reason = 'no key (fallback)'
    }

    llmProviderReason = reason
    
    console.log('[LLMFactory] OPENAI_API_KEY present?', !!openAIKey)
    console.log('[LLMFactory] LLM_PROVIDER env:', explicitProvider || '(not set)')
    console.log('[LLMFactory] USE_MOCK_LLM env:', USE_MOCK_LLM || '(not set)')
    console.log('[LLMFactory] Using provider:', providerName)
    console.log('[LLMFactory] Reason:', reason)
  }
  return llmProvider
}

/**
 * Get the reason why the LLM provider was selected (for debugging)
 */
export function getLLMProviderReason(): string | null {
  return llmProviderReason
}

/**
 * Get Trend Provider instance
 * Uses mock by default, can be overridden with TREND_PROVIDER env var
 */
export function getTrendProvider(): TrendProvider {
  if (!trendProvider) {
    const explicitProvider = PROVIDER_ENV.TREND?.toLowerCase()
    
    if (explicitProvider === 'mock') {
      trendProvider = new MockTrendProvider()
    }
    // Add real providers here:
    // else if (explicitProvider === 'google_trends') {
    //   trendProvider = new GoogleTrendsProvider()
    // }
    else {
      trendProvider = new MockTrendProvider()
    }
  }
  return trendProvider
}

/**
 * Get CPC Provider instance
 * Uses mock by default, can be overridden with CPC_PROVIDER env var
 */
export function getCPCProvider(): CPCProvider {
  if (!cpcProvider) {
    const explicitProvider = PROVIDER_ENV.CPC?.toLowerCase()
    
    if (explicitProvider === 'mock') {
      cpcProvider = new MockCPCProvider()
    }
    // Add real providers here:
    // else if (explicitProvider === 'wipo') {
    //   cpcProvider = new WIPOCPCProvider()
    // }
    else {
      cpcProvider = new MockCPCProvider()
    }
  }
  return cpcProvider
}

// Reset providers (useful for testing)
export function resetProviders() {
  priorArtProvider = null
  llmProvider = null
  trendProvider = null
  cpcProvider = null
}



