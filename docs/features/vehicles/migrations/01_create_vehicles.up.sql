-- Feature: vehicles — create the vehicles table with Owner-scoped RLS.
-- STAGED migration (feature-local ordinal). `implement` promotes this into the live
-- migrations tree with the real sequence number/timestamp when the feature is built.
-- Convention source: CLAUDE.md data model + ADR-0002 (RLS + explicit filter).

CREATE TABLE IF NOT EXISTS public.vehicles (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid        NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    name        text        NOT NULL,
    type        text        NOT NULL,
    notes       text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- Serves AC-04: list the calling Owner's vehicles, most-recently-added first.
-- Leading user_id column also serves the FK filter and the RLS predicate.
CREATE INDEX IF NOT EXISTS idx_vehicles_user_created
    ON public.vehicles (user_id, created_at DESC);

-- Base table access for the API roles. RLS layers on top of these grants:
-- the grant permits reaching the table at all, the policies below decide which
-- rows. A hosted Supabase project wires these via default privileges; on a bare
-- Postgres (e.g. CI) they must be explicit, or every query is "permission denied".
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicles TO anon, authenticated;

-- ADR-0002: Row Level Security is the authoritative isolation guarantee.
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY vehicles_select_own ON public.vehicles
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY vehicles_insert_own ON public.vehicles
    FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY vehicles_update_own ON public.vehicles
    FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY vehicles_delete_own ON public.vehicles
    FOR DELETE USING (user_id = auth.uid());
