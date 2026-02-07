# Controle de Estragos - Sistema de Monitoramento de Linha de Montagem

Sistema completo desenvolvido com React, shadcn/ui e Tailwind CSS para monitorar e registrar estragos na linha de montagem, gerando relatórios em PDF com chat integrado. Backend em Supabase com sincronização em tempo real.

## 🚀 Início Rápido

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar o Supabase

Crie um arquivo `.env` na raiz do projeto:

```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

Siga as instruções em `SUPABASE_SETUP.md` para criar as tabelas e políticas.

### 3. Iniciar o Servidor

```bash
npm run dev
```

O aplicativo estará disponível em `http://localhost:5173`.

## 📋 Funcionalidades

### Linhas de Produção
- **16 Litros** | **18 Litros** | **1/4** | **Aerossol** | **Híbrido** | **Galão**

### Login e Cadastro
- Login com apelido + PIN de 4 dígitos
- Cadastro de novos usuários
- Permissões por linha (TI): usuários só acessam as linhas permitidas
- Reset de PIN (painel TI)

### Registro de Estragos (`/refugo`)
- Formulário com etapas específicas por linha
- Registros em tempo real (Realtime)
- Chat integrado por linha
- Divergências com status pendente/resolvido
- Geração de PDF com upload automático
- Manual de montagem de paletes (por linha)

### Almoxarifado (`/almoxarifado`) — Linha Híbrido
- Bipagem de código (câmera no celular, maquininha no PC)
- Cadastro de lotes e caixas
- Etiquetas ZPL para impressora Zebra
- Ramificação de lotes

### Painel Admin (`/admin`)
- Dashboard com resumos
- Relatórios PDF (upload, visualização, limpeza de duplicados)
- Backups e exportação de dados
- Gráficos e estatísticas

### Painel Moderador (`/moderador`)
- Central de missões (divergências pendentes)
- Autenticação por senha

### Painel TI (`/ti`)
- Reset de PIN (buscar usuário, gerar PIN temporário)
- Permissões de usuário (definir linhas permitidas por usuário)

## 🛠 Tecnologias

- **React 18** + **Vite**
- **React Router DOM**
- **Tailwind CSS** + **shadcn/ui** (Radix UI)
- **Supabase** (Auth, Database, Realtime, Storage)
- **jsPDF** — Geração de PDFs
- **bcryptjs** — Hash de PIN
- **html5-qrcode** — Leitura de Data Matrix (celular)
- **Lucide React** — Ícones

## 📁 Estrutura do Projeto

```
Relate/
├── App/
│   └── app.jsx              # Rotas
├── src/
│   ├── components/ui/       # Componentes shadcn/ui
│   ├── lib/
│   │   ├── supabase.js      # Cliente Supabase
│   │   ├── relatoriosUtils.js
│   │   └── storageWithExpiry.js
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Cadastro.jsx
│   │   ├── RefugoForm.jsx
│   │   ├── AlmoxarifadoPage.jsx
│   │   ├── AdminPanel.jsx
│   │   ├── AdminBackups.jsx
│   │   ├── AdminGraphs.jsx
│   │   ├── ModeradorPanel.jsx
│   │   ├── TiPanel.jsx
│   │   └── ResetPin.jsx
│   └── imagem/
├── SUPABASE_SETUP.md        # Configuração do banco
├── VERCEL_SETUP.md          # Deploy na Vercel
└── package.json
```

## 📝 Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run preview` | Preview do build |
| `npm run lint` | Linter |

## 📚 Documentação Adicional

- **SUPABASE_SETUP.md** — Criação de tabelas, RLS e políticas
- **VERCEL_SETUP.md** — Configuração de deploy

## 📄 Licença

Este software é licenciado, não vendido. Propriedade de Rafael Costa Dos Santos. Uso restrito à empresa licenciada. Veja o arquivo [LICENSE](LICENSE) para os termos completos.
