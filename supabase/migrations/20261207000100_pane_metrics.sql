begin;

create table public.pane_metrics (
  slug text not null references public.pane_drafts(slug) on delete cascade,
  day date not null,
  views bigint not null default 0,
  clicks bigint not null default 0,
  sessions bigint not null default 0,
  primary key (slug, day)
);
alter table public.pane_metrics enable row level security;
revoke all on public.pane_metrics from public, anon, authenticated;

create function public.record_pane_metric(page_slug text, event_kind text)
returns void language sql security definer set search_path = '' as $$
  insert into public.pane_metrics as metrics (slug, day, views, clicks, sessions)
  select slug, timezone('UTC', now())::date, (event_kind <> 'click')::int, (event_kind = 'click')::int, (event_kind = 'session')::int
  from public.pane_public_pages where slug = page_slug and event_kind in ('view', 'session', 'click')
  on conflict (slug, day) do update set views = metrics.views + excluded.views,
    clicks = metrics.clicks + excluded.clicks, sessions = metrics.sessions + excluded.sessions;
$$;

create function public.read_pane_metrics()
returns table (views bigint, clicks bigint, sessions bigint)
language sql security definer set search_path = '' as $$
  select coalesce(sum(metrics.views), 0)::bigint, coalesce(sum(metrics.clicks), 0)::bigint, coalesce(sum(metrics.sessions), 0)::bigint
  from public.pane_metrics as metrics join public.pane_drafts as draft using (slug)
  where draft.owner = (select auth.uid()) and metrics.day >= timezone('UTC', now())::date - 29;
$$;

revoke all on function public.record_pane_metric(text, text), public.read_pane_metrics() from public, anon, authenticated;
grant execute on function public.record_pane_metric(text, text) to anon, authenticated;
grant execute on function public.read_pane_metrics() to authenticated;

commit;
