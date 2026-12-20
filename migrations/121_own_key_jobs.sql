-- Jobs run on a member's own provider key are paid by that key: they do not count toward the shared
-- daily spending cap, and each member gets a daily limit of their own per provider.
ALTER TABLE jobs ADD COLUMN own_key INTEGER NOT NULL DEFAULT 0;
