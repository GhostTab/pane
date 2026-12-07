begin;
alter table public.pane_metrics drop constraint pane_metrics_slug_fkey;
alter table public.pane_metrics add constraint pane_metrics_slug_fkey
  foreign key (slug) references public.pane_drafts(slug) on update cascade on delete cascade;

create function public.rename_pane(page jsonb, previous_slug text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  next_slug text := page->>'slug';
  page_owner uuid := (select auth.uid());
begin
  if not exists (select 1 from public.pane_drafts where owner = page_owner and slug = previous_slug for update)
    then return false;
  end if;
  delete from public.pane_public_pages where slug = previous_slug;
  update public.pane_drafts set slug = next_slug, draft = page where owner = page_owner and slug = previous_slug;
  if page #>> '{settings,visibility}' is distinct from 'private' then
    insert into public.pane_public_pages(slug, owner, published) values (next_slug, page_owner, page);
  end if;
  return true;
exception when unique_violation then return false;
end;
$$;
revoke all on function public.rename_pane(jsonb, text) from public, anon, authenticated;
grant execute on function public.rename_pane(jsonb, text) to authenticated;
commit;
