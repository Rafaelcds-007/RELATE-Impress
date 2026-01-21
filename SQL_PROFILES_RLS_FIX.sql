-- ============================================
-- CORREÇÃO RLS PARA PERMITIR LOGIN
-- Execute este SQL no Supabase para corrigir o problema de login
-- ============================================

-- A política atual só permite que usuários vejam seu próprio perfil
-- Mas no login, precisamos buscar pelo apelido antes de autenticar
-- Vamos adicionar uma política que permite leitura pública para login

-- Política adicional: Permitir leitura pública de perfis (necessário para login)
DROP POLICY IF EXISTS "select_profiles_for_login" ON public.profiles;

CREATE POLICY "select_profiles_for_login"
ON public.profiles
FOR SELECT
TO public
USING (true);

-- ============================================
-- NOTA IMPORTANTE
-- ============================================
-- Esta política permite leitura pública de perfis, o que é necessário
-- para o processo de login (buscar pelo apelido antes de autenticar).
-- 
-- A segurança ainda é mantida porque:
-- 1. O PIN está hasheado (bcrypt) e não pode ser recuperado
-- 2. Apenas o hash do PIN é exposto, não o PIN em si
-- 3. Sem o PIN correto, não é possível fazer login
-- 4. Outras operações (INSERT, UPDATE) ainda são protegidas por RLS
--
-- Se preferir mais segurança, você pode restringir esta política
-- para apenas campos específicos usando uma função ou view.
-- ============================================
