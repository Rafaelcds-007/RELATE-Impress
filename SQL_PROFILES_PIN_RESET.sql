-- ============================================
-- ADICIONAR CAMPO PIN_RESET_REQUIRED
-- Execute este SQL no Supabase para adicionar suporte a reset de PIN
-- ============================================

-- Adicionar coluna pin_reset_required na tabela profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS pin_reset_required BOOLEAN DEFAULT FALSE;

-- Criar índice para melhor performance
CREATE INDEX IF NOT EXISTS idx_profiles_pin_reset_required 
ON public.profiles(pin_reset_required) 
WHERE pin_reset_required = TRUE;

-- ============================================
-- NOTA IMPORTANTE
-- ============================================
-- Este campo será usado para:
-- 1. Marcar quando um usuário precisa resetar o PIN (após TI gerar PIN temporário)
-- 2. No login, se pin_reset_required = TRUE, redirecionar para /reset-pin
-- 3. Após redefinir, o campo será setado para FALSE
-- ============================================
