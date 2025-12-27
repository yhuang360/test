import { NextRequest, NextResponse } from 'next/server'

interface AssessmentRequest {
  title: string
  description: string
  inventor: string
  category: string
  keywords: string
}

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

// Mock patent database for demonstration
const mockPriorArt = [
  { title: 'Automated Machine Learning System', year: 2020, relevance: 'Medium' },
  { title: 'AI-Powered Data Analysis Tool', year: 2021, relevance: 'Low' },
  { title: 'Intelligent Sensor Network', year: 2019, relevance: 'Medium' },
]

function assessNovelty(description: string, keywords: string): { score: number; reasoning: string; riskLevel: 'low' | 'medium' | 'high' } {
  const desc = description.toLowerCase()
  const keyw = keywords.toLowerCase()
  
  // Simple heuristic: longer, more detailed descriptions score better
  const wordCount = description.split(/\s+/).length
  let score = 50 // Base score
  
  // Check for common/generic terms that might indicate lack of novelty
  const genericTerms = ['standard', 'common', 'typical', 'usual', 'normal']
  const hasGenericTerms = genericTerms.some(term => desc.includes(term))
  
  if (hasGenericTerms) {
    score -= 15
  }
  
  // Reward detailed technical descriptions
  if (wordCount > 200) score += 15
  if (wordCount > 500) score += 10
  
  // Check for unique technical elements
  const technicalIndicators = ['novel', 'unique', 'improved', 'enhanced', 'new method', 'innovative']
  const hasTechnicalTerms = technicalIndicators.some(term => desc.includes(term))
  if (hasTechnicalTerms) {
    score += 10
  }
  
  score = Math.max(0, Math.min(100, score))
  
  let reasoning = ''
  let riskLevel: 'low' | 'medium' | 'high' = 'medium'
  
  if (score >= 70) {
    reasoning = 'The invention appears to have novel elements. Detailed description suggests unique features.'
    riskLevel = 'low'
  } else if (score >= 40) {
    reasoning = 'The invention may have some novel aspects, but further research into prior art is recommended.'
    riskLevel = 'medium'
  } else {
    reasoning = 'The invention description may lack sufficient novelty indicators. Comprehensive prior art search is strongly recommended.'
    riskLevel = 'high'
  }
  
  return { score, reasoning, riskLevel }
}

function assessNonObviousness(description: string, category: string): { score: number; reasoning: string; riskLevel: 'low' | 'medium' | 'high' } {
  const desc = description.toLowerCase()
  let score = 50 // Base score
  
  // Check for complex technical descriptions
  const complexityIndicators = ['algorithm', 'method', 'system', 'process', 'mechanism', 'apparatus']
  const complexityCount = complexityIndicators.filter(term => desc.includes(term)).length
  
  score += complexityCount * 5
  
  // Check for specific technical solutions to problems
  const problemSolvingIndicators = ['solves', 'addresses', 'overcomes', 'improves', 'reduces', 'increases']
  const hasProblemSolving = problemSolvingIndicators.some(term => desc.includes(term))
  if (hasProblemSolving) {
    score += 15
  }
  
  // Category-specific adjustments
  if (category === 'software' || category === 'biotech') {
    score += 5 // These fields often have higher non-obviousness thresholds
  }
  
  score = Math.max(0, Math.min(100, score))
  
  let reasoning = ''
  let riskLevel: 'low' | 'medium' | 'high' = 'medium'
  
  if (score >= 70) {
    reasoning = 'The invention demonstrates sufficient complexity and problem-solving approach that suggests non-obviousness.'
    riskLevel = 'low'
  } else if (score >= 40) {
    reasoning = 'The invention may meet non-obviousness requirements, but should be compared against similar solutions in the field.'
    riskLevel = 'medium'
  } else {
    reasoning = 'The invention may be considered obvious to a person skilled in the art. Strengthening the technical contribution is recommended.'
    riskLevel = 'high'
  }
  
  return { score, reasoning, riskLevel }
}

function assessUtility(description: string, category: string): { score: number; reasoning: string; riskLevel: 'low' | 'medium' | 'high' } {
  const desc = description.toLowerCase()
  let score = 70 // Utility is usually easier to establish
  
  // Check for practical applications
  const utilityIndicators = ['use', 'application', 'benefit', 'advantage', 'efficiency', 'performance']
  const utilityCount = utilityIndicators.filter(term => desc.includes(term)).length
  
  score += utilityCount * 3
  
  // Check if description mentions specific use cases
  if (desc.includes('used for') || desc.includes('applied to') || desc.includes('enables')) {
    score += 10
  }
  
  score = Math.max(0, Math.min(100, score))
  
  let reasoning = ''
  let riskLevel: 'low' | 'medium' | 'high' = 'low'
  
  if (score >= 70) {
    reasoning = 'The invention clearly demonstrates practical utility and useful applications.'
    riskLevel = 'low'
  } else {
    reasoning = 'The utility should be more clearly articulated. Consider adding specific use cases and benefits.'
    riskLevel = 'medium'
  }
  
  return { score, reasoning, riskLevel }
}

function generateRecommendations(
  novelty: { score: number; riskLevel: string },
  nonObviousness: { score: number; riskLevel: string },
  utility: { score: number; riskLevel: string }
): string[] {
  const recommendations: string[] = []
  
  if (novelty.riskLevel === 'high' || novelty.score < 50) {
    recommendations.push('Conduct a comprehensive prior art search to identify existing patents and publications')
    recommendations.push('Emphasize unique features and distinguish your invention from existing solutions')
  }
  
  if (nonObviousness.riskLevel === 'high' || nonObviousness.score < 50) {
    recommendations.push('Document the technical problem your invention solves and why current solutions are inadequate')
    recommendations.push('Highlight unexpected advantages or synergistic effects of your invention')
  }
  
  if (utility.riskLevel === 'medium' || utility.score < 70) {
    recommendations.push('Clearly articulate the practical applications and benefits of your invention')
    recommendations.push('Provide specific examples of how the invention can be used')
  }
  
  if (recommendations.length === 0) {
    recommendations.push('Consider filing a provisional patent application to establish priority')
    recommendations.push('Consult with a patent attorney for formal patentability opinion and filing strategy')
  } else {
    recommendations.push('Consult with a patent attorney before filing to address potential issues')
  }
  
  return recommendations
}

export async function POST(request: NextRequest) {
  try {
    const body: AssessmentRequest = await request.json()
    
    // Validate input
    if (!body.title || !body.description) {
      return NextResponse.json(
        { error: 'Title and description are required' },
        { status: 400 }
      )
    }
    
    // Perform assessments
    const novelty = assessNovelty(body.description, body.keywords)
    const nonObviousness = assessNonObviousness(body.description, body.category)
    const utility = assessUtility(body.description, body.category)
    
    // Calculate overall score (weighted average)
    const overallScore = Math.round(
      novelty.score * 0.4 + 
      nonObviousness.score * 0.4 + 
      utility.score * 0.2
    )
    
    // Generate prior art results (mock - in production, integrate with patent databases)
    const similarPatents = mockPriorArt.slice(0, Math.min(3, Math.floor(Math.random() * 3) + 1))
    
    // Generate recommendations
    const recommendations = generateRecommendations(novelty, nonObviousness, utility)
    
    // Overall assessment text
    let overallAssessment = ''
    if (overallScore >= 70) {
      overallAssessment = `Your invention shows strong patentability potential with a score of ${overallScore}/100. The invention demonstrates novelty, non-obviousness, and utility. However, a comprehensive prior art search and professional patent attorney consultation are still recommended before filing.`
    } else if (overallScore >= 50) {
      overallAssessment = `Your invention shows moderate patentability potential with a score of ${overallScore}/100. There are some areas that may need strengthening. Review the detailed assessments and recommendations below, and consider conducting additional research and refinement before filing.`
    } else {
      overallAssessment = `Your invention shows limited patentability potential with a score of ${overallScore}/100. Significant improvements may be needed in novelty, non-obviousness, or utility. Please review the detailed assessments and recommendations. Consider consulting with a patent attorney to explore ways to strengthen the patentability of your invention.`
    }
    
    const result: AssessmentResult = {
      score: overallScore,
      novelty,
      nonObviousness,
      utility,
      priorArt: {
        found: similarPatents.length,
        similar: similarPatents,
      },
      recommendations,
      overallAssessment,
    }
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Assessment error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}


