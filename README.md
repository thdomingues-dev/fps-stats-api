# FPS Stats API

A NestJS-based service to process FPS match logs, persist match data, and expose APIs for detailed rankings and statistics.

## Essential Requirements

1. **Per-Match Ranking**
   - Generates a detailed ranking for each match, listing frags (kills) and deaths per player.
   - Frags by `<WORLD>` are ignored.
   - Supports up to 20 players per match.

2. **Multi-Log Processing**
   - Accepts a single upload containing logs from multiple matches.

3. **Data Persistence**
   - Built with Node.js and NestJS.
   - Persists match, player, and event data in a relational database via TypeORM.
   - Provides REST APIs to upload log files and retrieve rankings and statistics.

## Bonus Features

- **Winner's Favorite Weapon**
  - Identifies the most used weapon by the match winner (player with highest frags).

- **Frag Streak**
  - Calculates the longest sequence of frags without dying for each player in a match.

- **Awards**
  - `NoDeathAward`: awarded to match winners who never died.
  - `SpeedKillerAward`: awarded to players with 5 frags within one minute.

- **Global Player Ranking**
  - Consolidates statistics across all processed matches, providing an overall leaderboard.

- **Friendly Fire Penalty**
  - Detects kills between teammates and subtracts 1 frag from the shooter's score.

## Getting Started

### Prerequisites

- Node.js >= 16
- npm or yarn
- Docker & Docker Compose (optional for local DB)

### Installation

1. Clone the repo:
   ```bash
   git clone https://github.com/thdomingues-dev/fps-stats-api.git
   cd fps-stats-api
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment example and configure:
   ```bash
   cp env.example .env
   ```
4. (Optional) Start local Postgres and Server via Docker:
   ```bash
   docker-compose up -d
   ```
5. Run database migrations & seeds:
   ```bash
   npm run build
   npm run migration:run
   npm run seed:run
   ```
6. Start the application in development mode:
   ```bash
   npm run start:dev
   ```

## API Endpoints

- `POST /logs/upload` : Upload a .txt log file (multiple matches supported).
- `GET /matches/:id/ranking` : Retrieve per-match ranking with frags and deaths.
- `GET /players/global-ranking` : Retrieve global player leaderboard.
- `GET /matches/:id/stats` : Retrieve detailed match statistics, including streaks and awards.
- `GET /api` : Check all endpoints documentaion.

## Testing

- Unit tests: `npm run test`
- E2E tests: `npm run test:e2e`

## License

MIT

---
