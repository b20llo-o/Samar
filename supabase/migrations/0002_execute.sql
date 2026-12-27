-- يمنح Supabase تنفيذ كل دالة جديدة لدوري anon وauthenticated مباشرة، فلا يكفي السحب من public كما في 0001.
revoke execute on function public.stamp_item(), public.after_item(), public.hide_reported(), public.stamp_message() from public, anon, authenticated;
revoke execute on function public.join_by_code(text), public.take_ai_credit(int), public.delete_account() from public, anon;
