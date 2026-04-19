# Timing App - Cross-Platform Timer Application

A modern, fast, and lightweight timing application built with Tauri 2.0, Rust, React, and TypeScript. Works on Windows and macOS.

## Features

- ⏱️ **Multiple Timers**: Create and manage multiple timers simultaneously
- 🏁 **Lap Tracking**: Record laps for each running timer
- 💾 **Local Storage**: Data persists using SQLite database
- ☁️ **Cloud Sync**: Optional Supabase integration for cross-device sync
- 🤖 **AI Insights**: Get productivity insights using Google Gemini AI
- 🎨 **Beautiful UI**: Modern gradient design inspired by timingapp.com
- 🚀 **Fast & Light**: Built with Rust for optimal performance

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Rust with Tauri 2.0
- **Local Database**: SQLite (via tauri-plugin-sql)
- **Cloud Database**: Supabase (optional)
- **AI**: Google Gemini API (optional)

## Prerequisites

- Node.js 18+ 
- Rust 1.77.2+
- For Windows: Visual Studio C++ build tools
- For macOS: Xcode Command Line Tools

## Installation

1. Clone the repository:
```bash
cd timing-app
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables (optional):
```bash
cp .env.example .env
# Edit .env with your Supabase and Gemini API keys
```

## Development

Run the app in development mode:
```bash
npm run tauri dev
```

This will start both the Vite dev server and the Tauri application.

## Building for Production

### Build for current platform:
```bash
npm run tauri build
```

### Build for specific platforms:
```bash
# Windows
npm run tauri build -- --target x86_64-pc-windows-msvc

# macOS
npm run tauri build -- --target x86_64-apple-darwin
npm run tauri build -- --target aarch64-apple-darwin  # Apple Silicon
```

Built binaries will be in `src-tauri/target/release/bundle/`

## Project Structure

```
timing-app/
├── src/                    # Frontend React code
│   ├── App.tsx            # Main application component
│   ├── main.tsx           # Entry point
│   ├── index.css          # Global styles
│   └── lib/               # Utility libraries
│       ├── supabase.ts    # Supabase integration
│       └── gemini.ts      # Gemini AI integration
├── src-tauri/             # Backend Rust code
│   ├── src/
│   │   └── lib.rs         # Tauri commands and logic
│   ├── Cargo.toml         # Rust dependencies
│   └── tauri.conf.json    # Tauri configuration
├── package.json           # Node.js dependencies
├── tsconfig.json          # TypeScript configuration
├── vite.config.ts         # Vite configuration
└── .env.example           # Environment variables template
```

## API Commands

The app exposes these Tauri commands:

- `get_timers()` - Get all timers
- `create_timer(name)` - Create a new timer
- `start_timer(id)` - Start a timer
- `stop_timer(id)` - Stop a timer
- `reset_timer(id)` - Reset a timer to zero
- `delete_timer(id)` - Delete a timer
- `add_lap(timer_id, elapsed_ms)` - Add a lap record
- `get_laps(timer_id)` - Get all laps for a timer

## Supabase Setup (Optional)

To enable cloud sync:

1. Create a project at [supabase.com](https://supabase.com)
2. Create tables:

```sql
CREATE TABLE timers (
  id BIGINT PRIMARY KEY,
  user_id UUID REFERENCES auth.users,
  name TEXT NOT NULL,
  elapsed_ms BIGINT DEFAULT 0,
  is_running BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE laps (
  id BIGINT PRIMARY KEY,
  timer_id BIGINT REFERENCES timers(id),
  lap_number INTEGER NOT NULL,
  elapsed_ms BIGINT NOT NULL,
  lap_time_ms BIGINT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

3. Add your Supabase URL and anon key to `.env`

## Gemini AI Setup (Optional)

1. Get an API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Add it to your `.env` file:
```
VITE_GEMINI_API_KEY=your_api_key_here
```

## License

ISC

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
