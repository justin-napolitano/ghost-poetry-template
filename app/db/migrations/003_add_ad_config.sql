-- Add ad_config JSONB column to magazines for per-magazine ad settings

alter table magazines
  add column if not exists ad_config jsonb not null default '{}'::jsonb;
