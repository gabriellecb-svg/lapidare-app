-- LAPIDARE · MINHA SUPLEMENTAÇÃO
-- Só cria coisas novas: 3 tabelas, 4 funções, 3 gatilhos. Não altera nem apaga nada que já existe.
begin;

-- 1. Prescrição
create table public.suplementacao_prescricoes (
  id                  uuid primary key default gen_random_uuid(),
  nutri_id            uuid not null references public.nutris(id) on delete cascade,
  paciente_id         uuid not null references public.pacientes(id) on delete cascade,
  nutriente           text not null check (btrim(nutriente) <> ''),
  forma               text,
  dose                numeric check (dose > 0),
  unidade             text,
  horario             text,
  modo_uso            text,
  data_inicio         date,
  duracao             text,
  data_revisao        date,
  para_que_serve      text,
  observar_rotulo     text,
  quando_parar        text,
  justificativa_marca_unica text,
  status              text not null default 'rascunho' check (status in ('rascunho', 'ativa', 'pausada', 'encerrada')),
  liberada_em         timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index suplementacao_prescricoes_paciente_idx on public.suplementacao_prescricoes(paciente_id, status);
create index suplementacao_prescricoes_revisao_idx  on public.suplementacao_prescricoes(nutri_id, data_revisao);

-- 2. Opções de marca (sem link, cupom, preço ou comissão)
create table public.suplementacao_marcas (
  id             uuid primary key default gen_random_uuid(),
  prescricao_id  uuid not null references public.suplementacao_prescricoes(id) on delete cascade,
  marca          text not null check (btrim(marca) <> ''),
  produto        text,
  dose_porcao    text,
  equivalencia   text,
  created_at     timestamptz not null default now()
);
create index suplementacao_marcas_prescricao_idx on public.suplementacao_marcas(prescricao_id);

-- 3. Histórico de dose (só a nutri lê; ninguém edita, quem grava é o banco)
create table public.suplementacao_historico (
  id                uuid primary key default gen_random_uuid(),
  prescricao_id     uuid not null references public.suplementacao_prescricoes(id) on delete cascade,
  nutri_id          uuid not null references public.nutris(id) on delete cascade,
  dose_anterior     numeric,
  unidade_anterior  text,
  dose_nova         numeric,
  unidade_nova      text,
  alterado_em       timestamptz not null default now()
);
create index suplementacao_historico_prescricao_idx on public.suplementacao_historico(prescricao_id, alterado_em desc);

-- 4. Regras que valem mesmo fora da tela
create function public.suplementacao_validar() returns trigger
language plpgsql set search_path = '' as $$
declare n_marcas int;
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    if new.status <> 'rascunho' then raise exception 'Toda prescrição começa como rascunho.'; end if;
    new.liberada_em := null;
    return new;
  end if;
  if new.paciente_id <> old.paciente_id or new.nutri_id <> old.nutri_id then
    raise exception 'A prescrição não pode mudar de paciente.';
  end if;
  if old.status = 'encerrada' then raise exception 'Prescrição encerrada não pode ser alterada. Duplique para criar outra.'; end if;
  if new.status <> old.status and (old.status, new.status) not in
     (('rascunho','ativa'), ('ativa','pausada'), ('pausada','ativa'), ('ativa','encerrada'), ('pausada','encerrada')) then
    raise exception 'Mudança de status não permitida: % para %.', old.status, new.status;
  end if;
  if new.status in ('ativa', 'pausada') then
    if new.dose is null or btrim(coalesce(new.unidade, '')) = '' then raise exception 'Preencha dose e unidade antes de liberar.'; end if;
    select count(distinct lower(btrim(m.marca))) into n_marcas from public.suplementacao_marcas m where m.prescricao_id = new.id;
    if n_marcas = 1 and btrim(coalesce(new.justificativa_marca_unica, '')) = '' then
      raise exception 'Com uma só marca, preencha a justificativa para marca única.';
    end if;
  end if;
  if old.status = 'rascunho' and new.status = 'ativa' then new.liberada_em := now(); end if;
  return new;
end $$;
create trigger suplementacao_validar before insert or update on public.suplementacao_prescricoes
  for each row execute function public.suplementacao_validar();

create function public.suplementacao_guardar_dose() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.suplementacao_historico (prescricao_id, nutri_id, dose_anterior, unidade_anterior, dose_nova, unidade_nova)
  values (new.id, new.nutri_id, old.dose, old.unidade, new.dose, new.unidade);
  return null;
end $$;
create trigger suplementacao_guardar_dose after update on public.suplementacao_prescricoes
  for each row when (old.status <> 'rascunho' and (old.dose, old.unidade) is distinct from (new.dose, new.unidade))
  execute function public.suplementacao_guardar_dose();

-- Impede retirar marcas de uma prescrição liberada e deixar só uma sem justificativa
create function public.suplementacao_conferir_marcas() returns trigger
language plpgsql set search_path = '' as $$
declare pid uuid := case when tg_op = 'DELETE' then old.prescricao_id else new.prescricao_id end;
begin
  if exists (select 1 from public.suplementacao_prescricoes p
             where p.id = pid and p.status in ('ativa', 'pausada') and btrim(coalesce(p.justificativa_marca_unica, '')) = '')
     and (select count(distinct lower(btrim(m.marca))) from public.suplementacao_marcas m where m.prescricao_id = pid) = 1 then
    raise exception 'Com uma só marca, preencha a justificativa para marca única.';
  end if;
  return null;
end $$;
create constraint trigger suplementacao_conferir_marcas after insert or update or delete on public.suplementacao_marcas
  deferrable initially deferred for each row execute function public.suplementacao_conferir_marcas();

-- Salva prescrição e marcas juntas: ou grava tudo, ou não grava nada. Roda com as permissões de quem chama.
create function public.suplementacao_salvar(p_id uuid, p_paciente uuid, p_dados jsonb, p_marcas jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_id uuid := p_id; d public.suplementacao_prescricoes;
begin
  d := jsonb_populate_record(null::public.suplementacao_prescricoes, p_dados);
  if v_id is null then
    insert into public.suplementacao_prescricoes (nutri_id, paciente_id, nutriente)
    values (auth.uid(), p_paciente, d.nutriente) returning id into v_id;
  elsif not exists (select 1 from public.suplementacao_prescricoes p where p.id = v_id and p.nutri_id = auth.uid() and p.status <> 'encerrada') then
    raise exception 'Prescrição não encontrada ou encerrada.';
  end if;
  delete from public.suplementacao_marcas where prescricao_id = v_id;
  insert into public.suplementacao_marcas (prescricao_id, marca, produto, dose_porcao, equivalencia)
  select v_id, m.marca, m.produto, m.dose_porcao, m.equivalencia
  from jsonb_to_recordset(coalesce(p_marcas, '[]'::jsonb)) as m(marca text, produto text, dose_porcao text, equivalencia text);
  update public.suplementacao_prescricoes set
    nutriente = d.nutriente, forma = d.forma, dose = d.dose, unidade = d.unidade, horario = d.horario, modo_uso = d.modo_uso,
    data_inicio = d.data_inicio, duracao = d.duracao, data_revisao = d.data_revisao, para_que_serve = d.para_que_serve,
    observar_rotulo = d.observar_rotulo, quando_parar = d.quando_parar, justificativa_marca_unica = d.justificativa_marca_unica
  where id = v_id;
  return v_id;
end $$;

-- 5. Segurança (RLS)
alter table public.suplementacao_prescricoes enable row level security;
alter table public.suplementacao_marcas      enable row level security;
alter table public.suplementacao_historico   enable row level security;

create policy supl_presc_nutri_le on public.suplementacao_prescricoes for select to authenticated
  using (nutri_id = auth.uid());
create policy supl_presc_paciente_le on public.suplementacao_prescricoes for select to authenticated
  using (paciente_id = auth.uid() and status in ('ativa', 'pausada'));
create policy supl_presc_nutri_cria on public.suplementacao_prescricoes for insert to authenticated
  with check (nutri_id = auth.uid() and exists (select 1 from public.pacientes p where p.id = paciente_id and p.nutri_id = auth.uid()));
create policy supl_presc_nutri_edita on public.suplementacao_prescricoes for update to authenticated
  using (nutri_id = auth.uid()) with check (nutri_id = auth.uid());
create policy supl_presc_nutri_apaga_rascunho on public.suplementacao_prescricoes for delete to authenticated
  using (nutri_id = auth.uid() and status = 'rascunho');

create policy supl_marcas_nutri on public.suplementacao_marcas for all to authenticated
  using (exists (select 1 from public.suplementacao_prescricoes p where p.id = prescricao_id and p.nutri_id = auth.uid()))
  with check (exists (select 1 from public.suplementacao_prescricoes p where p.id = prescricao_id and p.nutri_id = auth.uid()));
create policy supl_marcas_paciente_le on public.suplementacao_marcas for select to authenticated
  using (exists (select 1 from public.suplementacao_prescricoes p
                 where p.id = prescricao_id and p.paciente_id = auth.uid() and p.status in ('ativa', 'pausada')));

create policy supl_hist_nutri_le on public.suplementacao_historico for select to authenticated
  using (nutri_id = auth.uid());

-- Visitante sem login não acessa nada; o histórico é só leitura
revoke all on public.suplementacao_prescricoes, public.suplementacao_marcas, public.suplementacao_historico from anon, authenticated;
grant select, insert, update, delete on public.suplementacao_prescricoes, public.suplementacao_marcas to authenticated;
grant select on public.suplementacao_historico to authenticated;
revoke all on function public.suplementacao_salvar(uuid, uuid, jsonb, jsonb), public.suplementacao_guardar_dose() from public, anon;
grant execute on function public.suplementacao_salvar(uuid, uuid, jsonb, jsonb) to authenticated;

commit;
