-- =========================================
-- FOOTBALL TOURNAMENT - SUPABASE SCHEMA
-- Execute este SQL no Supabase SQL Editor
-- =========================================
-- ANTES DE EXECUTAR:
-- 1. Vá em Authentication > Users no Supabase
-- 2. Clique em "Add user" > "Create new user"
-- 3. Cadastre o e-mail e senha do administrador
-- 4. Use essas credenciais na tela /admin/login
-- =========================================

-- Tabela de torneios
CREATE TABLE IF NOT EXISTS tournaments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'setup' CHECK (status IN ('setup', 'ongoing', 'finished')),
  team_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de times
CREATE TABLE IF NOT EXISTS teams (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL DEFAULT '⚽',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de partidas
CREATE TABLE IF NOT EXISTS matches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tournament_id UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  round INTEGER NOT NULL,
  position INTEGER NOT NULL,
  team_a_id UUID REFERENCES teams(id),
  team_b_id UUID REFERENCES teams(id),
  score_a INTEGER,
  score_b INTEGER,
  penalties_a INTEGER,
  penalties_b INTEGER,
  winner_id UUID REFERENCES teams(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'played')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_teams_tournament ON teams(tournament_id);
CREATE INDEX IF NOT EXISTS idx_matches_tournament ON matches(tournament_id);
CREATE INDEX IF NOT EXISTS idx_matches_round ON matches(tournament_id, round);

-- Habilitar Row Level Security (RLS) - modo público para desenvolvimento
ALTER TABLE tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;

-- Políticas públicas (ajuste conforme necessidade de auth)
CREATE POLICY "public_tournaments" ON tournaments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_teams" ON teams FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "public_matches" ON matches FOR ALL USING (true) WITH CHECK (true);
