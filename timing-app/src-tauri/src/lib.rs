use serde::{Deserialize, Serialize};
use tauri::State;
use std::sync::Mutex;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Timer {
    pub id: i64,
    pub name: String,
    pub elapsed_ms: u64,
    pub is_running: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Lap {
    pub id: i64,
    pub timer_id: i64,
    pub lap_number: i32,
    pub elapsed_ms: u64,
    pub lap_time_ms: u64,
}

#[derive(Default)]
pub struct AppState {
    pub timers: Mutex<Vec<Timer>>,
    pub laps: Mutex<Vec<Lap>>,
}

#[tauri::command]
fn get_timers(state: State<AppState>) -> Vec<Timer> {
    let timers = state.timers.lock().unwrap();
    timers.clone()
}

#[tauri::command]
fn create_timer(name: String, state: State<AppState>) -> Timer {
    let mut timers = state.timers.lock().unwrap();
    let id = timers.iter().map(|t| t.id).max().unwrap_or(0) + 1;
    let timer = Timer {
        id,
        name,
        elapsed_ms: 0,
        is_running: false,
        created_at: chrono::Utc::now().to_rfc3339(),
    };
    timers.push(timer.clone());
    timer
}

#[tauri::command]
fn start_timer(id: i64, state: State<AppState>) -> Option<Timer> {
    let mut timers = state.timers.lock().unwrap();
    if let Some(timer) = timers.iter_mut().find(|t| t.id == id) {
        timer.is_running = true;
        return Some(timer.clone());
    }
    None
}

#[tauri::command]
fn stop_timer(id: i64, state: State<AppState>) -> Option<Timer> {
    let mut timers = state.timers.lock().unwrap();
    if let Some(timer) = timers.iter_mut().find(|t| t.id == id) {
        timer.is_running = false;
        return Some(timer.clone());
    }
    None
}

#[tauri::command]
fn reset_timer(id: i64, state: State<AppState>) -> Option<Timer> {
    let mut timers = state.timers.lock().unwrap();
    if let Some(timer) = timers.iter_mut().find(|t| t.id == id) {
        timer.elapsed_ms = 0;
        timer.is_running = false;
        // Clear laps for this timer
        let mut laps = state.laps.lock().unwrap();
        laps.retain(|l| l.timer_id != id);
        return Some(timer.clone());
    }
    None
}

#[tauri::command]
fn delete_timer(id: i64, state: State<AppState>) -> bool {
    let mut timers = state.timers.lock().unwrap();
    let initial_len = timers.len();
    timers.retain(|t| t.id != id);
    
    let mut laps = state.laps.lock().unwrap();
    laps.retain(|l| l.timer_id != id);
    
    timers.len() != initial_len
}

#[tauri::command]
fn add_lap(timer_id: i64, elapsed_ms: u64, state: State<AppState>) -> Option<Lap> {
    let mut laps = state.laps.lock().unwrap();
    let timer_laps: Vec<&Lap> = laps.iter().filter(|l| l.timer_id == timer_id).collect();
    let lap_number = (timer_laps.len() + 1) as i32;
    
    let last_lap_time = timer_laps.last().map(|l| l.elapsed_ms).unwrap_or(0);
    let lap_time_ms = elapsed_ms - last_lap_time;
    
    let id = laps.iter().map(|l| l.id).max().unwrap_or(0) + 1;
    let lap = Lap {
        id,
        timer_id,
        lap_number,
        elapsed_ms,
        lap_time_ms,
    };
    laps.push(lap.clone());
    Some(lap)
}

#[tauri::command]
fn get_laps(timer_id: i64, state: State<AppState>) -> Vec<Lap> {
    let laps = state.laps.lock().unwrap();
    laps.iter().filter(|l| l.timer_id == timer_id).cloned().collect()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            get_timers,
            create_timer,
            start_timer,
            stop_timer,
            reset_timer,
            delete_timer,
            add_lap,
            get_laps
        ])
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
