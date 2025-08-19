export const GAME_CONSTANTS = {
  WORLD_KILLER: '<WORLD>',
  SPEED_KILLER_REQUIRED_FRAGS: 5,
  SPEED_KILLER_TIME_WINDOW_MS: 60000,
  MAX_LOG_FILE_SIZE_BYTES: 10 * 1024 * 1024,
  ALLOWED_LOG_MIME_TYPES: ['text/plain', 'text/log', 'application/octet-stream'] as const,
  MIN_MATCH_EVENTS: 2,

  MAX_PLAYERS_PER_MATCH: 20,

  FRIENDLY_FIRE_PENALTY: 1,
  FRIENDLY_FIRE_RESET_STREAK: true,

  TEAM_COLORS: {
    RED: '#FF0000',
    BLUE: '#0000FF',
    GREEN: '#00FF00',
    YELLOW: '#FFFF00',
    MAGENTA: '#FF00FF',
    CYAN: '#00FFFF',
  } as const,
} as const;

export const LOG_PATTERNS = {
  TIMESTAMP: /^(\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}) - (.*)$/,
  MATCH_START: /New match (\d+) has started/,
  MATCH_END: /Match (\d+) has ended/,
  KILL: /(.+) killed (.+) using (.+)/,
  DEATH: /(.+) killed (.+) by (.+)/,
  TIMESTAMP_VALIDATION: /^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2}$/,
} as const;

export const TEAM_COLOR_VALUES = Object.values(GAME_CONSTANTS.TEAM_COLORS) as [string, ...string[]];
