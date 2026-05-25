-- PAINEL ANDRÉ COM LOGIN, ANEXOS E ALERTAS

create table if not exists tarefas (
  id bigint generated always as identity primary key,
  titulo text not null,
  observacao text,
  data_tarefa date,
  hora_tarefa time,
  prioridade text default 'importante',
  status text default 'pendente',
  lembrete_ativo boolean default false,
  alerta_disparado boolean default false,
  criado_em timestamp with time zone default now()
);

create table if not exists anexos_tarefa (
  id bigint generated always as identity primary key,
  tarefa_id bigint references tarefas(id) on delete cascade,
  nome_arquivo text,
  caminho text,
  url_publica text,
  criado_em timestamp with time zone default now()
);

alter table tarefas enable row level security;
alter table anexos_tarefa enable row level security;

drop policy if exists "tarefas_select_auth" on tarefas;
drop policy if exists "tarefas_insert_auth" on tarefas;
drop policy if exists "tarefas_update_auth" on tarefas;
drop policy if exists "tarefas_delete_auth" on tarefas;

create policy "tarefas_select_auth" on tarefas for select to authenticated using (true);
create policy "tarefas_insert_auth" on tarefas for insert to authenticated with check (true);
create policy "tarefas_update_auth" on tarefas for update to authenticated using (true) with check (true);
create policy "tarefas_delete_auth" on tarefas for delete to authenticated using (true);

drop policy if exists "anexos_select_auth" on anexos_tarefa;
drop policy if exists "anexos_insert_auth" on anexos_tarefa;
drop policy if exists "anexos_delete_auth" on anexos_tarefa;

create policy "anexos_select_auth" on anexos_tarefa for select to authenticated using (true);
create policy "anexos_insert_auth" on anexos_tarefa for insert to authenticated with check (true);
create policy "anexos_delete_auth" on anexos_tarefa for delete to authenticated using (true);

insert into storage.buckets (id, name, public)
values ('anexos', 'anexos', true)
on conflict (id) do update set public = true;

drop policy if exists "storage_insert_auth" on storage.objects;
drop policy if exists "storage_select_public" on storage.objects;
drop policy if exists "storage_delete_auth" on storage.objects;

create policy "storage_insert_auth" on storage.objects for insert to authenticated with check (bucket_id = 'anexos');
create policy "storage_select_public" on storage.objects for select to public using (bucket_id = 'anexos');
create policy "storage_delete_auth" on storage.objects for delete to authenticated using (bucket_id = 'anexos');
