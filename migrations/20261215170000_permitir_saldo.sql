-- permitir saldo
-- "Saldar" ya no es un pago: es una marca que deja las cuentas en cero desde ese momento.
-- Su monto es el balance que había al saldar (puede ser 0).
alter table public.movimientos drop constraint movimientos_tipo_check;
alter table public.movimientos add constraint movimientos_tipo_check
  check (tipo in ('gasto', 'deuda', 'pago', 'saldo'));

alter table public.movimientos drop constraint movimientos_monto_check;
alter table public.movimientos add constraint movimientos_monto_check
  check (monto > 0 or (tipo = 'saldo' and monto >= 0));
