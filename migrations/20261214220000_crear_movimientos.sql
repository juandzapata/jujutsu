-- crear movimientos
-- Jujutsu: cuentas de Juliana y Juan.
-- Acceso basado en confianza: la app usa la clave publicable (rol anon) y un PIN en el navegador.
-- Cualquiera con la URL del backend y su clave pública puede leer y escribir esta tabla.
create table public.movimientos (
  id          uuid primary key default gen_random_uuid(),
  tipo        text not null check (tipo in ('gasto', 'deuda', 'pago')),
  de          text not null check (de in ('juliana', 'juan')),
  para        text check (para in ('juliana', 'juan')),
  monto       integer not null check (monto > 0),
  observacion text,
  fecha       date not null default current_date,
  creado_por  text not null check (creado_por in ('juliana', 'juan')),
  creado_en   timestamptz not null default now()
);

alter table public.movimientos enable row level security;

create policy "pareja_select" on public.movimientos for select to anon using (true);
create policy "pareja_insert" on public.movimientos for insert to anon with check (true);
create policy "pareja_update" on public.movimientos for update to anon using (true) with check (true);
create policy "pareja_delete" on public.movimientos for delete to anon using (true);

grant select, insert, update, delete on public.movimientos to anon;
