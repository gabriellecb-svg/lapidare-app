-- LAPIDARE · RECEITAS E ALIMENTOS PRÓPRIOS DA NUTRI
-- Como rodar: Supabase → SQL Editor → New query → cola tudo → Run. Pode rodar de novo.
-- A paciente recebe a receita copiada dentro do plano dela, por isso estas tabelas são só da nutri.

create table if not exists public.receitas (
  id           uuid primary key default gen_random_uuid(),
  nutri_id     uuid not null references public.nutris(id) on delete cascade,
  nome         text not null,
  rendimento   numeric,
  porcao_g     numeric,
  por100       jsonb,
  ingredientes jsonb not null default '[]'::jsonb,
  preparo      text,
  revisar      text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists receitas_nutri_idx on public.receitas(nutri_id, nome);

create table if not exists public.alimentos_proprios (
  id          uuid primary key default gen_random_uuid(),
  nutri_id    uuid not null references public.nutris(id) on delete cascade,
  nome        text not null,
  por100      jsonb not null,
  medidas     jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists alimentos_proprios_nutri_idx on public.alimentos_proprios(nutri_id, nome);

alter table public.receitas           enable row level security;
alter table public.alimentos_proprios enable row level security;

drop policy if exists receitas_all_nutri on public.receitas;
create policy receitas_all_nutri on public.receitas for all
  using (nutri_id = auth.uid()) with check (nutri_id = auth.uid());

drop policy if exists alimentos_proprios_all_nutri on public.alimentos_proprios;
create policy alimentos_proprios_all_nutri on public.alimentos_proprios for all
  using (nutri_id = auth.uid()) with check (nutri_id = auth.uid());

grant select, insert, update, delete on public.receitas           to authenticated, service_role;
grant select, insert, update, delete on public.alimentos_proprios to authenticated, service_role;
