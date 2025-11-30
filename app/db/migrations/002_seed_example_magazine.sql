-- Seed an example poetry magazine
insert into magazines (id, name, slug, ghost_url, ghost_admin_key, default_tags)
values (
  'poetry-journal',
  'Poetry Journal',
  'poetry-journal',
  coalesce(current_setting('app.example_ghost_url', true), 'http://ghost:2368'),
  coalesce(current_setting('app.example_ghost_admin_key', true), 'CHANGEME'),
  array['poetry']
)
on conflict (id) do nothing;
