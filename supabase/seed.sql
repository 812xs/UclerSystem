-- İlk Kurucu hesabı (giriş yalnızca şifre ile olur). Çalıştırmadan önce şifreyi DEĞİŞTİRİN;
-- ilk girişten sonra uygulamadan şifrenizi yenileyin. (Supabase > SQL Editor)
insert into users (full_name, password_hash, role)
select 'Kurucu', extensions.crypt('DEGISTIR-BENI-123', extensions.gen_salt('bf', 8)), 'founder'
where not exists (select 1 from users where role = 'founder');
