-- A member's own keys for AI providers (today Google AI Studio and WaveSpeed). Each key is stored
-- encrypted (AES-256-GCM, bound to the member id and the provider); `last4` is the only part that
-- is ever shown again.
CREATE TABLE member_provider_keys (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider   TEXT NOT NULL,
  secret     TEXT NOT NULL,
  last4      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, provider)
);
