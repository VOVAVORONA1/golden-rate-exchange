CREATE TABLE public.currency_snapshots (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, bucket timestamptz NOT NULL UNIQUE, fetched_at timestamptz NOT NULL, payload jsonb NOT NULL);
GRANT SELECT ON public.currency_snapshots TO anon, authenticated;
GRANT ALL ON public.currency_snapshots TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.currency_snapshots_id_seq TO service_role;
ALTER TABLE public.currency_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public rate history" ON public.currency_snapshots FOR SELECT TO anon, authenticated USING (true);