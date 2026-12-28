-- =====================================================================
-- Üçler Makina - 004: Parça resimleri
-- Masaüstü, ortak alandaki resim/PDF'leri sayfa sayfa JPEG'e çevirip yükler;
-- mobil ve masaüstü yalnızca oturumla okur (teknik resimler herkese açık değildir).
-- =====================================================================
create or replace function _b64(b bytea) returns text
language sql immutable as $$ select translate(encode(b, 'base64'), E'\n\r', ''); $$;

create or replace function me_list_part_files(p_token text, p_part_id uuid) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare u users; v_staff boolean;
begin
    u := _session_user(p_token);
    v_staff := _role_rank(u.role) >= 50;
    return coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', f.id, 'name', f.name, 'page', f.page, 'width', f.width, 'height', f.height,
            'thumb', _b64(f.thumb),
            'source_path', case when v_staff then f.source_path end)
            order by f.first_at, f.source_path, f.page)
        from (select x.*, min(x.created_at) over (partition by x.source_path) as first_at
              from part_files x where x.part_id = p_part_id) f), '[]'::jsonb);
end $$;

create or replace function me_get_part_file(p_token text, p_file_id uuid) returns jsonb
language plpgsql security definer
set search_path = public, extensions as $$
declare f part_files;
begin
    perform _session_user(p_token);
    select * into f from part_files where id = p_file_id;
    if not found then raise exception 'UCLER:Resim bulunamadı.'; end if;
    return jsonb_build_object('id', f.id, 'data', _b64(f.data));
end $$;

create or replace function mgmt_add_part_file(
    p_token text, p_part_id uuid, p_name text, p_source_path text, p_page int,
    p_width int, p_height int, p_data text, p_thumb text)
returns uuid language plpgsql security definer
set search_path = public, extensions as $$
declare v_data bytea; v_id uuid;
begin
    perform _require_mgmt(p_token, 50);
    if not exists (select 1 from parts where id = p_part_id and deleted_at is null) then raise exception 'UCLER:Parça bulunamadı.'; end if;
    v_data := decode(p_data, 'base64');
    if length(v_data) > 4 * 1024 * 1024 then raise exception 'UCLER:Resim çok büyük.'; end if;
    delete from part_files where part_id = p_part_id and source_path = coalesce(p_source_path, '') and page = p_page;
    insert into part_files (part_id, name, source_path, page, width, height, data, thumb)
    values (p_part_id, btrim(coalesce(p_name, 'resim')), coalesce(p_source_path, ''), p_page,
            coalesce(p_width, 0), coalesce(p_height, 0), v_data, decode(coalesce(p_thumb, ''), 'base64'))
    returning id into v_id;
    return v_id;
end $$;

create or replace function mgmt_remove_part_file(p_token text, p_file_id uuid)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
    perform _require_mgmt(p_token, 50);
    delete from part_files where id = p_file_id;
end $$;
