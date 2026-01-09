-- ============================================
-- MIGRAR COLUNA data_criacao PARA created_at
-- Execute este SQL se a tabela já existe com data_criacao
-- ============================================

-- Se a tabela já existe com data_criacao, renomear para created_at
DO $$ 
BEGIN
  -- Verificar se a coluna data_criacao existe
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'relatorios' 
    AND column_name = 'data_criacao'
  ) THEN
    -- Renomear a coluna
    ALTER TABLE relatorios RENAME COLUMN data_criacao TO created_at;
    
    -- Renomear o índice se existir
    DROP INDEX IF EXISTS idx_relatorios_data_criacao;
    CREATE INDEX IF NOT EXISTS idx_relatorios_created_at ON relatorios(created_at);
    
    RAISE NOTICE 'Coluna data_criacao renomeada para created_at com sucesso!';
  ELSE
    RAISE NOTICE 'Coluna data_criacao não encontrada. Tabela já está atualizada ou não existe.';
  END IF;
END $$;




