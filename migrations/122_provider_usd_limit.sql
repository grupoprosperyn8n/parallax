-- A daily spending cap per provider key, in US dollars over a rolling 24 hours. It is checked against the
-- estimated price of each job (see src/registry/wavespeed-prices.ts) before the job is queued. Enforced for
-- WaveSpeed, whose prices are published; the default is 3.
ALTER TABLE member_provider_keys ADD COLUMN daily_usd REAL NOT NULL DEFAULT 3;
