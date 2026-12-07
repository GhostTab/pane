begin;

create function public.filter_pane_public_sections()
returns trigger language plpgsql set search_path = '' as $$
begin
  if jsonb_typeof(new.published->'sections') = 'array' then
    new.published := jsonb_set(new.published, '{sections}', (
      select coalesce(jsonb_agg(jsonb_set(section.value, '{items}', (
        select coalesce(jsonb_agg(item.value order by item.position), '[]'::jsonb)
        from jsonb_array_elements(section.value->'items') with ordinality as item(value, position)
        where item.value->>'hidden' is distinct from 'true'
      )) order by section.position), '[]'::jsonb)
      from jsonb_array_elements(new.published->'sections') with ordinality as section(value, position)
      where section.value->>'hidden' is distinct from 'true'
    ));
  end if;
  return new;
end;
$$;

create trigger filter_pane_public_sections
before insert or update of published on public.pane_public_pages
for each row execute function public.filter_pane_public_sections();

update public.pane_public_pages set published = published where published ? 'sections';

commit;
