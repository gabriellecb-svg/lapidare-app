-- LAPIDARE · ANTROPOMETRIA, CÁLCULO ENERGÉTICO E PEDIDOS DE EXAMES
-- Só cria uma tabela nova, que apenas a nutri lê e escreve. Não altera nada que já existe.
-- Para desfazer: drop table public.registros_clinicos;
begin;

create table public.registros_clinicos (
  id           uuid primary key default gen_random_uuid(),
  nutri_id     uuid not null references public.nutris(id) on delete cascade,
  paciente_id  uuid references public.pacientes(id) on delete cascade,
  tipo         text not null check (tipo in ('antropometria', 'energia', 'exames', 'modelo_exames')),
  titulo       text not null,
  data         date not null default current_date,
  dados        jsonb not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check ((tipo = 'modelo_exames') = (paciente_id is null))
);
create index registros_clinicos_paciente_idx on public.registros_clinicos(paciente_id, tipo, data desc);

alter table public.registros_clinicos enable row level security;
create policy registros_clinicos_nutri on public.registros_clinicos for all to authenticated
  using (nutri_id = auth.uid())
  with check (nutri_id = auth.uid() and (paciente_id is null or exists (
    select 1 from public.pacientes p where p.id = paciente_id and p.nutri_id = auth.uid())));

revoke all on public.registros_clinicos from anon, authenticated;
grant select, insert, update, delete on public.registros_clinicos to authenticated;

commit;
