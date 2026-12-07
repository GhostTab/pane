begin;

create table public.pane_drafts (
  owner uuid primary key references auth.users(id) on delete cascade,
  slug text unique not null check (slug ~ '^[a-z0-9]([a-z0-9-]{0,30}[a-z0-9])?$' and slug not in ('mika', 'jules', 'dev')),
  draft jsonb not null check (jsonb_typeof(draft) = 'object' and draft->>'slug' = slug)
);

create table public.pane_public_pages (
  slug text primary key references public.pane_drafts(slug) on delete cascade,
  owner uuid not null references auth.users(id) on delete cascade,
  published jsonb not null check (jsonb_typeof(published) = 'object' and published->>'slug' = slug)
);

alter table public.pane_drafts enable row level security;
alter table public.pane_public_pages enable row level security;
revoke all on public.pane_drafts, public.pane_public_pages from public, anon, authenticated;
grant select, insert, update on public.pane_drafts to authenticated;
grant select (slug, published) on public.pane_public_pages to anon, authenticated;
grant insert, update (published) on public.pane_public_pages to authenticated;

create policy "Draft owners manage their pages"
  on public.pane_drafts for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()));

create policy "Anyone can view published pages"
  on public.pane_public_pages for select to anon, authenticated
  using (true);

create policy "Owners can publish their page"
  on public.pane_public_pages for insert to authenticated
  with check (
    owner = (select auth.uid())
    and exists (select 1 from public.pane_drafts where pane_drafts.slug = pane_public_pages.slug and pane_drafts.owner = (select auth.uid()))
  );

create policy "Owners can update their published page"
  on public.pane_public_pages for update to authenticated
  using (owner = (select auth.uid()))
  with check (
    owner = (select auth.uid())
    and exists (select 1 from public.pane_drafts where pane_drafts.slug = pane_public_pages.slug and pane_drafts.owner = (select auth.uid()))
  );

create function public.save_pane(page jsonb, make_public boolean)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved_owner uuid;
  page_slug text := page->>'slug';
begin
  insert into public.pane_drafts(owner, slug, draft)
  values ((select auth.uid()), page_slug, page)
  on conflict (owner) do update set draft = excluded.draft
    where public.pane_drafts.slug = excluded.slug
  returning owner into saved_owner;

  if saved_owner is null then return false; end if;

  if make_public then
    insert into public.pane_public_pages(slug, owner, published)
    values (page_slug, saved_owner, page)
    on conflict (slug) do update set published = excluded.published;
  end if;

  return true;
exception when unique_violation then return false;
end;
$$;

revoke all on function public.save_pane(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.save_pane(jsonb, boolean) to authenticated;

commit;
