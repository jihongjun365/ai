-- Applied to the isolated wenlu-test Supabase project. Not wired into FastAPI.
-- The application must encrypt payloads before inserting them. Schema is not exposed to clients.
CREATE SCHEMA IF NOT EXISTS wenlu_internal;
REVOKE ALL ON SCHEMA wenlu_internal FROM PUBLIC, anon, authenticated;
CREATE TABLE wenlu_internal.message_jobs (
  id uuid PRIMARY KEY,
  dedupe_key text NOT NULL UNIQUE,
  payload_ciphertext text NOT NULL,
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','leased','done','dead')),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  available_at timestamptz NOT NULL DEFAULT now(),
  lease_token uuid,
  lease_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  CHECK ((state = 'leased') = (lease_token IS NOT NULL AND lease_until IS NOT NULL))
);
CREATE INDEX message_jobs_pending_idx ON wenlu_internal.message_jobs (available_at, created_at, id) WHERE state = 'pending';
CREATE INDEX message_jobs_lease_idx ON wenlu_internal.message_jobs (lease_until) WHERE state = 'leased';
REVOKE ALL ON TABLE wenlu_internal.message_jobs FROM PUBLIC, anon, authenticated;
