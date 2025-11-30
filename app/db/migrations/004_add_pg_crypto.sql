-- Enable pgcrypto so gen_random_uuid() works
create extension if not exists pgcrypto;
