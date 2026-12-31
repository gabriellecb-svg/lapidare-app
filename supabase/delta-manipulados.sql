-- LAPIDARE · MANIPULADOS (fórmulas salvas + fórmulas de cada paciente)
-- Como rodar: Supabase → SQL Editor → New query → cola tudo → Run. Pode rodar de novo.

create table if not exists public.manipulados (
  id          uuid primary key default gen_random_uuid(),
  nutri_id    uuid not null references public.nutris(id) on delete cascade,
  nome        text not null,
  categoria   text,
  texto       text not null,
  revisar     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists manipulados_nutri_idx on public.manipulados(nutri_id, nome);

-- Cópia do texto no dia da prescrição: mudar a fórmula salva não muda o que já foi prescrito.
create table if not exists public.manipulados_pacientes (
  id          uuid primary key default gen_random_uuid(),
  nutri_id    uuid not null references public.nutris(id) on delete cascade,
  paciente_id uuid not null references public.pacientes(id) on delete cascade,
  nome        text not null,
  texto       text not null,
  created_at  timestamptz not null default now()
);
create index if not exists manipulados_pacientes_idx on public.manipulados_pacientes(paciente_id, created_at desc);

alter table public.manipulados           enable row level security;
alter table public.manipulados_pacientes enable row level security;

drop policy if exists manipulados_all_nutri on public.manipulados;
create policy manipulados_all_nutri on public.manipulados for all
  using (nutri_id = auth.uid()) with check (nutri_id = auth.uid());

drop policy if exists manipulados_pacientes_all_nutri on public.manipulados_pacientes;
create policy manipulados_pacientes_all_nutri on public.manipulados_pacientes for all
  using (nutri_id = auth.uid())
  with check (
    nutri_id = auth.uid()
    and exists (select 1 from public.pacientes p where p.id = paciente_id and p.nutri_id = auth.uid())
  );

grant select, insert, update, delete on public.manipulados           to authenticated, service_role;
grant select, insert, update, delete on public.manipulados_pacientes to authenticated, service_role;
