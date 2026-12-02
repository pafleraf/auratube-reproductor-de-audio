export const STORAGE_KEYS = {
  QUEUE: 'auratube_queue_v2',
  CURRENT_INDEX: 'auratube_current_idx_v2',
  PLAYLISTS: 'auratube_playlists_v2',
  HISTORY: 'auratube_history_v2',
  DAILY_LISTENING: 'auratube_daily_listening_v1',
  SPEED: 'auratube_speed_v1',
  POSITIONS: 'auratube_positions_v1',
  SUBSCRIPTIONS: 'auratube_subscriptions_v2',
  SEEN_EPISODES: 'auratube_seen_episodes_v2',
  LAST_CONNECTION: 'auratube_last_connection_v1',
  SPLIT_PCT: 'auratube_split_pct_v1',
  BTN_SCALE: 'auratube_btn_scale_v1',
  NIGHT_DIM: 'auratube_night_dim_v1',
  THEME_MODE: 'auratube_theme_mode_v1',
  COMPRESSOR: 'auratube_compressor_v1',
} as const;

export type ButtonScale = 'sm' | 'md' | 'lg';
export type NightDimMode = 'auto' | 'forced' | 'off';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface NightDimSettings {
  mode: NightDimMode;
  startHour: number;
  endHour: number;
  dimLevelPct: number;
  pureOledBlack: boolean;
}

export const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

export const SLEEP_OPTIONS: ReadonlyArray<{ label: string; minutes: number | 'track' | 0 }> = [
  { label: 'Apagado', minutes: 0 },
  { label: '15 min', minutes: 15 },
  { label: '30 min', minutes: 30 },
  { label: '45 min', minutes: 45 },
  { label: '60 min', minutes: 60 },
  { label: 'Fin de pista', minutes: 'track' },
];
