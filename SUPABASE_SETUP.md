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

-- Política UPDATE (ESSENCIAL para marcar como resolvido)
CREATE POLICY "Permitir atualização de divergências"
ON divergencias
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);
```

**Nota:** As divergências resolvidas ficam na mesma tabela `divergencias`, apenas com o campo `status` alterado para `'resolvido'` e o campo `data_resolucao` preenchido. Isso simplifica a estrutura e não requer tabelas separadas.

### Tabela `moderadores` (Moderadores - Central de Missões)

Crie a tabela para cadastro de moderadores que acessam a Central de Missões:

```sql
CREATE TABLE IF NOT EXISTS moderadores (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_moderadores_nome ON moderadores(nome);
ALTER TABLE moderadores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura moderadores"
ON moderadores FOR SELECT TO authenticated USING (true);
CREATE POLICY "Permitir leitura moderadores anon"
ON moderadores FOR SELECT TO anon USING (true);
CREATE POLICY "Permitir inserção moderadores"
ON moderadores FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Permitir inserção moderadores anon"
ON moderadores FOR INSERT TO anon WITH CHECK (true);
```

**Adicionar coluna `resolvido_por` em divergencias (após criar moderadores):**

```sql
ALTER TABLE divergencias ADD COLUMN IF NOT EXISTS resolvido_por BIGINT REFERENCES moderadores(id);
CREATE INDEX IF NOT EXISTS idx_divergencias_resolvido_por ON divergencias(resolvido_por);
```

**Adicionar coluna `tipo` em moderadores (sistema | componente):**

```sql
ALTER TABLE moderadores ADD COLUMN IF NOT EXISTS tipo TEXT NOT NULL DEFAULT 'sistema';
-- 'sistema' = resolve divergências | 'componente' = vê biblioteca de etiquetas da linha
CREATE INDEX IF NOT EXISTS idx_moderadores_tipo ON moderadores(tipo);
```

### Tabela `bipagem_componentes` (Bipagem de Componentes - Linha 16 Litros)

Registra componentes (Anel, Fundo, Tampa 170) bipados na linha 16 Litros. Aparece na tela do Moderador Componente.

```sql
CREATE TABLE IF NOT EXISTS bipagem_componentes (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL DEFAULT '16 Litros',
  tipo_componente TEXT NOT NULL,
  codigo_etiqueta TEXT NOT NULL,
  usuario TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER PUBLICATION supabase_realtime ADD TABLE bipagem_componentes;

CREATE INDEX IF NOT EXISTS idx_bipagem_componentes_linha ON bipagem_componentes(linha);
CREATE INDEX IF NOT EXISTS idx_bipagem_componentes_tipo ON bipagem_componentes(tipo_componente);
CREATE INDEX IF NOT EXISTS idx_bipagem_componentes_codigo ON bipagem_componentes(codigo_etiqueta);
CREATE INDEX IF NOT EXISTS idx_bipagem_componentes_created_at ON bipagem_componentes(created_at);
```

**RLS para bipagem_componentes:**

```sql
ALTER TABLE bipagem_componentes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura bipagem_componentes"
ON bipagem_componentes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Permitir leitura bipagem_componentes anon"
ON bipagem_componentes FOR SELECT TO anon USING (true);

CREATE POLICY "Permitir inserção bipagem_componentes"
ON bipagem_componentes FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Permitir inserção bipagem_componentes anon"
ON bipagem_componentes FOR INSERT TO anon WITH CHECK (true);
```

### Tabela `rotulos` (Rótulos de Latas)

Crie a tabela `rotulos` para sincronizar rótulos entre dispositivos:

```sql
CREATE TABLE IF NOT EXISTS rotulos (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL,
  nome TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(linha, nome) -- Evita duplicatas por linha
);

-- Habilitar Realtime para sincronização em tempo real
ALTER PUBLICATION supabase_realtime ADD TABLE rotulos;

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_rotulos_linha ON rotulos(linha);
CREATE INDEX IF NOT EXISTS idx_rotulos_nome ON rotulos(nome);
CREATE INDEX IF NOT EXISTS idx_rotulos_created_at ON rotulos(created_at);
```

**Configurar Row Level Security (RLS) para a tabela `rotulos`:**

```sql
-- Habilitar RLS na tabela
ALTER TABLE rotulos ENABLE ROW LEVEL SECURITY;

-- Política SELECT (Ler rótulos)
CREATE POLICY "Permitir leitura de rótulos"
ON rotulos FOR SELECT
TO authenticated
USING (true);

-- Política INSERT (Inserir rótulos)
CREATE POLICY "Permitir inserção de rótulos"
ON rotulos FOR INSERT
TO authenticated
WITH CHECK (true);
```

**⚠️ Se a tabela `rotulos` já existir mas não tiver a coluna `linha`:**

Execute este SQL para adicionar a coluna:

```sql
-- Adicionar coluna linha se não existir
ALTER TABLE rotulos 
ADD COLUMN IF NOT EXISTS linha TEXT;

-- Se houver dados antigos sem linha, você pode precisar atualizar manualmente
-- UPDATE rotulos SET linha = 'Nome da Linha' WHERE linha IS NULL;

-- Tornar a coluna obrigatória após atualizar os dados
ALTER TABLE rotulos 
ALTER COLUMN linha SET NOT NULL;

-- Criar índice na coluna linha
CREATE INDEX IF NOT EXISTS idx_rotulos_linha ON rotulos(linha);
```

### Tabela `observacoes` (Observações para Registro de Refugo)

Crie a tabela para armazenar observações salvas (gaveta), permitindo seleção rápida ao registrar estragos:

```sql
CREATE TABLE IF NOT EXISTS observacoes (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL,
  nome TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(linha, nome)
);

ALTER PUBLICATION supabase_realtime ADD TABLE observacoes;

CREATE INDEX IF NOT EXISTS idx_observacoes_linha ON observacoes(linha);
CREATE INDEX IF NOT EXISTS idx_observacoes_nome ON observacoes(nome);
```

**RLS para a tabela `observacoes`:**

```sql
ALTER TABLE observacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura de observacoes"
ON observacoes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Permitir leitura observacoes anon"
ON observacoes FOR SELECT TO anon USING (true);

CREATE POLICY "Permitir insercao de observacoes"
ON observacoes FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Permitir insercao observacoes anon"
ON observacoes FOR INSERT TO anon WITH CHECK (true);
```

### Tabela `almoxarifado_rotulos` (Rótulos/Descrições do Item - Almoxarifado)

Crie a tabela para cadastro de rótulos (código do item como E092, C976) com suas descrições:

```sql
CREATE TABLE IF NOT EXISTS almoxarifado_rotulos (
  id BIGSERIAL PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  descricao TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_almoxarifado_rotulos_codigo ON almoxarifado_rotulos(codigo);
```

**Configurar Row Level Security (RLS):**

```sql
ALTER TABLE almoxarifado_rotulos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura almoxarifado_rotulos"
ON almoxarifado_rotulos FOR SELECT TO authenticated USING (true);
CREATE POLICY "Permitir leitura almoxarifado_rotulos anon"
ON almoxarifado_rotulos FOR SELECT TO anon USING (true);

CREATE POLICY "Permitir inserção almoxarifado_rotulos"
ON almoxarifado_rotulos FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Permitir inserção almoxarifado_rotulos anon"
ON almoxarifado_rotulos FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Permitir atualização almoxarifado_rotulos"
ON almoxarifado_rotulos FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Permitir atualização almoxarifado_rotulos anon"
ON almoxarifado_rotulos FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Permitir deleção almoxarifado_rotulos"
ON almoxarifado_rotulos FOR DELETE TO authenticated USING (true);
CREATE POLICY "Permitir deleção almoxarifado_rotulos anon"
ON almoxarifado_rotulos FOR DELETE TO anon USING (true);
```

### Tabela `almoxarifado_labels` (Labels do Almoxarifado - Híbrido)

Crie a tabela para rótulos/etiquetas no padrão BRASILATA (bipagem + localização):

```sql
CREATE TABLE IF NOT EXISTS almoxarifado_labels (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL DEFAULT 'Híbrido',
  tipo TEXT NOT NULL DEFAULT 'lote',
  lote_id BIGINT,
  codigo_barras TEXT NOT NULL UNIQUE,
  codigo_item TEXT,
  descricao TEXT NOT NULL,
  saldo_caixa INTEGER NOT NULL DEFAULT 0,
  local_atual TEXT NOT NULL DEFAULT 'almoxarifado',
  localizacao_rua TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_almoxarifado_labels_linha ON almoxarifado_labels(linha);
CREATE INDEX IF NOT EXISTS idx_almoxarifado_labels_codigo_barras ON almoxarifado_labels(codigo_barras);
CREATE INDEX IF NOT EXISTS idx_almoxarifado_labels_local_atual ON almoxarifado_labels(local_atual);
```

**Se a tabela já existir, execute para adicionar as colunas:**

```sql
ALTER TABLE almoxarifado_labels ADD COLUMN IF NOT EXISTS codigo_barras TEXT UNIQUE;
ALTER TABLE almoxarifado_labels ADD COLUMN IF NOT EXISTS codigo_item TEXT;
ALTER TABLE almoxarifado_labels ADD COLUMN IF NOT EXISTS local_atual TEXT NOT NULL DEFAULT 'almoxarifado';
ALTER TABLE almoxarifado_labels ADD COLUMN IF NOT EXISTS localizacao_rua TEXT;
ALTER TABLE almoxarifado_labels ADD COLUMN IF NOT EXISTS tipo TEXT DEFAULT 'lote';
UPDATE almoxarifado_labels SET tipo = 'lote' WHERE tipo IS NULL;
ALTER TABLE almoxarifado_labels ALTER COLUMN tipo SET DEFAULT 'lote';
ALTER TABLE almoxarifado_labels ADD COLUMN IF NOT EXISTS lote_id BIGINT;
CREATE INDEX IF NOT EXISTS idx_almoxarifado_labels_codigo_barras ON almoxarifado_labels(codigo_barras);
CREATE INDEX IF NOT EXISTS idx_almoxarifado_labels_tipo ON almoxarifado_labels(tipo);
CREATE INDEX IF NOT EXISTS idx_almoxarifado_labels_lote_id ON almoxarifado_labels(lote_id);
```

**Configurar Row Level Security (RLS):**

```sql
ALTER TABLE almoxarifado_labels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura almoxarifado_labels"
ON almoxarifado_labels FOR SELECT TO authenticated USING (true);
CREATE POLICY "Permitir leitura almoxarifado_labels anon"
ON almoxarifado_labels FOR SELECT TO anon USING (true);

CREATE POLICY "Permitir inserção almoxarifado_labels"
ON almoxarifado_labels FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Permitir inserção almoxarifado_labels anon"
ON almoxarifado_labels FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Permitir atualização almoxarifado_labels"
ON almoxarifado_labels FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Permitir atualização almoxarifado_labels anon"
ON almoxarifado_labels FOR UPDATE TO anon USING (true) WITH CHECK (true);

CREATE POLICY "Permitir deleção almoxarifado_labels"
ON almoxarifado_labels FOR DELETE TO authenticated USING (true);
CREATE POLICY "Permitir deleção almoxarifado_labels anon"
ON almoxarifado_labels FOR DELETE TO anon USING (true);
```

### Tabela `estragos` (Estragos Registrados)

Crie também a tabela `estragos` para armazenar os estragos:

```sql
CREATE TABLE IF NOT EXISTS estragos (
  id BIGSERIAL PRIMARY KEY,
  linha TEXT NOT NULL,
  descricao TEXT NOT NULL,
  quantidade INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar Realtime para sincronização em tempo real
ALTER PUBLICATION supabase_realtime ADD TABLE estragos;

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_estragos_linha ON estragos(linha);
CREATE INDEX IF NOT EXISTS idx_estragos_created_at ON estragos(created_at);
```

**Configurar Row Level Security (RLS) para a tabela `estragos`:**

```sql
-- Habilitar RLS na tabela
ALTER TABLE estragos ENABLE ROW LEVEL SECURITY;

-- Política SELECT (Ler estragos)
CREATE POLICY "Permitir leitura de estragos"
ON estragos FOR SELECT
TO authenticated
USING (true);

-- Política INSERT (Inserir estragos)
CREATE POLICY "Permitir inserção de estragos"
ON estragos FOR INSERT
TO authenticated
WITH CHECK (true);
```

### Tabela `relatorios` (Relatórios PDF)

O Admin e o Registro de Estragos usam colunas **nome**, **caminho**, **linha**. Crie a tabela assim:

```sql
CREATE TABLE IF NOT EXISTS relatorios (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  caminho TEXT NOT NULL,
  linha TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_relatorios_linha ON relatorios(linha);
CREATE INDEX IF NOT EXISTS idx_relatorios_created_at ON relatorios(created_at);
```

**Configurar Row Level Security (RLS) para a tabela `relatorios`:**

```sql
-- Habilitar RLS na tabela
ALTER TABLE relatorios ENABLE ROW LEVEL SECURITY;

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

-- Se o Registro de Estragos usa signInAnonymously(), permitir também usuários anônimos
-- para que o PDF gerado no formulário apareça na área de Relatórios PDF do Admin:
CREATE POLICY "Permitir inserção de relatórios por anon"
ON relatorios FOR INSERT
TO anon
WITH CHECK (true);

CREATE POLICY "Permitir leitura de relatórios por anon"
ON relatorios FOR SELECT
TO anon
USING (true);

-- Política DELETE (para remover PDFs duplicados - mesma data + mesma linha)
CREATE POLICY "Permitir deleção de relatórios"
ON relatorios FOR DELETE
TO authenticated
USING (true);

CREATE POLICY "Permitir deleção de relatórios por anon"
ON relatorios FOR DELETE
TO anon
USING (true);

-- Coluna e política para Backup (duplicados e meses anteriores vão para backup em vez de deletar)
ALTER TABLE relatorios ADD COLUMN IF NOT EXISTS backup BOOLEAN DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS idx_relatorios_backup ON relatorios(backup);

-- Política UPDATE (para marcar relatórios como backup)
CREATE POLICY "Permitir atualização de relatórios"
ON relatorios FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Permitir atualização de relatórios por anon"
ON relatorios FOR UPDATE
TO anon
USING (true)
WITH CHECK (true);
```

**⚠️ IMPORTANTE: Configurar Storage Bucket no Supabase**

1. No Supabase Dashboard, vá em **Storage**
2. Clique em **Create Bucket**
3. Nome do bucket: **`relatorios-pdf`** (o código do Admin e do Registro de Estragos usam este nome)
4. Marque como **Public bucket** (para permitir acesso público aos PDFs)
5. Clique em **Create bucket**

**Configurar Políticas de Storage:**

No Supabase Dashboard, vá em **Storage** → **Policies** → **relatorios-pdf** e crie:

**Política de SELECT (Ler arquivos):**
- Policy name: `Permitir leitura de relatórios`
- Allowed operation: `SELECT`
- Policy definition: `true`

**Política de INSERT (Upload de arquivos):**
- Policy name: `Permitir upload de relatórios`
- Allowed operation: `INSERT`
- Policy definition: `true`

**Ou execute via SQL Editor:**

```sql
-- Criar bucket se não existir (via SQL não é possível, faça pelo Dashboard)
-- Mas você pode criar as políticas via SQL:

-- Política SELECT para storage (bucket relatorios-pdf)
CREATE POLICY "Permitir leitura de relatórios storage"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'relatorios-pdf');

-- Política INSERT para storage
CREATE POLICY "Permitir upload de relatórios storage"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'relatorios-pdf');

-- Para PDFs gerados no Registro de Estragos (usuário anônimo):
CREATE POLICY "Permitir upload de relatórios storage anon"
ON storage.objects FOR INSERT
TO anon
WITH CHECK (bucket_id = 'relatorios-pdf');

CREATE POLICY "Permitir leitura de relatórios storage anon"
ON storage.objects FOR SELECT
TO anon
USING (bucket_id = 'relatorios-pdf');

-- Política DELETE para storage (remover PDFs duplicados)
CREATE POLICY "Permitir deleção de relatórios storage"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'relatorios-pdf');

CREATE POLICY "Permitir deleção de relatórios storage anon"
ON storage.objects FOR DELETE
TO anon
USING (bucket_id = 'relatorios-pdf');
```

### Coluna `linhas_permitidas` na tabela `profiles` (Permissões TI)

Para permitir que o TI restrinja quais linhas cada usuário pode acessar:

```sql
-- Adicionar coluna linhas_permitidas (array de texto com os nomes das linhas)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS linhas_permitidas TEXT[];

-- Coluna linhas_pode_refugar: quais linhas o usuário pode apertar o botão "Refugar"
-- Se null ou nunca configurado: permite refugar em todas (retrocompatibilidade)
-- Se [] vazio: não pode refugar em nenhuma
-- Se preenchido: só pode refugar nas linhas listadas (ex: ARRAY['16 Litros', 'Galão'])
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS linhas_pode_refugar TEXT[];

-- Se null ou vazio: usuário vê todas as linhas (comportamento padrão)
-- Se preenchido: usuário só vê e pode acessar as linhas listadas
-- Exemplo: linhas_permitidas = ARRAY['16 Litros', 'Híbrido'] 
```

**Políticas RLS:** A tabela `profiles` já deve ter políticas para SELECT e UPDATE. Se o TI precisar atualizar `linhas_permitidas`, certifique-se de que a política de UPDATE permite essa operação (geralmente `authenticated` ou `anon` conforme configurado no projeto).

## Como Funciona

1. Quando o componente carrega, ele busca todas as mensagens da linha atual
2. Um listener em tempo real escuta novas mensagens para aquela linha
3. Quando uma nova mensagem é inserida, todos os dispositivos conectados recebem a atualização automaticamente
4. As mensagens são filtradas por `linha`, então cada linha de produção tem seu próprio chat

