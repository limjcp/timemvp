const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || ''
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent'

export interface GeminiRequest {
  contents: Array<{
    parts: Array<{ text: string }>
  }>
}

export interface GeminiResponse {
  candidates?: Array<{
    content: {
      parts: Array<{ text: string }>
    }
  }>
  error?: {
    message: string
  }
}

export async function askGemini(prompt: string): Promise<string | null> {
  if (!GEMINI_API_KEY) {
    console.warn('Gemini API key not configured')
    return null
  }

  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }]
      } as GeminiRequest)
    })

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`)
    }

    const data: GeminiResponse = await response.json()
    
    if (data.error) {
      throw new Error(data.error.message)
    }

    if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
      return data.candidates[0].content.parts[0].text
    }

    return null
  } catch (error) {
    console.error('Error calling Gemini API:', error)
    return null
  }
}

export async function analyzeTimerData(timers: any[], laps: Record<number, any[]>): Promise<string | null> {
  const summary = {
    totalTimers: timers.length,
    runningTimers: timers.filter(t => t.is_running).length,
    totalTime: timers.reduce((sum, t) => sum + t.elapsed_ms, 0),
    totalLaps: Object.values(laps).reduce((sum, l) => sum + l.length, 0)
  }

  const prompt = `Analyze this timing data and provide insights:
Total timers: ${summary.totalTimers}
Running timers: ${summary.runningTimers}
Total time tracked: ${Math.round(summary.totalTime / 1000)} seconds
Total laps recorded: ${summary.totalLaps}

Provide brief, actionable insights about productivity and time management.`

  return await askGemini(prompt)
}
