-- Rollback for 01_create_vehicles.up.sql — full reversibility.

DROP POLICY IF EXISTS vehicles_delete_own ON public.vehicles;
DROP POLICY IF EXISTS vehicles_update_own ON public.vehicles;
DROP POLICY IF EXISTS vehicles_insert_own ON public.vehicles;
DROP POLICY IF EXISTS vehicles_select_own ON public.vehicles;

DROP INDEX IF EXISTS public.idx_vehicles_user_created;

DROP TABLE IF EXISTS public.vehicles;
