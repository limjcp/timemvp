import { useState, useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'

interface Timer {
  id: number
  name: string
  elapsed_ms: number
  is_running: boolean
  created_at: string
}

interface Lap {
  id: number
  timer_id: number
  lap_number: number
  elapsed_ms: number
  lap_time_ms: number
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const milliseconds = Math.floor((ms % 1000) / 10)

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`
}

function App() {
  const [timers, setTimers] = useState<Timer[]>([])
  const [laps, setLaps] = useState<Record<number, Lap[]>>({})
  const [newTimerName, setNewTimerName] = useState('')
  const [runningIntervals, setRunningIntervals] = useState<Record<number, NodeJS.Timeout>>({})

  useEffect(() => {
    loadTimers()
  }, [])

  useEffect(() => {
    timers.forEach(timer => {
      if (timer.is_running && !runningIntervals[timer.id]) {
        const interval = setInterval(() => {
          updateTimerElapsed(timer.id)
        }, 10)
        setRunningIntervals(prev => ({ ...prev, [timer.id]: interval }))
      } else if (!timer.is_running && runningIntervals[timer.id]) {
        clearInterval(runningIntervals[timer.id])
        setRunningIntervals(prev => {
          const newIntervals = { ...prev }
          delete newIntervals[timer.id]
          return newIntervals
        })
      }
    })

    return () => {
      Object.values(runningIntervals).forEach(interval => clearInterval(interval))
    }
  }, [timers])

  async function loadTimers() {
    try {
      const loadedTimers = await invoke<Timer[]>('get_timers')
      setTimers(loadedTimers)
      loadedTimers.forEach(timer => {
        loadLaps(timer.id)
      })
    } catch (error) {
      console.error('Failed to load timers:', error)
    }
  }

  async function loadLaps(timerId: number) {
    try {
      const timerLaps = await invoke<Lap[]>('get_laps', { timerId })
      setLaps(prev => ({ ...prev, [timerId]: timerLaps }))
    } catch (error) {
      console.error('Failed to load laps:', error)
    }
  }

  async function createTimer() {
    if (!newTimerName.trim()) return
    try {
      const timer = await invoke<Timer>('create_timer', { name: newTimerName.trim() })
      setTimers(prev => [...prev, timer])
      setNewTimerName('')
    } catch (error) {
      console.error('Failed to create timer:', error)
    }
  }

  async function startTimer(id: number) {
    try {
      const updatedTimer = await invoke<Timer>('start_timer', { id })
      setTimers(prev => prev.map(t => t.id === id ? updatedTimer : t))
    } catch (error) {
      console.error('Failed to start timer:', error)
    }
  }

  async function stopTimer(id: number) {
    try {
      const updatedTimer = await invoke<Timer>('stop_timer', { id })
      setTimers(prev => prev.map(t => t.id === id ? updatedTimer : t))
    } catch (error) {
      console.error('Failed to stop timer:', error)
    }
  }

  async function resetTimer(id: number) {
    try {
      const updatedTimer = await invoke<Timer>('reset_timer', { id })
      setTimers(prev => prev.map(t => t.id === id ? updatedTimer : t))
      setLaps(prev => ({ ...prev, [id]: [] }))
    } catch (error) {
      console.error('Failed to reset timer:', error)
    }
  }

  async function deleteTimer(id: number) {
    try {
      await invoke<boolean>('delete_timer', { id })
      setTimers(prev => prev.filter(t => t.id !== id))
      setLaps(prev => {
        const newLaps = { ...prev }
        delete newLaps[id]
        return newLaps
      })
      if (runningIntervals[id]) {
        clearInterval(runningIntervals[id])
        setRunningIntervals(prev => {
          const newIntervals = { ...prev }
          delete newIntervals[id]
          return newIntervals
        })
      }
    } catch (error) {
      console.error('Failed to delete timer:', error)
    }
  }

  async function addLap(timerId: number, elapsedMs: number) {
    try {
      const lap = await invoke<Lap>('add_lap', { timerId, elapsedMs })
      if (lap) {
        setLaps(prev => ({
          ...prev,
          [timerId]: [...(prev[timerId] || []), lap]
        }))
      }
    } catch (error) {
      console.error('Failed to add lap:', error)
    }
  }

  async function updateTimerElapsed(id: number) {
    setTimers(prev => prev.map(timer => {
      if (timer.id === id && timer.is_running) {
        return { ...timer, elapsed_ms: timer.elapsed_ms + 10 }
      }
      return timer
    }))
  }

  return (
    <div className="app-container">
      <header className="header">
        <h1>⏱️ Timing App</h1>
        <p>Track your time with precision</p>
      </header>

      <div className="add-timer-form">
        <h2>Create New Timer</h2>
        <div className="form-row">
          <input
            type="text"
            className="form-input"
            placeholder="Enter timer name..."
            value={newTimerName}
            onChange={(e) => setNewTimerName(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && createTimer()}
          />
          <button className="btn btn-primary" onClick={createTimer}>
            Create Timer
          </button>
        </div>
      </div>

      {timers.length === 0 ? (
        <div className="empty-state">
          <p>No timers yet. Create your first timer above!</p>
        </div>
      ) : (
        <div className="timer-list">
          {timers.map(timer => (
            <div key={timer.id} className="timer-card">
              <div className="timer-header">
                <div className="timer-name">
                  {timer.is_running && <span className="running-indicator"></span>}
                  {timer.name}
                </div>
              </div>
              
              <div className="timer-display">
                {formatTime(timer.elapsed_ms)}
              </div>

              <div className="timer-controls">
                {!timer.is_running ? (
                  <button 
                    className="btn btn-primary" 
                    onClick={() => startTimer(timer.id)}
                  >
                    ▶ Start
                  </button>
                ) : (
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => stopTimer(timer.id)}
                  >
                    ⏸ Pause
                  </button>
                )}
                
                <button 
                  className="btn btn-lap" 
                  onClick={() => addLap(timer.id, timer.elapsed_ms)}
                  disabled={!timer.is_running}
                >
                  🏁 Lap
                </button>
                
                <button 
                  className="btn btn-secondary" 
                  onClick={() => resetTimer(timer.id)}
                >
                  🔄 Reset
                </button>
                
                <button 
                  className="btn btn-danger" 
                  onClick={() => deleteTimer(timer.id)}
                >
                  🗑 Delete
                </button>
              </div>

              {laps[timer.id] && laps[timer.id].length > 0 && (
                <div className="laps-section">
                  <div className="laps-title">Laps ({laps[timer.id].length})</div>
                  <div className="laps-list">
                    {laps[timer.id].slice().reverse().map(lap => (
                      <div key={lap.id} className="lap-item">
                        <span className="lap-number">Lap {lap.lap_number}</span>
                        <span className="lap-time">
                          {formatTime(lap.lap_time_ms)} ({formatTime(lap.elapsed_ms)})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default App
