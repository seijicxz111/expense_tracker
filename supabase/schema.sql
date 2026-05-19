create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_id text not null unique,
  merchant text not null,
  spent_at date not null,
  total numeric(12, 2) not null,
  category_id text not null,
  payment_method text not null default 'cash',
  notes text,
  items jsonb not null default '[]'::jsonb,
  split_count integer not null default 1,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.expenses enable row level security;

create policy "Users can read own expenses"
  on public.expenses for select
  using (auth.uid() = user_id);

create policy "Users can insert own expenses"
  on public.expenses for insert
  with check (auth.uid() = user_id);

create policy "Users can update own expenses"
  on public.expenses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own expenses"
  on public.expenses for delete
  using (auth.uid() = user_id);

create or replace function public.set_expense_user_id()
returns trigger
language plpgsql
security definer
as $$
begin
  if new.user_id is null then
    new.user_id := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists expenses_set_user_id on public.expenses;
create trigger expenses_set_user_id
before insert on public.expenses
for each row execute function public.set_expense_user_id();
