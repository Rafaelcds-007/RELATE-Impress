# Controle de Estragos - Sistema de Monitoramento de Linha de Montagem

Sistema completo desenvolvido com React, shadcn/ui e Tailwind CSS para monitorar e registrar estragos na linha de montagem, gerando relatórios em PDF com chat integrado.

## 🚀 Passo a Passo para Começar

### 1. Instalar Dependências

```bash
npm install
```

### 2. Iniciar o Servidor de Desenvolvimento

```bash
npm run dev
```

O aplicativo estará disponível em `http://localhost:5173`

## 📋 Funcionalidades Implementadas

### ✅ Tela Inicial (Landing Page)
- **Localização**: `/`
- **Propósito**: Explica o motivo da aplicação existir
- **Características**:
  - Design moderno com gradientes e cards
  - Exibição clara dos benefícios do sistema
  - Seção explicando por que o sistema existe
  - Botão de acesso ao sistema

### ✅ Tela de Login/Seleção de Linha
- **Localização**: `/login`
- **Propósito**: Selecionar a linha de montagem para monitorar
- **Características**:
  - Cards interativos para cada linha de montagem
  - 5 linhas disponíveis:
    - 16 Litros
    - 18 Litros
    - 1/4
    - Aerossol
    - Híbrido
  - Interface intuitiva com ícones e descrições

### ✅ Formulário de Relatório
- **Localização**: `/refugo?linha=NOME_DA_LINHA`
- **Funcionalidades**:

#### 📝 Preenchimento do Relatório
- Campo para selecionar a etapa (Máquina de Solda, Recravadeira, Final de Linha, Pestanha, Tesoura)
- Campo de número do estrago
- Campo de observação
- Validação de campos obrigatórios
- Lista de registros adicionados

#### 💬 Chat Integrado
- Botão de chat no header com contador de mensagens
- Interface de chat completa com:
  - Scroll área para visualizar histórico
  - Envio de mensagens em tempo real
  - Respostas automáticas do sistema
  - Timestamps nas mensagens
  - Design diferenciado para mensagens do usuário e do sistema

#### 📄 Geração de PDF
- Botão "Gerar PDF" que aparece quando há registros
- Relatório em PDF inclui:
  - Título e linha de montagem
  - Data/hora do relatório
  - Todos os registros adicionados com:
    - Etapa onde ocorreu o estrago
    - Número do estrago
    - Observações
    - Data e hora do registro
  - Numeração de páginas
  - Download automático do arquivo

#### 📊 Visualização dos Registros
- Lista em tempo real de todos os registros adicionados
- Badges para identificar a etapa
- Cards com informações completas
- Contador de registros no botão de PDF

## 🎨 Tecnologias Utilizadas

- **React 18** - Biblioteca JavaScript para interfaces
- **React Router DOM** - Roteamento
- **Tailwind CSS** - Estilização utilitária
- **shadcn/ui** - Componentes UI modernos:
  - Button
  - Card
  - Input
  - Label
  - Select
  - Dialog (para chat)
  - Badge
  - Separator
  - Scroll Area
- **jsPDF** - Geração de PDFs
- **Lucide React** - Ícones
- **Vite** - Build tool e dev server

## 📁 Estrutura do Projeto

```
explore/
├── App/
│   └── app.jsx              # Configuração de rotas
├── src/
│   ├── components/
│   │   └── ui/              # Componentes shadcn/ui
│   │       ├── button.jsx
│   │       ├── card.jsx
│   │       ├── input.jsx
│   │       ├── label.jsx
│   │       ├── select.jsx
│   │       ├── dialog.jsx
│   │       ├── badge.jsx
│   │       ├── separator.jsx
│   │       └── scroll-area.jsx
│   ├── lib/
│   │   └── utils.js         # Funções utilitárias (cn)
│   ├── pages/
│   │   ├── Home.jsx         # Tela inicial
│   │   ├── Login.jsx        # Seleção de linha
│   │   └── RefugoForm.jsx   # Formulário de relatório
│   ├── index.css            # Estilos globais Tailwind
│   └── main.jsx             # Entry point
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── postcss.config.js
```

## 🎯 Como Funciona o Fluxo Completo

1. **Tela Inicial** (`/`)
   - Usuário visualiza o propósito da aplicação
   - Clica em "Começar Agora" ou "Acessar o Sistema"

2. **Seleção de Linha** (`/login`)
   - Usuário escolhe a linha de montagem que deseja monitorar
   - Clica no card da linha desejada

3. **Registro de Estragos** (`/refugo?linha=NOME`)
   - Usuário preenche o formulário:
     - Seleciona a etapa
     - Informa o número do estrago
     - Adiciona observações
   - Clica em "Registrar Estrago"
   - O registro aparece na lista abaixo
   - Pode adicionar múltiplos registros

4. **Comunicação via Chat**
   - Usuário abre o chat clicando no ícone de mensagem
   - Envia mensagens para comunicação com a equipe
   - Recebe respostas automáticas do sistema

5. **Geração do PDF**
   - Após adicionar registros, clica em "Gerar PDF (X)"
   - O PDF é gerado automaticamente com todos os registros
   - O arquivo é baixado com nome: `relatorio-estragos-LINHA-DATA.pdf`

## 🔧 Configuração de Alias

O projeto está configurado com alias `@` apontando para `./src`, então:
- `@/components/ui/button` → `src/components/ui/button`
- `@/pages/Home` → `src/pages/Home`
- `@/lib/utils` → `src/lib/utils`

## 📝 Scripts Disponíveis

- `npm run dev` - Inicia o servidor de desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Preview do build de produção
- `npm run lint` - Executa o linter

## ✨ Próximos Passos Sugeridos

- [ ] Integração com backend para persistência de dados
- [ ] Autenticação de usuários
- [ ] Histórico de relatórios anteriores
- [ ] Filtros e buscas nos registros
- [ ] Gráficos e estatísticas
- [ ] Notificações em tempo real
- [ ] Upload de imagens dos estragos
- [ ] Exportação em outros formatos (Excel, CSV)

## 📄 Licença

Este projeto foi desenvolvido para controle interno de estragos em linha de montagem.

