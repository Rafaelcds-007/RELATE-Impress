-- ============================================
-- CONFIGURAR RELATÓRIOS PDF - Execute este SQL no Supabase
-- ============================================

-- 1. Criar tabela para metadados dos relatórios
CREATE TABLE IF NOT EXISTS relatorios (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  caminho TEXT NOT NULL,
  linha TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_relatorios_created_at ON relatorios(created_at);

-- 2. Configurar Row Level Security (RLS)
ALTER TABLE relatorios ENABLE ROW LEVEL SECURITY;

-- Remover políticas antigas se existirem
DROP POLICY IF EXISTS "Permitir leitura de relatórios" ON relatorios;
DROP POLICY IF EXISTS "Permitir inserção de relatórios" ON relatorios;

-- Política SELECT (Ler relatórios)
CREATE POLICY "Permitir leitura de relatórios"
ON relatorios FOR SELECT
TO authenticated
USING (true);

-- Política INSERT (Inserir relatórios)
CREATE POLICY "Permitir inserção de relatórios"
ON relatorios FOR INSERT
TO authenticated
WITH CHECK (true);

-- 3. Configurar Storage Policies
-- ⚠️ IMPORTANTE: Primeiro crie o bucket no Dashboard do Supabase
-- Storage → Create Bucket → Nome: "relatorios-pdf" (minúsculas, com hífen)
-- ⚠️ O nome do bucket é CASE-SENSITIVE e DEVE ser EXATAMENTE igual ao usado no código JavaScript
-- (arquivo: src/pages/AdminPanel.jsx, constante PDF_BUCKET = 'relatorios-pdf')
-- O nome DEVE ser exatamente "relatorios-pdf" (minúsculas, com hífen, sem underline)
-- Storage → Create Bucket → Nome: "relatorios-pdf" → Public bucket

-- Remover políticas antigas de storage se existirem
DROP POLICY IF EXISTS "Permitir leitura de relatórios storage" ON storage.objects;
DROP POLICY IF EXISTS "Permitir upload de relatórios storage" ON storage.objects;

-- ⚠️ IMPORTANTE: O nome do bucket é CASE-SENSITIVE e DEVE ser EXATAMENTE igual
-- "relatorios-pdf" ≠ "RELATORIOS-PDF" ≠ "relatorios_pdf" ≠ "relatorios"
-- Verifique no Supabase Dashboard → Storage → o nome EXATO do bucket
-- O nome DEVE ser exatamente "relatorios-pdf" (minúsculas, com hífen)
-- O nome DEVE ser igual ao usado no código JavaScript (AdminPanel.jsx constante PDF_BUCKET)

-- Política SELECT para storage (ler arquivos)
CREATE POLICY "Permitir leitura de relatórios storage"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'relatorios-pdf'); -- ⚠️ DEVE ser EXATAMENTE 'relatorios-pdf' (minúsculas, com hífen)

-- Política INSERT para storage (upload de arquivos)
CREATE POLICY "Permitir upload de relatórios storage"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'relatorios-pdf'); -- ⚠️ DEVE ser EXATAMENTE 'relatorios-pdf' (minúsculas, com hífen)

-- ============================================
-- INSTRUÇÕES ADICIONAIS
-- ============================================
-- 
-- 1. No Supabase Dashboard, vá em Storage
-- 2. Clique em "Create Bucket"
-- 3. Nome do bucket: "relatorios-pdf" (minúsculas, com hífen, sem underline)
-- 4. Marque como "Public bucket"
-- 5. Clique em "Create bucket"
--
-- ⚠️ IMPORTANTE: O nome do bucket é CASE-SENSITIVE!
-- - "relatorios-pdf" ≠ "RELATORIOS-PDF" ≠ "relatorios_pdf" ≠ "relatorios"
-- - O nome criado aqui DEVE ser EXATAMENTE igual ao usado no código JavaScript
-- - Arquivo: src/pages/AdminPanel.jsx, constante PDF_BUCKET = 'relatorios-pdf'
-- - O nome DEVE ser exatamente "relatorios-pdf" (minúsculas, com hífen)
-- - As políticas acima já estão configuradas com 'relatorios-pdf'
--
-- ✅ Após criar o bucket com o nome "relatorios-pdf", as políticas acima já estarão corretas!

