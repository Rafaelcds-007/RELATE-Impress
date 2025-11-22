# Como Configurar Variáveis de Ambiente no Vercel

## Passo a Passo

### 1. Acesse o Dashboard do Vercel
1. Vá para [vercel.com](https://vercel.com)
2. Faça login na sua conta
3. Selecione o projeto que você está usando

### 2. Configure as Variáveis de Ambiente
1. No painel do projeto, vá em **Settings** (Configurações)
2. No menu lateral, clique em **Environment Variables** (Variáveis de Ambiente)
3. Clique em **Add New** (Adicionar Nova)

### 3. Adicione as Variáveis do Supabase
Adicione as seguintes variáveis:

**Variável 1:**
- **Name:** `VITE_SUPABASE_URL`
- **Value:** `https://SEU_PROJETO.supabase.co` (substitua pelo seu URL do Supabase)
- **Environments:** Marque todas as opções (Production, Preview, Development)

**Variável 2:**
- **Name:** `VITE_SUPABASE_ANON_KEY`
- **Value:** `SUA_CHAVE_ANON_KEY` (substitua pela sua chave anon do Supabase)
- **Environments:** Marque todas as opções (Production, Preview, Development)

### 4. Onde Encontrar as Credenciais do Supabase
1. Acesse [supabase.com](https://supabase.com)
2. Faça login e selecione seu projeto
3. Vá em **Project Settings** → **API**
4. Copie:
   - **Project URL** → use em `VITE_SUPABASE_URL`
   - **anon public** key → use em `VITE_SUPABASE_ANON_KEY`

### 5. Faça o Redeploy
Após adicionar as variáveis:
1. Vá em **Deployments** (Implantações)
2. Clique nos três pontos (...) do último deploy
3. Selecione **Redeploy**
4. Ou faça um novo commit e push para o repositório

### 6. Verificar se Funcionou
Após o redeploy, acesse seu site no Vercel e:
- O chat deve funcionar em tempo real
- As mensagens devem ser sincronizadas entre dispositivos
- Não deve aparecer mais o erro de configuração

## Importante ⚠️

- As variáveis de ambiente no Vercel são diferentes do arquivo `.env` local
- O arquivo `.env` é apenas para desenvolvimento local
- No Vercel, você DEVE configurar as variáveis no painel
- Variáveis que começam com `VITE_` são expostas ao cliente (frontend)
- Nunca commite o arquivo `.env` com credenciais reais no Git

## Estrutura da Tabela no Supabase

Certifique-se de que a tabela `messages` está criada no Supabase:

```sql
CREATE TABLE messages (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL,
  sender TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Criar índices
CREATE INDEX idx_messages_linha ON messages(linha);
CREATE INDEX idx_messages_created_at ON messages(created_at);
```

## Row Level Security (RLS)

Configure as políticas no Supabase:
- **SELECT:** Permitir leitura pública (ou conforme sua necessidade)
- **INSERT:** Permitir inserção pública (ou conforme sua necessidade)

