# Configuração do Supabase para Chat em Tempo Real

## Passos para Configurar

### 1. Criar Tabela no Supabase

No Supabase Dashboard, vá em **SQL Editor** e execute:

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

-- Criar índice para melhor performance
CREATE INDEX idx_messages_linha ON messages(linha);
CREATE INDEX idx_messages_created_at ON messages(created_at);
```

### 2. Configurar Row Level Security (RLS)

No Supabase Dashboard, vá em **Authentication** → **Policies** e crie políticas para a tabela `messages`:

**Política de SELECT (Ler mensagens):**
- Policy name: `Permitir leitura de mensagens`
- Allowed operation: `SELECT`
- Policy definition: `true` (ou ajuste conforme sua necessidade de segurança)

**Política de INSERT (Enviar mensagens):**
- Policy name: `Permitir inserção de mensagens`
- Allowed operation: `INSERT`
- Policy definition: `true` (ou ajuste conforme sua necessidade de segurança)

### 3. Configurar Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto com:

```
VITE_SUPABASE_URL=https://SEU_PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=CHAVE_AQUI
```

Para obter essas informações:
1. Vá em **Project Settings** → **API**
2. Copie o **Project URL** e cole em `VITE_SUPABASE_URL`
3. Copie o **anon public** key e cole em `VITE_SUPABASE_ANON_KEY`

### 4. Reiniciar o Servidor

Após criar o arquivo `.env`, reinicie o servidor de desenvolvimento:

```bash
npm run dev
```

## Estrutura da Tabela

A tabela `messages` deve ter os seguintes campos:
- `id`: BIGSERIAL (auto-incremento)
- `linha`: TEXT (identifica a linha de produção)
- `sender`: TEXT (nome do remetente, ex: "Operador")
- `message`: TEXT (conteúdo da mensagem)
- `created_at`: TIMESTAMP (data/hora de criação, automático)

## Como Funciona

1. Quando o componente carrega, ele busca todas as mensagens da linha atual
2. Um listener em tempo real escuta novas mensagens para aquela linha
3. Quando uma nova mensagem é inserida, todos os dispositivos conectados recebem a atualização automaticamente
4. As mensagens são filtradas por `linha`, então cada linha de produção tem seu próprio chat

