-- =====================================================================
-- Üçler Makina - 000: Eski kurulumdan yükseltme (güvenle tekrar çalıştırılabilir)
--
-- Daha önce "kullanıcı adı + şifre" sürümü kurulduysa:
--   * Eski RPC fonksiyonları (app_*, me_*, mgmt_*, device_*, desktop_*, _*) silinir;
--     001-004 bunları şifre-only sürümleriyle yeniden oluşturur.
--   * users.username sütunu kaldırılır.
-- TABLO VERİLERİ (kullanıcılar, makinalar, parçalar, formlar) SİLİNMEZ.
-- Temiz kurulumda hiçbir şey yapmaz.
-- =====================================================================
do $$
declare r record;
begin
    for r in
        select p.oid::regprocedure as sig
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.prokind = 'f'
          and p.proname ~ '^(app|me|mgmt|device|desktop)_|^_(delete_user|keep_one_admin|b64|can_manage|role_rank|is_desktop_role|d|hours|sha|pw_match|pw_taken|user_json|session_user|require_rank|require_mgmt|create_session)$'
    loop
        execute 'drop function if exists ' || r.sig || ' cascade';
    end loop;
end $$;

do $$ begin
    if exists (select 1 from information_schema.columns
               where table_schema = 'public' and table_name = 'users' and column_name = 'username') then
        alter table public.users drop column username cascade;
    end if;
end $$;
