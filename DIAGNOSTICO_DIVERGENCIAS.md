# 🔍 Diagnóstico - Botão "Feito" das Divergências

## ❓ O Problema

O botão "Feito" (marcar divergência como resolvida) não está sincronizando entre dispositivos.

## ✅ Você NÃO Precisa Configurar SQL Manual

O código já está correto! O Supabase Realtime faz a sincronização automaticamente. O problema está na **configuração do Supabase**.

## 🔧 Checklist de Verificação

### 1. ✅ Verificar se `REPLICA IDENTITY FULL` está configurado

**Execute no SQL Editor do Supabase:**

```sql
ALTER TABLE divergencias REPLICA IDENTITY FULL;
```

**Por que isso é importante?**
- Sem `REPLICA IDENTITY FULL`, o Realtime não envia eventos UPDATE
- O UPDATE precisa saber quais linhas foram alteradas para propagar a mudança

### 2. ✅ Verificar se a Política RLS de UPDATE existe e está correta

**Execute no SQL Editor do Supabase:**

```sql
-- Verificar políticas existentes
SELECT * FROM pg_policies WHERE tablename = 'divergencias';
```

**Se não existir uma política de UPDATE, crie:**

```sql
CREATE POLICY "Permitir atualização de divergências"
ON divergencias
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
```

**Importante:**
- A política DEVE ter `TO authenticated` (não `TO public`)
- Precisa ter `USING (true)` e `WITH CHECK (true)`

### 3. ✅ Verificar se a tabela está na publication do Realtime

**Execute no SQL Editor do Supabase:**

```sql
-- Verificar se está na publication
SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'divergencias';
```

**Se não estiver, adicione:**

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE divergencias;
```

### 4. ✅ Verificar se RLS está habilitado na tabela

**Execute no SQL Editor do Supabase:**

```sql
-- Verificar se RLS está habilitado
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'divergencias';
```

**Se `rowsecurity` for `false`, habilite:**

```sql
ALTER TABLE divergencias ENABLE ROW LEVEL SECURITY;
```

## 🧪 Teste Manual

### 1. Abra o Console do Navegador (F12)

### 2. Clique no botão "Feito" em uma divergência

### 3. Verifique os logs no console:

**Se você ver:**
```
✅ Divergência atualizada no Supabase com sucesso
✏️ Divergência atualizada via Realtime: {...}
✅ Divergência atualizada localmente via Realtime
```
✅ **Funcionou!** O Realtime recebeu o evento.

**Se você ver:**
```
✅ Divergência atualizada no Supabase com sucesso
```
❌ **O Realtime não está recebendo o evento.** Verifique:
- `REPLICA IDENTITY FULL` está configurado?
- A política RLS de UPDATE existe?
- O Realtime está habilitado para a tabela?

**Se você ver:**
```
❌ Erro ao atualizar divergência no Supabase: {...}
```
❌ **O UPDATE está falhando.** Verifique:
- A política RLS de UPDATE existe e tem `TO authenticated`?
- Você está autenticado? (deve ver `✅ Usuário já autenticado` no console)

## 🔑 SQL Completo para Configuração Correta

Execute este SQL completo no SQL Editor do Supabase (substitua se a tabela já existir):

```sql
-- 1. Criar tabela (se não existir)
CREATE TABLE IF NOT EXISTS divergencias (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL,
  texto TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  responsavel TEXT NOT NULL,
  data TEXT NOT NULL,
  data_resolucao TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Habilitar RLS
ALTER TABLE divergencias ENABLE ROW LEVEL SECURITY;

-- 3. ⚠️ ESSENCIAL: Configurar REPLICA IDENTITY FULL
ALTER TABLE divergencias REPLICA IDENTITY FULL;

-- 4. Habilitar Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE divergencias;

-- 5. Criar índices
CREATE INDEX IF NOT EXISTS idx_divergencias_linha ON divergencias(linha);
CREATE INDEX IF NOT EXISTS idx_divergencias_status ON divergencias(status);
CREATE INDEX IF NOT EXISTS idx_divergencias_created_at ON divergencias(created_at);

-- 6. Criar políticas RLS
-- SELECT
DROP POLICY IF EXISTS "Permitir leitura de divergências" ON divergencias;
CREATE POLICY "Permitir leitura de divergências"
ON divergencias FOR SELECT
TO authenticated
USING (true);

-- INSERT
DROP POLICY IF EXISTS "Permitir inserção de divergências" ON divergencias;
CREATE POLICY "Permitir inserção de divergências"
ON divergencias FOR INSERT
TO authenticated
WITH CHECK (true);

-- UPDATE (ESSENCIAL para o botão "Feito")
DROP POLICY IF EXISTS "Permitir atualização de divergências" ON divergencias;
CREATE POLICY "Permitir atualização de divergências"
ON divergencias FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
```

## 📝 Resumo

O código JavaScript já está correto e não precisa de SQL adicional. O problema está na configuração do Supabase:

1. ✅ Execute `ALTER TABLE divergencias REPLICA IDENTITY FULL;`
2. ✅ Crie a política RLS de UPDATE com `TO authenticated`
3. ✅ Verifique se a tabela está na publication do Realtime

Após executar essas configurações, o botão "Feito" deve funcionar e sincronizar entre dispositivos automaticamente!










