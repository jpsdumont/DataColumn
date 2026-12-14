-- Campos extras do perfil. Rodar no SQL Editor do Supabase antes de usar a tela nova.
-- As políticas de RLS da migração 0000 já restringem cada usuário à própria linha.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS cpf TEXT,
  ADD COLUMN IF NOT EXISTS sex TEXT,
  ADD COLUMN IF NOT EXISTS street TEXT,
  ADD COLUMN IF NOT EXISTS street_number TEXT,
  ADD COLUMN IF NOT EXISTS neighborhood TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_cpf_format CHECK (cpf IS NULL OR cpf ~ '^[0-9]{11}$'),
  ADD CONSTRAINT profiles_sex_values CHECK (sex IS NULL OR sex IN ('feminino', 'masculino', 'outro', 'nao_informar')),
  ADD CONSTRAINT profiles_state_format CHECK (state IS NULL OR state ~ '^[A-Z]{2}$');
