CREATE TABLE users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  normalized_username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TEXT
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX sessions_user_id_idx ON sessions(user_id);
CREATE INDEX sessions_expires_at_idx ON sessions(expires_at);

CREATE TABLE collection_items (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  card_id TEXT NOT NULL,
  rarity TEXT NOT NULL CHECK (rarity IN ('common', 'rare', 'super-rare')),
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, card_id, rarity)
);

CREATE TABLE pack_states (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  unopened_packs INTEGER NOT NULL DEFAULT 0 CHECK (unopened_packs >= 0),
  next_pack_at TEXT,
  daily_win_date TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE tournaments (
  id TEXT PRIMARY KEY,
  number INTEGER NOT NULL UNIQUE CHECK (number > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT
);

CREATE TABLE matches (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('casual', 'official')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'planning', 'resolved', 'cancelled')
  ),
  created_by TEXT NOT NULL REFERENCES users(id),
  tournament_id TEXT REFERENCES tournaments(id),
  winner_user_id TEXT REFERENCES users(id),
  rules_version INTEGER NOT NULL DEFAULT 1 CHECK (rules_version > 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TEXT,
  CHECK (mode = 'official' OR tournament_id IS NULL)
);

CREATE INDEX matches_created_by_idx ON matches(created_by);
CREATE INDEX matches_tournament_id_idx ON matches(tournament_id);

CREATE TABLE match_players (
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  seat INTEGER NOT NULL CHECK (seat IN (1, 2)),
  lineup_json TEXT,
  spirit_card_id TEXT,
  spirit_stat TEXT CHECK (spirit_stat IN ('attack', 'defence')),
  spirit_roll INTEGER CHECK (spirit_roll BETWEEN 1 AND 3),
  bout_wins INTEGER NOT NULL DEFAULT 0 CHECK (bout_wins >= 0),
  submitted_at TEXT,
  PRIMARY KEY (match_id, user_id),
  UNIQUE (match_id, seat)
);

CREATE INDEX match_players_user_id_idx ON match_players(user_id);

CREATE TABLE match_bouts (
  match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 3),
  left_card_snapshot TEXT NOT NULL,
  right_card_snapshot TEXT NOT NULL,
  left_score INTEGER NOT NULL,
  right_score INTEGER NOT NULL,
  winner_user_id TEXT REFERENCES users(id),
  PRIMARY KEY (match_id, position)
);

CREATE TABLE score_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  category TEXT NOT NULL,
  amount INTEGER NOT NULL,
  rules_version INTEGER NOT NULL DEFAULT 1 CHECK (rules_version > 0),
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, source_type, source_id, category)
);

CREATE INDEX score_events_user_id_idx ON score_events(user_id);
