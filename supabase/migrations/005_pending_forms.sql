-- =====================================================================
-- Üçler Makina - 005: Yeni (incelenmemiş) form sayıları
-- Masaüstü Form Yönetimi rozeti ve anlık bildirim için hafif sorgu.
-- =====================================================================
create or replace function mgmt_pending_forms(p_token text)
returns jsonb language plpgsql security definer stable
set search_path = public, extensions as $$
declare
    v_o int; v_l int; v_s int; v_p int; v_latest timestamptz;
begin
    perform _require_mgmt(p_token, 50);
    select count(*) into v_o from overtime_forms where status = 'pending';
    select count(*) into v_l from leave_forms where status = 'pending';
    select count(*) into v_s from status_reports where status = 'open';
    select count(*) into v_p from purchase_forms where status = 'pending';
    select max(t) into v_latest from (
        select max(created_at) t from overtime_forms where status = 'pending'
        union all select max(created_at) from leave_forms where status = 'pending'
        union all select max(created_at) from status_reports where status = 'open'
        union all select max(created_at) from purchase_forms where status = 'pending') x;
    return jsonb_build_object('overtime', v_o, 'leave', v_l, 'status', v_s, 'purchase', v_p,
        'total', v_o + v_l + v_s + v_p, 'latest', v_latest);
end $$;
