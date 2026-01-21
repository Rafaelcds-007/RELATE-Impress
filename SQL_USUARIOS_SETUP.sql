-- ============================================
-- CONFIGURAR TABELA DE USUÁRIOS - Execute este SQL no Supabase
-- ============================================

-- 1. Criar tabela para usuários
CREATE TABLE IF NOT EXISTS usuarios (
  id BIGSERIAL PRIMARY KEY,
  nome_completo TEXT NOT NULL,
  apelido TEXT NOT NULL UNIQUE,
  senha TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_usuarios_apelido ON usuarios(apelido);
CREATE INDEX IF NOT EXISTS idx_usuarios_created_at ON usuarios(created_at);

-- 2. Configurar Row Level Security (RLS)
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

-- Remover políticas antigas se existirem
DROP POLICY IF EXISTS "Permitir leitura de usuários" ON usuarios;
DROP POLICY IF EXISTS "Permitir inserção de usuários" ON usuarios;
DROP POLICY IF EXISTS "Permitir atualização de usuários" ON usuarios;

-- Política SELECT (Ler usuários) - permitir leitura autenticada
CREATE POLICY "Permitir leitura de usuários"
ON usuarios FOR SELECT
TO authenticated
USING (true);

-- Política INSERT (Criar usuários) - permitir inserção pública para cadastro
CREATE POLICY "Permitir inserção de usuários"
ON usuarios FOR INSERT
TO public
WITH CHECK (true);

-- Política UPDATE (Atualizar usuários) - permitir atualização autenticada
CREATE POLICY "Permitir atualização de usuários"
ON usuarios FOR UPDATE
TO authenticated
USING (true);

-- 3. Criar função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Criar trigger para atualizar updated_at
DROP TRIGGER IF EXISTS update_usuarios_updated_at ON usuarios;
CREATE TRIGGER update_usuarios_updated_at
    BEFORE UPDATE ON usuarios
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- NOTAS IMPORTANTES
-- ============================================
-- 
-- ⚠️ SEGURANÇA: A senha está sendo armazenada em texto plano.
-- Para produção, considere usar hash (bcrypt, argon2, etc) antes de salvar.
-- 
-- Exemplo de como implementar hash no código JavaScript:
-- import bcrypt from 'bcryptjs';
-- const hashedPassword = await bcrypt.hash(senha, 10);
-- 
-- E na verificação:
-- const isValid = await bcrypt.compare(senhaDigitada, usuario.senha);
-- 
-- ============================================
