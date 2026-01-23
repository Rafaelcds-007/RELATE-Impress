-- ============================================
-- ADICIONAR CAMPO TOTAL_PRODUZIDO NA TABELA RELATORIOS
-- Execute este SQL no Supabase SQL Editor
-- ============================================

-- Adicionar coluna total_produzido na tabela relatorios
ALTER TABLE relatorios 
ADD COLUMN IF NOT EXISTS total_produzido INTEGER;

-- Criar índice para melhor performance em consultas
CREATE INDEX IF NOT EXISTS idx_relatorios_total_produzido ON relatorios(total_produzido);

-- ============================================
-- INSTRUÇÕES
-- ============================================
-- 
-- Esta coluna armazena o total de latas produzidas no turno
-- para cálculo do OE (OEE - Overall Equipment Effectiveness)
-- 
-- Fórmula: OE = (refugo / total_produzido) * 100
-- Meta: 0,7%
-- 
-- Se OE > 0,7%, o indicador muda de cor (vermelho)
-- Se OE <= 0,7%, o indicador fica verde
