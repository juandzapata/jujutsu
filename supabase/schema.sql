-- Jujutsu: pegar en Supabase → SQL Editor → Run
create table if not exists movimientos (
  id          uuid primary key default gen_random_uuid(),
  tipo        text not null check (tipo in ('gasto','deuda','pago')),
  -- gasto: "de" pagó por los dos (se divide 50/50)
  -- deuda: "de" le debe a "para"
  -- pago:  "de" le pagó a "para"
  de          text not null check (de in ('juliana','juan')),
  para        text check (para in ('juliana','juan')),
  monto       integer not null check (monto > 0),   -- COP, sin decimales
  observacion text,
  fecha       date not null default current_date,
  creado_por  text not null check (creado_por in ('juliana','juan')),
  creado_en   timestamptz not null default now()
);

alter table movimientos enable row level security;
-- Acceso basado en confianza: la app usa la anon key y un PIN compartido en el cliente.
create policy "acceso_pareja" on movimientos for all using (true) with check (true);

alter publication supabase_realtime add table movimientos;
