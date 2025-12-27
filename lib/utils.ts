// Utility functions

export function calculatePatentPotential(
  trend: number,
  competitor: number,
  priorArt: number
): number {
  // Formula: 0.35*T + 0.25*C + 0.40*P
  return Math.round((0.35 * trend + 0.25 * competitor + 0.4 * priorArt) * 100) / 100
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}





