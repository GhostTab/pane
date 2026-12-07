begin;

create policy "Owners can remove their published page"
  on public.pane_public_pages for delete to authenticated
  using (owner = (select auth.uid()));

grant delete on public.pane_public_pages to authenticated;

create function public.save_private_pane(page jsonb)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if page #>> '{settings,visibility}' is distinct from 'private' then return false; end if;
  if not public.save_pane(page, false) then return false; end if;
  delete from public.pane_public_pages where slug = page->>'slug';
  return true;
end;
$$;

revoke all on function public.save_private_pane(jsonb) from public, anon, authenticated;
grant execute on function public.save_private_pane(jsonb) to authenticated;

commit;
