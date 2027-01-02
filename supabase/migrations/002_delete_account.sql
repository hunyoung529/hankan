-- Self-service account deletion. Apply once, after 001_pantry.sql. Existing projects run only this file.
begin;
-- No arguments: the account always comes from the verified token, so nobody can name another user.
create function public.delete_my_account()
returns void language plpgsql security definer set search_path='' as $$
declare
 uid uuid := auth.uid(); signed_in_at numeric;
begin
 if uid is null then raise exception 'Authentication required'; end if;
 -- Deletion cannot be undone, so an old session left on a device is not enough.
 select max((entry->>'timestamp')::numeric) into signed_in_at
 from jsonb_array_elements(case when jsonb_typeof(auth.jwt()->'amr')='array' then auth.jwt()->'amr' else '[]'::jsonb end) entry
 where jsonb_typeof(entry)='object' and jsonb_typeof(entry->'timestamp')='number' and entry->>'method'<>'token_refresh';
 if signed_in_at is null or signed_in_at < extract(epoch from now())-600 then raise exception 'Recent sign-in required'; end if;
 -- Same lock as sync_pantry, so an upload in progress finishes before its rows are removed.
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 delete from public.pantry_items where user_id=uid;
 -- Cascades to the auth schema's identities, sessions and refresh tokens.
 delete from auth.users where id=uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
commit;
