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

## Estrutura das Tabelas

### Tabela `messages` (Chat)

A tabela `messages` deve ter os seguintes campos:
- `id`: BIGSERIAL (auto-incremento)
- `linha`: TEXT (identifica a linha de produção)
- `sender`: TEXT (nome do remetente, ex: "Operador")
- `message`: TEXT (conteúdo da mensagem)
- `created_at`: TIMESTAMP (data/hora de criação, automático)

### Tabela `registros` (Registros de Refugo)

Crie também a tabela `registros` para sincronizar registros de refugo entre dispositivos:

```sql
CREATE TABLE registros (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL,
  etapa TEXT NOT NULL,
  numero TEXT NOT NULL,
  rotulo_lata TEXT,
  observacao TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar Realtime para sincronização em tempo real
ALTER PUBLICATION supabase_realtime ADD TABLE registros;

-- Criar índices para melhor performance
CREATE INDEX idx_registros_linha ON registros(linha);
CREATE INDEX idx_registros_created_at ON registros(created_at);
```

**Configurar Row Level Security (RLS) para a tabela `registros`:**

No Supabase Dashboard, vá em **Authentication** → **Policies** e crie políticas para a tabela `registros`:

**Política de SELECT (Ler registros):**
- Policy name: `Permitir leitura de registros`
- Allowed operation: `SELECT`
- Policy definition: `true`

**Política de INSERT (Criar registros):**
- Policy name: `Permitir inserção de registros`
- Allowed operation: `INSERT`
- Policy definition: `true`

**Política de DELETE (Deletar registros):**
- Policy name: `Permitir deleção de registros`
- Allowed operation: `DELETE`
- Policy definition: `true`

### Tabela `divergencias` (Divergências)

Crie também a tabela `divergencias` para sincronizar divergências entre dispositivos:

```sql
CREATE TABLE divergencias (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL,
  texto TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente',
  responsavel TEXT NOT NULL,
  data TEXT NOT NULL,
  data_resolucao TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar Realtime para sincronização em tempo real
ALTER PUBLICATION supabase_realtime ADD TABLE divergencias;

-- ⚠️ IMPORTANTE: Configurar REPLICA IDENTITY FULL para Realtime UPDATE funcionar
-- Sem isso, eventos UPDATE não serão enviados via Realtime
ALTER TABLE divergencias REPLICA IDENTITY FULL;

-- Criar índices para melhor performance
CREATE INDEX idx_divergencias_linha ON divergencias(linha);
CREATE INDEX idx_divergencias_status ON divergencias(status);
CREATE INDEX idx_divergencias_created_at ON divergencias(created_at);
```

**Configurar Row Level Security (RLS) para a tabela `divergencias`:**

⚠️ **IMPORTANTE**: Todas as políticas devem ter `role authenticated` para funcionar com autenticação anônima.

No Supabase Dashboard, vá em **Authentication** → **Policies** e crie políticas para a tabela `divergencias`:

**1. Política de SELECT (Ler divergências):**
- Policy name: `Permitir leitura de divergências`
- Allowed operation: `SELECT`
- Target roles: `authenticated`
- USING expression: `true`

**2. Política de INSERT (Criar divergências):**
- Policy name: `Permitir inserção de divergências`
- Allowed operation: `INSERT`
- Target roles: `authenticated`
- WITH CHECK expression: `true`

**3. Política de UPDATE (Atualizar divergências) - ⚠️ ESSENCIAL PARA O BOTÃO "FEITO":**
- Policy name: `Permitir atualização de divergências`
- Allowed operation: `UPDATE`
- Target roles: `authenticated`
- USING expression: `true`
- WITH CHECK expression: `true`

**Ou execute via SQL Editor no Supabase:**

```sql
-- Habilitar RLS na tabela
ALTER TABLE divergencias ENABLE ROW LEVEL SECURITY;

-- Política SELECT
CREATE POLICY "Permitir leitura de divergências"
ON divergencias
FOR SELECT
TO authenticated
USING (true);

-- Política INSERT
CREATE POLICY "Permitir inserção de divergências"
ON divergencias
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Política UPDATE (ESSENCIAL para o botão "Feito" funcionar)
CREATE POLICY "Permitir atualização de divergências"
ON divergencias
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
```

## Como Funciona

1. Quando o componente carrega, ele busca todas as mensagens da linha atual
2. Um listener em tempo real escuta novas mensagens para aquela linha
3. Quando uma nova mensagem é inserida, todos os dispositivos conectados recebem a atualização automaticamente
4. As mensagens são filtradas por `linha`, então cada linha de produção tem seu próprio chat

