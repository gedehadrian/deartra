-- Perketat fungsi sesuai Supabase security advisor.
alter function public.prevent_role_change() set search_path = public;
alter function public.touch_updated_at() set search_path = public;

-- Trigger function tidak perlu bisa dipanggil lewat API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;

-- is_admin() tetap bisa dipanggil (dipakai di kebijakan RLS, termasuk untuk pengunjung anonim);
-- fungsi ini hanya mengembalikan true/false untuk user yang sedang login.
