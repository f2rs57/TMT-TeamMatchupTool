begin;
create function public.t9a_admin_mfa_required()
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from t9a_private.admins a where a.user_id=auth.uid());
$$;
revoke all on function public.t9a_admin_mfa_required() from public, anon, authenticated;
grant execute on function public.t9a_admin_mfa_required() to authenticated;
create or replace function t9a_private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from t9a_private.admins a where a.user_id=auth.uid())
  and (coalesce(auth.jwt()->>'aal'='aal2',false)
   or not exists(select 1 from auth.mfa_factors f
     where f.user_id=auth.uid() and f.status='verified' and f.factor_type='totp'));
$$;
notify pgrst,'reload schema';
commit;
