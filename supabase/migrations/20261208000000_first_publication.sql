begin;
alter table public.pane_drafts add column first_published_at timestamptz;
alter table public.pane_public_pages add column first_published_at timestamptz;
grant select (first_published_at) on public.pane_public_pages to anon, authenticated;

create function public.stamp_first_pane_publication()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if exists (select 1 from public.pane_public_pages where slug = new.slug) then return new; end if;
  update public.pane_drafts set first_published_at = coalesce(first_published_at, now())
    where owner = new.owner and slug = new.slug
    returning first_published_at into new.first_published_at;
  return new;
end;
$$;

create trigger stamp_first_pane_publication
before insert on public.pane_public_pages
for each row execute function public.stamp_first_pane_publication();
commit;
