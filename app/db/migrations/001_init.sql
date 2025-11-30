-- Initial schema: magazines, articles, article_targets
-- Enable pgcrypto so gen_random_uuid() works
create extension if not exists pgcrypto;
create table if not exists magazines (
  id              text primary key,
  name            text not null,
  slug            text unique not null,
  ghost_url       text not null,
  ghost_admin_key text not null,
  ghost_content_key text,
  default_tags    text[] not null default '{}',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists articles (
  id                  uuid primary key default gen_random_uuid(),
  magazine_id         text not null references magazines(id),
  title               text not null,
  slug                text not null,
  status              text not null check (status in ('draft', 'ready', 'published', 'archived')),
  body_markdown       text not null,
  excerpt             text,
  meta                jsonb not null default '{}'::jsonb,
  notion_page_id      text,
  last_synced_from_notion_at timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (magazine_id, slug)
);

create table if not exists article_targets (
  id             uuid primary key default gen_random_uuid(),
  article_id     uuid not null references articles(id),
  target         text not null,
  external_id    text,
  url            text,
  status         text not null check (status in ('not_started', 'queued', 'published', 'failed')),
  last_attempt_at timestamptz,
  last_error     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (article_id, target)
);
