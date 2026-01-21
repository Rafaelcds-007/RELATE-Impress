-- ============================================
-- CONFIGURAR SISTEMA DE AUTENTICAÇÃO ANÔNIMA + PERFIS
-- Execute este SQL no Supabase após habilitar Auth Anônimo
-- ============================================

-- 1. Criar tabela profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_completo TEXT NOT NULL,
  apelido TEXT NOT NULL UNIQUE,
  pin_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('operador', 'moderador', 'admin')),
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_profiles_apelido ON public.profiles(apelido);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_ativo ON public.profiles(ativo);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at);

-- 2. Criar tabela de consentimentos
CREATE TABLE IF NOT EXISTS public.consentimentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  versao TEXT NOT NULL,
  aceitou BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_consentimentos_user_id ON public.consentimentos(user_id);
CREATE INDEX IF NOT EXISTS idx_consentimentos_created_at ON public.consentimentos(created_at);

-- 3. Configurar Row Level Security (RLS) - Profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Remover políticas antigas se existirem
DROP POLICY IF EXISTS "select_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "insert_own_profile" ON public.profiles;
DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;

-- Política SELECT: Usuário pode ver seu próprio perfil
CREATE POLICY "select_own_profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- Política INSERT: Usuário pode criar seu próprio perfil
CREATE POLICY "insert_own_profile"
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

-- Política UPDATE: Usuário pode atualizar seu próprio perfil
CREATE POLICY "update_own_profile"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 4. Configurar Row Level Security (RLS) - Consentimentos
ALTER TABLE public.consentimentos ENABLE ROW LEVEL SECURITY;

-- Remover políticas antigas se existirem
DROP POLICY IF EXISTS "insert_own_consent" ON public.consentimentos;
DROP POLICY IF EXISTS "select_own_consent" ON public.consentimentos;

-- Política INSERT: Usuário pode criar seu próprio consentimento
CREATE POLICY "insert_own_consent"
ON public.consentimentos
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Política SELECT: Usuário pode ver seus próprios consentimentos
CREATE POLICY "select_own_consent"
ON public.consentimentos
FOR SELECT
USING (auth.uid() = user_id);

-- 5. Criar função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- Criar trigger para atualizar updated_at na tabela profiles
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- INSTRUÇÕES IMPORTANTES
-- ============================================
-- 
-- 1. HABILITAR AUTH ANÔNIMO NO SUPABASE:
--    - Vá em Authentication → Providers
--    - Habilite "Anonymous" (Auth anônimo)
--    - Salve as configurações
--
-- 2. ESTRUTURA DO SISTEMA:
--    - O usuário faz cadastro e autentica anonimamente
--    - O PIN é hasheado com bcryptjs no frontend antes de salvar
--    - O apelido é único e será usado nos relatórios
--    - O nome completo é apenas para uso administrativo
--    - Role padrão: 'operador' (pode ser alterado por admin)
--
-- 3. SEGURANÇA:
--    - PIN nunca é armazenado em texto puro
--    - RLS garante que usuários só acessem seus próprios dados
--    - Auth anônimo não requer email/senha tradicional
--
-- 4. CONSENTIMENTO LGPD:
--    - Cada cadastro salva um registro de consentimento
--    - Versão atual: "1.0"
--    - Histórico completo de aceites é mantido
--
-- ============================================
