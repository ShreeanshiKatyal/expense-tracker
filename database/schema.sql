-- =====================================================
-- Traccia Spese - Database Schema (PostgreSQL / Supabase)
-- Paste this whole file into Supabase > SQL Editor > New query > Run
-- =====================================================

-- ---------- USERS ----------
create table users (
    id            serial primary key,
    name          text not null,
    email         text not null unique,
    password_hash text not null,
    created_at    timestamptz not null default now()
);

-- ---------- CATEGORIES ----------
-- user_id NULL  = default category (visible to everyone)
-- user_id set   = custom category made by that user
create table categories (
    id           serial primary key,
    user_id      int references users(id) on delete cascade,
    name         text not null,
    icon         text not null default '📦',
    color        text not null default '#6B7280',
    is_essential boolean not null default false   -- used by the budget planner (needs vs wants)
);

-- no duplicate category names for the same user (case-insensitive)
create unique index categories_unique_name
    on categories (coalesce(user_id, 0), lower(name));

-- ---------- EXPENSES ----------
create table expenses (
    id                serial primary key,
    user_id           int not null references users(id) on delete cascade,
    category_id       int references categories(id) on delete set null,
    amount            numeric(12, 2) not null check (amount > 0),
    expense_date      date not null default current_date,
    description       text,
    merchant          text,
    receipt_image_url text,
    created_at        timestamptz not null default now(),

    -- Search engine: Postgres builds a searchable index of description + merchant automatically
    search_vector tsvector generated always as (
        to_tsvector('english', coalesce(description, '') || ' ' || coalesce(merchant, ''))
    ) stored
);

create index expenses_user_date_idx on expenses (user_id, expense_date desc);
create index expenses_search_idx    on expenses using gin (search_vector);

-- ---------- FIXED EXPENSES (budget planner inputs) ----------
-- rent, electricity, water, LPG, groceries, etc.
create table fixed_expenses (
    id          serial primary key,
    user_id     int not null references users(id) on delete cascade,
    category_id int references categories(id) on delete set null,
    name        text not null,
    amount      numeric(12, 2) not null check (amount >= 0),
    frequency   text not null default 'monthly' check (frequency in ('weekly', 'monthly'))
);

-- ---------- BUDGET PLANS (generated plans) ----------
create table budget_plans (
    id           serial primary key,
    user_id      int not null references users(id) on delete cascade,
    period       text not null check (period in ('weekly', 'monthly')),
    income       numeric(12, 2) not null check (income >= 0),
    savings_goal numeric(12, 2) not null default 0 check (savings_goal >= 0),
    start_date   date not null default current_date,
    plan         jsonb not null,            -- the generated plan (limits per category, tips, etc.)
    created_at   timestamptz not null default now()
);

-- ---------- SECURITY ----------
-- Our FastAPI backend connects as the database owner, so it is not affected.
-- This blocks Supabase's automatic public API from reading these tables.
alter table users          enable row level security;
alter table categories     enable row level security;
alter table expenses       enable row level security;
alter table fixed_expenses enable row level security;
alter table budget_plans   enable row level security;

-- ---------- DEFAULT CATEGORIES ----------
insert into categories (user_id, name, icon, color, is_essential) values
    (null, 'Food & Dining',  '🍔', '#F97316', true),
    (null, 'Groceries',      '🛒', '#22C55E', true),
    (null, 'Transport',      '🚌', '#3B82F6', true),
    (null, 'Rent',           '🏠', '#8B5CF6', true),
    (null, 'Bills & Utilities', '💡', '#EAB308', true),
    (null, 'Health',         '💊', '#EF4444', true),
    (null, 'Education',      '📚', '#06B6D4', true),
    (null, 'Shopping',       '🛍️', '#EC4899', false),
    (null, 'Entertainment',  '🎬', '#A855F7', false),
    (null, 'Other',          '📦', '#6B7280', false);
