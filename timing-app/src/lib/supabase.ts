import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export interface DatabaseTimer {
  id: number
  user_id: string
  name: string
  elapsed_ms: number
  is_running: boolean
  created_at: string
  updated_at: string
}

export interface DatabaseLap {
  id: number
  timer_id: number
  lap_number: number
  elapsed_ms: number
  lap_time_ms: number
  created_at: string
}

export async function syncTimersToSupabase(timers: any[], laps: Record<number, any[]>): Promise<void> {
  if (!supabase) return
  
  // Sync timers
  for (const timer of timers) {
    const { error } = await supabase
      .from('timers')
      .upsert({
        id: timer.id,
        name: timer.name,
        elapsed_ms: timer.elapsed_ms,
        is_running: timer.is_running,
        updated_at: new Date().toISOString()
      })
    
    if (error) console.error('Error syncing timer:', error)
  }
  
  // Sync laps
  for (const [timerId, timerLaps] of Object.entries(laps)) {
    for (const lap of timerLaps) {
      const { error } = await supabase
        .from('laps')
        .upsert({
          id: lap.id,
          timer_id: parseInt(timerId),
          lap_number: lap.lap_number,
          elapsed_ms: lap.elapsed_ms,
          lap_time_ms: lap.lap_time_ms
        })
      
      if (error) console.error('Error syncing lap:', error)
    }
  }
}

export async function loadTimersFromSupabase(): Promise<{ timers: any[], laps: Record<number, any[]> } | null> {
  if (!supabase) return null
  
  const { data: timers, error: timersError } = await supabase
    .from('timers')
    .select('*')
  
  if (timersError) {
    console.error('Error loading timers:', timersError)
    return null
  }
  
  const { data: laps, error: lapsError } = await supabase
    .from('laps')
    .select('*')
  
  if (lapsError) {
    console.error('Error loading laps:', lapsError)
    return null
  }
  
  const lapsByTimer: Record<number, any[]> = {}
  laps?.forEach(lap => {
    if (!lapsByTimer[lap.timer_id]) {
      lapsByTimer[lap.timer_id] = []
    }
    lapsByTimer[lap.timer_id].push(lap)
  })
  
  return { timers: timers || [], laps: lapsByTimer }
}
