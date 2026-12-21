-- =====================================================================
-- Üçler Makina - 006: Yetkiler
-- İstemciler (anon) yalnızca app_*, me_*, mgmt_*, device_*, desktop_* RPC'lerini
-- çağırabilir. "_" ile başlayan iç yardımcılar ve tablolar kapalıdır.
-- =====================================================================
do $$
declare r record;
begin
    if exists (select 1 from pg_roles where rolname = 'anon') then
        revoke all on all tables in schema public from anon, authenticated;
        revoke all on all sequences in schema public from anon, authenticated;
        revoke execute on all functions in schema public from public, anon, authenticated;

        for r in
            select p.oid::regprocedure as sig
            from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public'
              and p.proname ~ '^(app|me|mgmt|device|desktop)_'
        loop
            execute format('grant execute on function %s to anon, authenticated', r.sig);
        end loop;

        alter default privileges in schema public revoke all on tables from anon, authenticated;
        alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
    end if;
end $$;
