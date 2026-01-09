# Guia de Debug do Chat

## Problema: Mensagens não aparecem entre dispositivos

Se você escreveu no PC e não apareceu no celular, pode ser um dos seguintes problemas:

## 1. Verificar Configuração do Supabase

### Passo 1: Verificar Variáveis de Ambiente

Abra o console do navegador (F12) e verifique se aparecem os logs:
- "Configurando chat para linha: [nome da linha]"
- "Supabase URL: Configurado" ou "Não configurado"
- "Supabase client: Disponível" ou "Indisponível"

Se aparecer "Não configurado" ou "Indisponível", você precisa configurar as variáveis de ambiente.

### Passo 2: Verificar se o Supabase está configurado

1. Crie um arquivo `.env` na raiz do projeto (se não existir)
2. Adicione as seguintes variáveis:

```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon-aqui
```

3. Para obter essas informações:
   - Acesse o Supabase Dashboard
   - Vá em **Project Settings** → **API**
   - Copie o **Project URL** → cole em `VITE_SUPABASE_URL`
   - Copie a **anon public** key → cole em `VITE_SUPABASE_ANON_KEY`

4. **IMPORTANTE**: Reinicie o servidor após criar/modificar o `.env`:
   ```bash
   npm run dev
   ```

## 2. Verificar Tabela no Supabase

### Passo 1: Verificar se a tabela existe

No Supabase Dashboard, vá em **Table Editor** e verifique se existe a tabela `messages`.

### Passo 2: Criar a tabela (se não existir)

No Supabase Dashboard, vá em **SQL Editor** e execute:

```sql
CREATE TABLE IF NOT EXISTS messages (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL,
  sender TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar Realtime (MUITO IMPORTANTE!)
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_messages_linha ON messages(linha);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
```

## 3. Verificar Row Level Security (RLS)

### Passo 1: Verificar políticas RLS

No Supabase Dashboard:
1. Vá em **Authentication** → **Policies**
2. Selecione a tabela `messages`
3. Verifique se existem políticas para `SELECT` e `INSERT`

### Passo 2: Criar políticas (se não existirem)

**Política de SELECT (Ler mensagens):**
- Policy name: `Permitir leitura de mensagens`
- Allowed operation: `SELECT`
- Policy definition: `true`

**Política de INSERT (Enviar mensagens):**
- Policy name: `Permitir inserção de mensagens`
- Allowed operation: `INSERT`
- Policy definition: `true`

**OU** desabilite RLS temporariamente para teste:
```sql
ALTER TABLE messages DISABLE ROW LEVEL SECURITY;
```

## 4. Verificar Realtime

### Passo 1: Verificar se Realtime está habilitado

No Supabase Dashboard:
1. Vá em **Database** → **Replication**
2. Verifique se a tabela `messages` está na lista
3. Se não estiver, execute o SQL do Passo 2 acima

### Passo 2: Verificar logs no console

Abra o console do navegador (F12) e procure por:
- "Status da subscription realtime: SUBSCRIBED" ✅ (funcionando)
- "Status da subscription realtime: CHANNEL_ERROR" ❌ (erro)
- "Status da subscription realtime: TIMED_OUT" ⏱️ (timeout)

## 5. Verificar se as mensagens estão sendo salvas

### No console do navegador, procure por:
- "Enviando mensagem: {linha, sender, message}"
- "Mensagem enviada com sucesso: [...]" ✅
- "Erro ao enviar mensagem: ..." ❌

### Verificar no Supabase:
1. Vá em **Table Editor** → `messages`
2. Verifique se as mensagens estão sendo salvas
3. Se estiverem sendo salvas mas não aparecem no outro dispositivo, o problema é no Realtime

## 6. Verificar se ambos dispositivos estão na mesma linha

Certifique-se de que:
- Ambos os dispositivos estão acessando a **mesma linha de produção**
- O nome da linha deve ser exatamente igual (case-sensitive)
- Exemplo: "16 Litros" ≠ "16 litros"

## 7. Teste Rápido

1. Abra o console do navegador (F12) em ambos os dispositivos
2. No PC, envie uma mensagem
3. Verifique no console:
   - Se aparece "Enviando mensagem: ..."
   - Se aparece "Mensagem enviada com sucesso: ..."
   - Se aparece "Nova mensagem recebida via realtime: ..." no celular
4. Se não aparecer "Nova mensagem recebida via realtime" no celular, o problema é no Realtime

## Solução Rápida: Verificar tudo de uma vez

Execute este SQL no Supabase para verificar tudo:

```sql
-- Verificar se a tabela existe
SELECT * FROM messages LIMIT 10;

-- Verificar se Realtime está habilitado
SELECT * FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'messages';

-- Verificar políticas RLS
SELECT * FROM pg_policies WHERE tablename = 'messages';
```

## Problemas Comuns

1. **"Supabase não configurado"**
   - Solução: Configure as variáveis de ambiente no `.env`

2. **"Erro ao enviar mensagem: new row violates row-level security policy"**
   - Solução: Configure as políticas RLS ou desabilite RLS temporariamente

3. **"Status da subscription realtime: CHANNEL_ERROR"**
   - Solução: Verifique se Realtime está habilitado na tabela

4. **Mensagens são salvas mas não aparecem em tempo real**
   - Solução: Verifique se `ALTER PUBLICATION supabase_realtime ADD TABLE messages;` foi executado

5. **Funciona no mesmo dispositivo mas não entre dispositivos**
   - Solução: Problema de Realtime ou RLS bloqueando leitura













