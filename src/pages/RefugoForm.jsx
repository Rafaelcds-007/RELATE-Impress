import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { removerPDFsDuplicadosAntigos } from "@/lib/relatoriosUtils";
import { saveWithExpiry, loadWithExpiry, remove } from "@/lib/storageWithExpiry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Factory, ArrowLeft, Download, MessageCircle, Send, X, Trash2, Info, CheckCircle2, AlertCircle, Plus, Minus, Folder, ChevronDown, ChevronRight, Check, BookOpen, Edit2, Save, Ban, History, Warehouse, Loader2, Zap, ScanLine } from "lucide-react";
import jsPDF from "jspdf";
import brasilataImage from "@/imagem/Relate.back.png";
// Imagens de embalagem removidas — usando placeholder até ter os arquivos em src/imagem
const PLACEHOLDER_IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23eee' width='200' height='200'/%3E%3Ctext fill='%23999' x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-size='12'%3ESem imagem%3C/text%3E%3C/svg%3E";
const img16Litros = PLACEHOLDER_IMG;
const img18Litros = PLACEHOLDER_IMG;
const img14 = PLACEHOLDER_IMG;
const imgAerossol = PLACEHOLDER_IMG;
const imgHibrido = PLACEHOLDER_IMG;
const imgGalao = PLACEHOLDER_IMG;
const imagem177 = PLACEHOLDER_IMG;
const imagem178 = PLACEHOLDER_IMG;
const imagem180 = PLACEHOLDER_IMG;
const imagem208 = PLACEHOLDER_IMG;
const imagem210 = PLACEHOLDER_IMG;
const imgHibrido290 = PLACEHOLDER_IMG;
const imgHibrido295 = PLACEHOLDER_IMG;
const imgHibrido300 = PLACEHOLDER_IMG;
const imgHibrido320 = PLACEHOLDER_IMG;
const imgMontagem1012 = PLACEHOLDER_IMG;
const imgMontagem1030 = PLACEHOLDER_IMG;
const imgMontagem1056 = PLACEHOLDER_IMG;
const imgMontagem996 = PLACEHOLDER_IMG;
const imgMontagem1128 = PLACEHOLDER_IMG;
const imgMontagem1162 = PLACEHOLDER_IMG;
const imgMontagem1188 = PLACEHOLDER_IMG;
const imgMontagem1320 = PLACEHOLDER_IMG;
import { useAlert } from "@/contexts/AlertContext";

export default function RefugoForm() {
  const { showAlert } = useAlert();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // ⚠️ IMPORTANTE: Decodifica a URL para converter "16%20Litros" em "16 Litros"
  const linha = decodeURIComponent(params.get("linha") || "");

  // Redireciona se linha não estiver definida
  useEffect(() => {
    if (!linha) {
      navigate("/login");
    }
  }, [linha, navigate]);

  if (!linha) {
    return null;
  }

  // Mesmas etapas para todas as linhas (PLA, ABS, TPU, PETG)
  const etapas = [
    "Modelagem",
    "Fatiamento",
    "Configuração",
    "Nivelamento",
    "Primeira Camada",
    "Extrusão",
    "Mecânica",
    "Impressão",
    "Resfriamento",
    "Pós-processo",
    "Material",
  ];

  // Converte valor do campo numero (aceita vírgula ou ponto como decimal) para número
  const parseNumero = (v) => parseFloat(String(v || "").replace(",", ".")) || 0;
  // Formata número para exibição com vírgula como decimal (pt-BR) e sem separador de milhares
  const formatNumeroBr = (n) => (Number(n) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 10, useGrouping: false });

  const [form, setForm] = useState({
    etapa: etapas[0],
    numero: "",
    rotuloLata: "",
    observacao: "",
  });

  const [chatMessages, setChatMessages] = useState([]);
  const [historicoChatDialogOpen, setHistoricoChatDialogOpen] = useState(false);
  const [historicoMensagens, setHistoricoMensagens] = useState([]);

  const [chatInput, setChatInput] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [divergenciaInput, setDivergenciaInput] = useState("");
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editingMessageText, setEditingMessageText] = useState("");
  const [divergencias, setDivergencias] = useState([]);
  const [registros, setRegistros] = useState([]);
  const [newMessageCount, setNewMessageCount] = useState(0);
  const [lastReadMessageId, setLastReadMessageId] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const userName = localStorage.getItem("userName") || "Operador";
  const messagesEndRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const [rotulosSalvos, setRotulosSalvos] = useState([]);
  const [rotulosFiltrados, setRotulosFiltrados] = useState([]); // Rótulos filtrados via ilike no backend
  const [rotulosLoading, setRotulosLoading] = useState(false); // Estado de loading para busca
  const [rotuloDropdownOpen, setRotuloDropdownOpen] = useState(false);
  const [novoRotuloInput, setNovoRotuloInput] = useState("");
  const rotuloInputRef = useRef(null);
  const rotuloDropdownRef = useRef(null);
  const [pastasAbertas, setPastasAbertas] = useState(new Set());
  const [linhasPodeRefugar, setLinhasPodeRefugar] = useState(null); // null = carregando/permite todos; [] = nenhuma; [...] = específicas
  const [modoFlash, setModoFlash] = useState(false);
  const etapasFlash = [
    "RF recravadeira anel amassamento",
    "RF recravadeira fundo amassamento",
    "orelha amassamento",
    "orelha torta",
    "orelha vazamento",
    "alça amassamento",
    "falha na expanção",
  ];
  const [flashRotulo, setFlashRotulo] = useState("");
  const [rotuloFlashDropdownOpen, setRotuloFlashDropdownOpen] = useState(false);
  const flashRotuloInputRef = useRef(null);
  const flashRotuloDropdownRef = useRef(null);
  const [observacoesSalvas, setObservacoesSalvas] = useState([]);
  const [observacoesFiltradas, setObservacoesFiltradas] = useState([]);
  const [observacoesLoading, setObservacoesLoading] = useState(false);
  const [observacaoDropdownOpen, setObservacaoDropdownOpen] = useState(false);
  const observacaoInputRef = useRef(null);
  const observacaoDropdownRef = useRef(null);
  const [flashMarcas, setFlashMarcas] = useState(() =>
    Object.fromEntries(etapasFlash.map((e) => [e, 0]))
  );
  const [bipagem16LTipo, setBipagem16LTipo] = useState("Anel");
  const [bipagem16LCodigo, setBipagem16LCodigo] = useState("");
  const [bipagem16LLoading, setBipagem16LLoading] = useState(false);
  const bipagem16LInputRef = useRef(null);

  // Função para gerar cor única baseada no nome do usuário
  function getUserColor(senderName) {
    const colors = [
      "bg-blue-500",
      "bg-blue-500",
      "bg-purple-500",
      "bg-pink-500",
      "bg-indigo-500",
      "bg-violet-500",
      "bg-red-500",
      "bg-teal-500",
      "bg-orange-500",
      "bg-cyan-500",
    ];
    let hash = 0;
    for (let i = 0; i < senderName.length; i++) {
      hash = senderName.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  // Função para obter cor de texto baseada no nome (cores específicas)
  function getOperadorColor(operadorNome) {
    if (!operadorNome) return { text: "text-gray-700", bg: "bg-gray-100" };
    
    // Cores específicas para nomes conhecidos
    if (operadorNome.toLowerCase().includes("azul") || operadorNome === "Azul") {
      return { text: "text-blue-700", bg: "bg-blue-100" };
    }
    
    // Para outros nomes, usa a função getUserColor mas converte para cores de texto/fundo
    const bgColor = getUserColor(operadorNome);
    const colorMap = {
      "bg-blue-500": { text: "text-blue-700", bg: "bg-blue-100" },
      "bg-blue-500": { text: "text-blue-700", bg: "bg-blue-100" },
      "bg-purple-500": { text: "text-purple-700", bg: "bg-purple-100" },
      "bg-pink-500": { text: "text-pink-700", bg: "bg-pink-100" },
      "bg-indigo-500": { text: "text-indigo-700", bg: "bg-indigo-100" },
      "bg-violet-500": { text: "text-violet-700", bg: "bg-violet-100" },
      "bg-red-500": { text: "text-red-700", bg: "bg-red-100" },
      "bg-teal-500": { text: "text-teal-700", bg: "bg-teal-100" },
      "bg-orange-500": { text: "text-orange-700", bg: "bg-orange-100" },
      "bg-cyan-500": { text: "text-cyan-700", bg: "bg-cyan-100" },
    };
    
    return colorMap[bgColor] || { text: "text-gray-700", bg: "bg-gray-100" };
  }

  // Função para gerar inicial do nome
  function getInitials(name) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || name[0]?.toUpperCase() || "?";
  }

  // Função para formatar data/hora da mensagem
  function formatMessageDateTime(createdAt, fallbackTime) {
    if (!createdAt && !fallbackTime) {
      return new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    const messageDate = createdAt ? new Date(createdAt) : new Date();
    const now = new Date();
    
    // Compara apenas as datas (ignorando horas)
    const messageDay = new Date(messageDate.getFullYear(), messageDate.getMonth(), messageDate.getDate());
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const isToday = messageDay.getTime() === today.getTime();
    
    if (isToday) {
      // Se for hoje, mostra apenas o horário
      return createdAt 
        ? messageDate.toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : fallbackTime || messageDate.toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          });
    } else {
      // Se for de outro dia, mostra data + horário
      const dateStr = messageDate.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
      });
      const timeStr = createdAt
        ? messageDate.toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : fallbackTime || messageDate.toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          });
      
      return `${dateStr} às ${timeStr}`;
    }
  }

  // Função para solicitar notificação do navegador
  function requestNotificationPermission() {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }

  // Solicitar permissão de notificação ao montar
  useEffect(() => {
    requestNotificationPermission();
  }, []);

  // ========================================
  // SISTEMA DE RASCUNHO - Restaurar dados ao montar
  // ========================================
  useEffect(() => {
    if (!linha) return;

    const formKey = `draft-form-${linha}`;
    const registrosKey = `draft-registros-${linha}`;
    const chatKey = `draft-chat-${linha}`;
    const divergenciasKey = `draft-divergencias-${linha}`;

    // Restaurar formulário
    const savedForm = loadWithExpiry(formKey);
    if (savedForm) {
      console.log("📋 Restaurando formulário salvo:", savedForm);
      // Garante que a etapa está na lista da linha atual (ex.: Híbrido tem lista própria)
      const etapaValida = savedForm.etapa && etapas.includes(savedForm.etapa) ? savedForm.etapa : etapas[0];
      setForm({
        etapa: etapaValida,
        numero: savedForm.numero || "",
        rotuloLata: savedForm.rotuloLata || "",
        observacao: savedForm.observacao || "",
      });
    }

    // Carregar registros do localStorage (fallback quando não há Supabase)
    // Os registros do Supabase serão carregados em outro useEffect após autenticação
    if (!supabase) {
      const savedRegistros = loadWithExpiry(registrosKey);
      if (savedRegistros && Array.isArray(savedRegistros)) {
        console.log(`📋 Restaurando ${savedRegistros.length} registro(s) do localStorage`);
        setRegistros(savedRegistros);
      }
    }

    // Restaurar texto do chat (draft)
    const savedChatInput = loadWithExpiry(chatKey);
    if (savedChatInput) {
      console.log("💬 Restaurando texto do chat salvo:", savedChatInput);
      setChatInput(savedChatInput);
    }

    // Restaurar rascunho do modo Flash (Galão)
    if (linha === "Galão") {
      const flashKey = `draft-flash-${linha}`;
      const savedFlash = loadWithExpiry(flashKey);
      if (savedFlash) {
        if (savedFlash.rotulo != null) setFlashRotulo(savedFlash.rotulo);
        if (savedFlash.marcas && typeof savedFlash.marcas === "object") {
          const base = Object.fromEntries(etapasFlash.map((e) => [e, 0]));
          const merged = { ...base };
          for (const k of etapasFlash) {
            if (savedFlash.marcas[k] != null && savedFlash.marcas[k] > 0) {
              merged[k] = savedFlash.marcas[k];
            }
          }
          setFlashMarcas(merged);
        }
      }
    }

    // NÃO restaurar divergências do localStorage quando Supabase está disponível
    // localStorage só é usado como fallback offline (nunca como fonte principal)

    // Rótulos são sempre carregados do backend via useEffect
    // Não usar mais localStorage para rótulos
  }, [linha]);

  // ========================================
  // CARREGAR REGISTROS DO SUPABASE após autenticação
  // ========================================
  useEffect(() => {
    if (!linha || !supabase || !isAuthenticated) {
      return;
    }

    async function loadRegistros() {
      try {
        const { data, error } = await supabase
          .from("registros")
          .select("*")
          .eq("linha", linha)
          .order("created_at", { ascending: true });

        if (error) {
          console.error("Erro ao carregar registros do Supabase:", error);
          // Fallback: tenta carregar do localStorage
          const registrosKey = `draft-registros-${linha}`;
          const savedRegistros = loadWithExpiry(registrosKey);
          if (savedRegistros && Array.isArray(savedRegistros)) {
            console.log(`📋 Restaurando ${savedRegistros.length} registro(s) do localStorage (fallback)`);
            setRegistros(savedRegistros);
          }
          return;
        }

        if (data && data.length > 0) {
          // Converte do formato do banco (rotulo_lata) para o formato local (rotuloLata)
          const registrosFormatados = data.map((reg) => ({
            id: reg.id,
            linha: reg.linha,
            etapa: reg.etapa,
            numero: reg.numero,
            rotuloLata: reg.rotulo_lata || "",
            observacao: reg.observacao,
            data: reg.data,
            operador: reg.operador || "Operador",
            refugado: reg.refugado || false,
          }));
          console.log(`📋 Carregados ${registrosFormatados.length} registro(s) do Supabase`);
          setRegistros(registrosFormatados);
        }
      } catch (err) {
        console.error("Erro ao carregar registros:", err);
        // Fallback: tenta carregar do localStorage
        const registrosKey = `draft-registros-${linha}`;
        const savedRegistros = loadWithExpiry(registrosKey);
        if (savedRegistros && Array.isArray(savedRegistros)) {
          console.log(`📋 Restaurando ${savedRegistros.length} registro(s) do localStorage (fallback)`);
          setRegistros(savedRegistros);
        }
      }
    }

    loadRegistros();
  }, [linha, isAuthenticated]);

  // Carregar permissão Refugar do perfil do usuário (apelido = userName)
  useEffect(() => {
    if (!supabase || !isAuthenticated || !userName || userName === "Operador") {
      setLinhasPodeRefugar(null);
      return;
    }
    async function carregarPermissaoRefugar() {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("linhas_pode_refugar")
          .eq("apelido", userName)
          .maybeSingle();
        if (error || !data) {
          setLinhasPodeRefugar(null); // mantém compatibilidade: permite todos
          return;
        }
        const arr = data.linhas_pode_refugar;
        // null/undefined = nunca configurado, permite todos (retrocompat)
        setLinhasPodeRefugar(arr == null ? null : Array.isArray(arr) ? arr : []);
      } catch {
        setLinhasPodeRefugar(null);
      }
    }
    carregarPermissaoRefugar();
  }, [supabase, isAuthenticated, userName]);

  // ========================================
  // CARREGAR RÓTULOS DO SUPABASE (sempre do backend)
  // ========================================
  useEffect(() => {
    if (!linha || !supabase || !isAuthenticated) {
      return;
    }

    async function loadRotulos() {
      try {
        // ⚠️ DEBUG: Loga o valor da linha para verificar
        console.log(`🔄 Carregando rótulos para linha: "${linha}"`);
        console.log(`🔍 Linha codificada: ${encodeURIComponent(linha)}`);
        console.log(`🔍 Tipo da linha: ${typeof linha}, Tamanho: ${linha.length}`);
        
        const { data, error } = await supabase
          .from("rotulos")
          .select("id, nome, linha")
          .eq("linha", linha)
          .order("nome", { ascending: true });

        if (error) {
          console.error("❌ Erro ao carregar rótulos do Supabase:", error);
          console.error("Detalhes:", { message: error.message, code: error.code });
          setRotulosSalvos([]);
          return;
        }

        console.log(`📦 Dados recebidos do Supabase:`, data);

        if (data && data.length > 0) {
          // Extrai apenas os nomes dos rótulos
          const rotulosNomes = data.map((r) => r.nome);
          console.log(`✅ Carregados ${rotulosNomes.length} rótulo(s) do Supabase:`, rotulosNomes);
          setRotulosSalvos(rotulosNomes);
          // Inicializa rotulosFiltrados com todos os rótulos
          setRotulosFiltrados(rotulosNomes);
        } else {
          console.log("⚠️ Nenhum rótulo encontrado no Supabase para esta linha");
          setRotulosSalvos([]);
          setRotulosFiltrados([]);
        }
      } catch (err) {
        console.error("❌ Erro inesperado ao carregar rótulos:", err);
        setRotulosSalvos([]);
      }
    }

    loadRotulos();
  }, [linha, supabase, isAuthenticated]);

  // ========================================
  // CARREGAR OBSERVAÇÕES SALVAS (gaveta)
  // ========================================
  useEffect(() => {
    if (!linha || !supabase || !isAuthenticated) return;

    async function loadObservacoes() {
      try {
        const { data, error } = await supabase
          .from("observacoes")
          .select("id, nome, linha")
          .eq("linha", linha)
          .order("nome", { ascending: true });

        if (error) {
          console.error("Erro ao carregar observações do Supabase:", error);
          setObservacoesSalvas([]);
          return;
        }

        if (data && data.length > 0) {
          const nomes = data.map((r) => r.nome);
          setObservacoesSalvas(nomes);
          setObservacoesFiltradas(nomes);
        } else {
          setObservacoesSalvas([]);
          setObservacoesFiltradas([]);
        }
      } catch (err) {
        console.error("Erro ao carregar observações:", err);
        setObservacoesSalvas([]);
      }
    }

    loadObservacoes();
  }, [linha, supabase, isAuthenticated]);

  // ========================================
  // BUSCAR OBSERVAÇÕES COM ILIKE (conforme o usuário digita)
  // ========================================
  useEffect(() => {
    if (!linha || !supabase || !isAuthenticated) {
      setObservacoesFiltradas([]);
      setObservacoesLoading(false);
      return;
    }

    const textoDigitado = form.observacao?.trim() || "";

    if (!textoDigitado) {
      setObservacoesFiltradas(observacoesSalvas);
      setObservacoesLoading(false);
      return;
    }

    setObservacoesLoading(true);
    const timeoutId = setTimeout(async () => {
      try {
        const { data, error } = await supabase
          .from("observacoes")
          .select("id, nome")
          .eq("linha", linha)
          .ilike("nome", `%${textoDigitado}%`)
          .order("created_at", { ascending: false });

        if (error) {
          setObservacoesFiltradas([]);
          setObservacoesLoading(false);
          return;
        }

        if (data && data.length > 0) {
          setObservacoesFiltradas(data.map((r) => r.nome));
        } else {
          setObservacoesFiltradas([]);
        }
        setObservacoesLoading(false);
      } catch (err) {
        setObservacoesFiltradas([]);
        setObservacoesLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      setObservacoesLoading(false);
    };
  }, [form.observacao, linha, supabase, isAuthenticated, observacoesSalvas]);

  // ========================================
  // BUSCAR RÓTULOS NO BACKEND COM ILIKE (conforme o usuário digita)
  // ========================================
  useEffect(() => {
    if (!linha || !supabase || !isAuthenticated) {
      setRotulosFiltrados([]);
      setRotulosLoading(false);
      return;
    }

    const textoDigitado = (modoFlash ? flashRotulo : form.rotuloLata)?.trim() || "";

    // Se o campo estiver vazio, mostra todos os rótulos salvos
    if (!textoDigitado) {
      setRotulosFiltrados(rotulosSalvos);
      setRotulosLoading(false);
      return;
    }

    // ⚠️ IMPORTANTE: Ativa loading ANTES do debounce para não mostrar "não encontrado" prematuramente
    setRotulosLoading(true);
    // Não limpa rotulosFiltrados aqui para manter os resultados anteriores visíveis durante a busca

    // Debounce para não fazer muitas queries
    const timeoutId = setTimeout(async () => {
      try {
        console.log(`🔍 Buscando rótulos com ilike para linha: "${linha}", texto: "${textoDigitado}"`);
        
        // ⚠️ QUERY CORRETA: usa ilike para busca parcial
        const { data, error } = await supabase
          .from("rotulos")
          .select("id, nome")
          .eq("linha", linha) // Linha tem que ser EXATAMENTE igual (já decodificada)
          .ilike("nome", `%${textoDigitado}%`) // Permite busca parcial (b, su, massa) com %${texto}%
          .order("created_at", { ascending: false });

        if (error) {
          console.error("❌ Erro ao buscar rótulos com ilike:", error);
          setRotulosFiltrados([]);
          setRotulosLoading(false);
          return;
        }

        if (data && data.length > 0) {
          const rotulosNomes = data.map((r) => r.nome);
          console.log(`✅ Encontrados ${rotulosNomes.length} rótulo(s) com ilike:`, rotulosNomes);
          setRotulosFiltrados(rotulosNomes);
        } else {
          console.log(`⚠️ Nenhum rótulo encontrado com ilike para "${textoDigitado}"`);
          setRotulosFiltrados([]);
        }
        setRotulosLoading(false);
      } catch (err) {
        console.error("❌ Erro inesperado ao buscar rótulos com ilike:", err);
        setRotulosFiltrados([]);
        setRotulosLoading(false);
      }
    }, 300); // Aguarda 300ms após parar de digitar

    return () => {
      clearTimeout(timeoutId);
      // Se o componente desmontar ou o texto mudar antes do timeout, cancela o loading
      setRotulosLoading(false);
    };
  }, [form.rotuloLata, flashRotulo, modoFlash, linha, supabase, isAuthenticated, rotulosSalvos]);

  // ========================================
  // CARREGAR DIVERGÊNCIAS DO SUPABASE (fonte única de verdade)
  // ========================================
  useEffect(() => {
    if (!linha || !supabase) return;

    async function loadDivergencias() {
      // Aguarda sessão existir
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.warn("⚠️ Sessão não encontrada, aguardando autenticação...");
        return;
      }

      try {
        const { data, error } = await supabase
          .from("divergencias")
          .select("*")
          .eq("linha", linha)
          .eq("status", "pendente")
          .order("created_at", { ascending: true });

        if (error) {
          console.error("❌ Erro ao carregar divergências do Supabase:", error);
          // Fallback apenas se Supabase não estiver disponível (erro de rede)
          // NÃO restaura do localStorage se Supabase estiver configurado
          return;
        }

        // Converte do formato do banco para o formato local
        const divergenciasFormatadas = (data || []).map((div) => ({
          id: div.id,
          texto: div.texto,
          status: div.status,
          data: div.data,
          responsavel: div.responsavel,
          dataResolucao: div.data_resolucao || null,
        }));

        console.log(`✅ Carregadas ${divergenciasFormatadas.length} divergência(s) do Supabase (fonte única de verdade)`);
        setDivergencias(divergenciasFormatadas);
      } catch (err) {
        console.error("❌ Erro inesperado ao carregar divergências:", err);
      }
    }

    loadDivergencias();
  }, [linha, supabase]);

  // ========================================
  // SISTEMA DE RASCUNHO - Salvar formulário automaticamente
  // ========================================
  useEffect(() => {
    if (!linha) return;
    
    const formKey = `draft-form-${linha}`;
    
    // Salva o formulário sempre que ele mudar
    // Usa debounce para não salvar a cada tecla digitada
    const timeoutId = setTimeout(() => {
      // Só salva se houver conteúdo
      if (form.numero || form.observacao || form.rotuloLata) {
        saveWithExpiry(formKey, form);
      } else {
        // Se o formulário estiver vazio, remove o rascunho
        remove(formKey);
      }
    }, 500); // Aguarda 500ms após a última mudança

    return () => clearTimeout(timeoutId);
  }, [form, linha]);

  // ========================================
  // SISTEMA DE RASCUNHO - Salvar registros automaticamente
  // ========================================
  useEffect(() => {
    if (!linha) return;
    
    const registrosKey = `draft-registros-${linha}`;
    
    // Salva os registros sempre que mudarem
    if (registros.length > 0) {
      saveWithExpiry(registrosKey, registros);
    } else {
      // Se não houver registros, remove o rascunho
      remove(registrosKey);
    }
  }, [registros, linha]);

  // ========================================
  // SISTEMA DE RASCUNHO - Salvar Flash (Galão) automaticamente
  // ========================================
  useEffect(() => {
    if (linha !== "Galão") return;
    const flashKey = `draft-flash-${linha}`;
    const temConteudo = flashRotulo?.trim() || Object.values(flashMarcas).some((v) => v > 0);
    if (temConteudo) {
      saveWithExpiry(flashKey, {
        rotulo: flashRotulo,
        marcas: flashMarcas,
      });
    } else {
      remove(flashKey);
    }
  }, [flashRotulo, flashMarcas, linha]);

  // ========================================
  // SISTEMA DE RASCUNHO - Salvar texto do chat automaticamente
  // ========================================
  useEffect(() => {
    if (!linha) return;
    
    const chatKey = `draft-chat-${linha}`;
    
    // Salva o texto digitado no chat (draft)
    // Usa debounce para não salvar a cada tecla
    const timeoutId = setTimeout(() => {
      if (chatInput.trim()) {
        saveWithExpiry(chatKey, chatInput);
      } else {
        // Se o input estiver vazio, remove o rascunho
        remove(chatKey);
      }
    }, 300); // Aguarda 300ms após a última tecla

    return () => clearTimeout(timeoutId);
  }, [chatInput, linha]);

  // ========================================
  // NÃO salvar divergências automaticamente no localStorage
  // Supabase é a fonte única de verdade
  // localStorage só seria usado como fallback offline (não implementado)
  // ========================================

  // Autenticação anônima obrigatória antes de usar Supabase
  useEffect(() => {
    async function authenticateUser() {
      if (!supabase) {
        console.warn("Supabase não configurado");
        return;
      }

      try {
        // Verifica se já está autenticado
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          console.log("✅ Usuário já autenticado:", session.user.id);
          setIsAuthenticated(true);
          return;
        }

        // Se não está autenticado, faz signIn anônimo
        console.log("🔐 Autenticando usuário anonimamente...");
        const { data, error } = await supabase.auth.signInAnonymously();

        if (error) {
          console.error("❌ Erro ao autenticar:", error);
          showAlert(`Erro de autenticação: ${error.message}. Verifique a configuração do Supabase.`);
          return;
        }

        if (data?.user) {
          console.log("✅ Autenticação anônima bem-sucedida:", data.user.id);
          setIsAuthenticated(true);
        }
      } catch (err) {
        console.error("❌ Erro inesperado na autenticação:", err);
        showAlert(`Erro ao autenticar: ${err.message}`);
      }
    }

    authenticateUser();
  }, []);

  useEffect(() => {
    // Verifica se linha existe, Supabase está configurado E usuário está autenticado
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    
    console.log("Configurando chat para linha:", linha);
    console.log("Supabase URL:", supabaseUrl ? "Configurado" : "Não configurado");
    console.log("Supabase client:", supabase ? "Disponível" : "Indisponível");
    console.log("Usuário autenticado:", isAuthenticated);
    
    if (!linha || !supabaseUrl || !supabase) {
      console.warn("Chat não configurado: linha, URL ou cliente Supabase ausente");
      return;
    }

    if (!isAuthenticated) {
      console.warn("⚠️ Aguardando autenticação antes de configurar chat...");
      return;
    }

    // Carregar mensagens ao abrir
    async function loadMessages() {
      try {
        console.log("Carregando mensagens para linha:", linha);
        const { data, error } = await supabase
          .from("messages")
          .select("*")
          .eq("linha", linha)
          .order("created_at", { ascending: true });
        
        if (error) {
          console.error("Erro ao carregar mensagens:", error);
          console.error("Detalhes do erro:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code
          });
          return;
        }
        
        const messages = data || [];
        console.log(`Mensagens carregadas: ${messages.length}`, messages);
        setChatMessages(messages);
        // Marcar última mensagem como lida se o chat estiver aberto
        if (messages.length > 0) {
          setLastReadMessageId(messages[messages.length - 1].id);
          setNewMessageCount(0);
        }
      } catch (error) {
        console.error("Erro ao carregar mensagens:", error);
      }
    }
    loadMessages();

    // Realtime listener
    if (!linha) return;

    const channel = supabase
      .channel(`messages-${linha}`, {
        config: {
          broadcast: { self: false }
        }
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `linha=eq.${linha}`,
        },
        (payload) => {
          console.log("💬 Mensagem recebida via Realtime:", payload.new);
          const newMessage = payload.new;
          const isOwnMessage = newMessage.sender === userName;
          
          // Evita duplicação verificando se a mensagem já existe
          setChatMessages((prev) => {
            const exists = prev.some((msg) => msg.id === payload.new.id);
            if (exists) {
              console.log("⚠️ Mensagem já existe, ignorando duplicata");
              return prev;
            }
            
            console.log("✅ Adicionando nova mensagem ao chat");
            
            // Se não for mensagem própria, adicionar notificação (chat sempre aberto agora)
            if (!isOwnMessage) {
              setNewMessageCount((prev) => prev + 1);
              
              // Notificação do navegador
              if ("Notification" in window && Notification.permission === "granted") {
                new Notification(`Nova mensagem de ${newMessage.sender}`, {
                  body: newMessage.message,
                  icon: "/favicon.ico",
                  tag: `chat-${linha}`,
                });
              }
            }
            
            // Chat sempre aberto, então sempre marca como lida
            setLastReadMessageId(newMessage.id);
            setNewMessageCount(0);
            
            return [...prev, newMessage];
          });
          
          // Scroll automático quando nova mensagem chega
          setTimeout(() => scrollToBottom(), 100);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `linha=eq.${linha}`,
        },
        (payload) => {
          console.log("✏️ Mensagem editada via Realtime:", payload.new);
          const updatedMessage = payload.new;
          
          // Atualiza a mensagem na lista
          setChatMessages((prev) =>
            prev.map((msg) =>
              msg.id === updatedMessage.id ? updatedMessage : msg
            )
          );
        }
      )
      .subscribe((status) => {
        console.log("📡 Status da subscription de mensagens:", status);
        if (status === "SUBSCRIBED") {
          console.log("✅ Canal de mensagens subscrito com sucesso");
        } else if (status === "CHANNEL_ERROR") {
          console.error("❌ Erro ao subscrever canal de mensagens");
        }
      });

    return () => {
      console.log("🔌 Removendo canal de mensagens");
      supabase.removeChannel(channel);
    };
  }, [linha, userName, isAuthenticated]);

  // ========================================
  // REALTIME - Sincronização de Registros entre dispositivos
  // ========================================
  useEffect(() => {
    if (!supabase || !isAuthenticated || !linha) {
      return;
    }

    console.log("🔄 Configurando Realtime para registros");

    const channel = supabase
      .channel(`registros-realtime-${linha}`, {
        config: {
          broadcast: { self: false }
        }
      })
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "registros",
          filter: `linha=eq.${linha}`,
        },
        (payload) => {
          console.log("📝 Novo registro recebido via Realtime:", payload.new);
          const novoRegistro = payload.new;
          
          // Filtra apenas registros da linha atual (dupla verificação)
          if (novoRegistro.linha !== linha) {
            console.log(`⚠️ Ignorando registro de outra linha: ${novoRegistro.linha} (atual: ${linha})`);
            return;
          }
          
          // Converte do formato do banco para o formato local
          const registroFormatado = {
            id: novoRegistro.id,
            linha: novoRegistro.linha,
            etapa: novoRegistro.etapa,
            numero: novoRegistro.numero,
            rotuloLata: novoRegistro.rotulo_lata || "",
            observacao: novoRegistro.observacao,
            data: novoRegistro.data,
            operador: novoRegistro.operador || "Operador",
            refugado: novoRegistro.refugado || false,
          };

          // Adiciona o novo registro (evita duplicação)
          setRegistros((prev) => {
            const exists = prev.some((reg) => reg.id === registroFormatado.id);
            if (exists) {
              console.log("⚠️ Registro já existe, ignorando duplicata");
              return prev;
            }
            
            console.log("✅ Adicionando novo registro via Realtime");
            
            // Abrir automaticamente a pasta do rótulo quando um novo registro é recebido via Realtime
            const rotulo = registroFormatado.rotuloLata || "Sem Rótulo";
            setPastasAbertas((prevPastas) => {
              const novasPastas = new Set(prevPastas);
              novasPastas.add(rotulo);
              return novasPastas;
            });
            return [...prev, registroFormatado];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "registros",
          filter: `linha=eq.${linha}`,
        },
        (payload) => {
          console.log("🗑️ Registro deletado via Realtime:", payload.old);
          const registroDeletado = payload.old;
          
          // Filtra apenas registros da linha atual (dupla verificação)
          if (registroDeletado.linha !== linha) {
            console.log(`⚠️ Ignorando deleção de registro de outra linha: ${registroDeletado.linha} (atual: ${linha})`);
            return;
          }
          
          // Remove o registro da lista local
          setRegistros((prev) => {
            const filtered = prev.filter((reg) => reg.id !== registroDeletado.id);
            console.log(`✅ Registro removido via Realtime. Restam ${filtered.length} registro(s)`);
            return filtered;
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "registros",
          filter: `linha=eq.${linha}`,
        },
        (payload) => {
          console.log("🔄 Registro atualizado via Realtime:", payload.new);
          const registroAtualizado = payload.new;
          
          // Filtra apenas registros da linha atual (dupla verificação)
          if (registroAtualizado.linha !== linha) {
            console.log(`⚠️ Ignorando atualização de registro de outra linha: ${registroAtualizado.linha} (atual: ${linha})`);
            return;
          }
          
          // Atualiza o registro na lista local
          setRegistros((prev) => {
            return prev.map((reg) => {
              if (reg.id === registroAtualizado.id) {
                return {
                  ...reg,
                  etapa: registroAtualizado.etapa,
                  numero: registroAtualizado.numero,
                  rotuloLata: registroAtualizado.rotulo_lata || "",
                  observacao: registroAtualizado.observacao,
                  data: registroAtualizado.data,
                  operador: registroAtualizado.operador || "Operador",
                  refugado: registroAtualizado.refugado || false,
                };
              }
              return reg;
            });
          });
        }
      )
      .subscribe((status) => {
        console.log("📡 Status da subscription de registros:", status);
        if (status === "SUBSCRIBED") {
          console.log("✅ Canal de registros subscrito com sucesso");
        } else if (status === "CHANNEL_ERROR") {
          console.error("❌ Erro ao subscrever canal de registros");
        }
      });

    return () => {
      console.log("🔌 Removendo canal de registros");
      supabase.removeChannel(channel);
    };
  }, [supabase, isAuthenticated, linha]);

  // ========================================
  // REALTIME - Sincronização de Divergências entre dispositivos
  // ========================================
  useEffect(() => {
    if (!supabase || !linha) {
      return;
    }

    console.log("🔄 Configurando Realtime para divergências");

    // Verifica sessão antes de configurar o listener
    let channel = null;
    let isMounted = true;

    async function setupChannel() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          console.warn("⚠️ Sessão não encontrada, Realtime de divergências não será configurado");
          return;
        }

        if (!isMounted) return;

        channel = supabase
          .channel(`divergencias-realtime-${linha}`, {
            config: {
              broadcast: { self: false }
            }
          })
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "divergencias",
              filter: `linha=eq.${linha}`,
            },
            (payload) => {
              console.log("⚠️ Nova divergência recebida via Realtime:", payload.new);
              const novaDivergencia = payload.new;
              
              // Filtra apenas divergências da linha atual e pendentes (dupla verificação)
              if (novaDivergencia.linha !== linha || novaDivergencia.status !== "pendente") {
                console.log(`⚠️ Ignorando divergência: linha=${novaDivergencia.linha}, status=${novaDivergencia.status}`);
                return;
              }
              
              // Converte do formato do banco para o formato local
              const divergenciaFormatada = {
                id: novaDivergencia.id,
                texto: novaDivergencia.texto,
                status: novaDivergencia.status,
                data: novaDivergencia.data,
                responsavel: novaDivergencia.responsavel,
                dataResolucao: novaDivergencia.data_resolucao || null,
              };

              // Adiciona a nova divergência (evita duplicação e remove temporárias)
              setDivergencias((prev) => {
                const exists = prev.some((div) => div.id === divergenciaFormatada.id);
                if (exists) {
                  console.log("⚠️ Divergência já existe, ignorando duplicata");
                  return prev;
                }
                
                console.log("✅ Adicionando nova divergência via Realtime");
                
                // Remove divergência local temporária se existir (mesmo texto, responsável, data e status pendente)
                const filtered = prev.filter((div) => {
                  // Se for ID temporário (número grande) e tiver mesmo conteúdo, remove
                  if (typeof div.id === 'number' && div.id > 1000000000000) {
                    if (div.texto === divergenciaFormatada.texto &&
                        div.responsavel === divergenciaFormatada.responsavel &&
                        div.data === divergenciaFormatada.data &&
                        div.status === "pendente") {
                      console.log("🔄 Removendo divergência local temporária, usando versão do banco");
                      return false;
                    }
                  }
                  return true;
                });
                
                return [...filtered, divergenciaFormatada];
              });
            }
          )
          .on(
            "postgres_changes",
            {
              event: "UPDATE",
              schema: "public",
              table: "divergencias",
              filter: `linha=eq.${linha}`,
            },
            (payload) => {
              console.log("✏️ Divergência atualizada via Realtime:", payload.new);
              const divergenciaAtualizada = payload.new;
              
              // Filtra apenas divergências da linha atual (dupla verificação)
              if (divergenciaAtualizada.linha !== linha) {
                console.log(`⚠️ Ignorando divergência de outra linha: ${divergenciaAtualizada.linha} (atual: ${linha})`);
                return;
              }
              
              // Se o status não for pendente, remove da lista (foi resolvida)
              if (divergenciaAtualizada.status !== "pendente") {
                console.log(`✅ Divergência resolvida, removendo da lista: ${divergenciaAtualizada.id}`);
                setDivergencias((prev) => {
                  const filtered = prev.filter((div) => div.id !== divergenciaAtualizada.id);
                  console.log(`✅ Divergência removida via Realtime. Restam ${filtered.length} divergência(s)`);
                  return filtered;
                });
                return;
              }
              
              // Converte do formato do banco para o formato local
              const divergenciaAtualizadaFormatada = {
                id: divergenciaAtualizada.id,
                texto: divergenciaAtualizada.texto,
                status: divergenciaAtualizada.status,
                data: divergenciaAtualizada.data,
                responsavel: divergenciaAtualizada.responsavel,
                dataResolucao: divergenciaAtualizada.data_resolucao || null,
              };

              console.log("✏️ Atualizando divergência via Realtime:", divergenciaAtualizadaFormatada);

              // Atualiza a divergência na lista local usando spread operator
              setDivergencias((prev) => {
                const existe = prev.some((div) => div.id === divergenciaAtualizadaFormatada.id);
                
                if (!existe) {
                  console.warn(`⚠️ Divergência com ID ${divergenciaAtualizadaFormatada.id} não encontrada localmente. Adicionando...`);
                  // Se não encontrou, adiciona (pode ser que tenha sido criada em outro dispositivo)
                  return [...prev, divergenciaAtualizadaFormatada];
                }
                
                // Se encontrou, atualiza usando spread para aplicar apenas os campos alterados
                const atualizado = prev.map((div) =>
                  div.id === divergenciaAtualizadaFormatada.id 
                    ? { ...div, ...divergenciaAtualizadaFormatada }
                    : div
                );
                
                console.log("✅ Divergência atualizada localmente via Realtime");
                return atualizado;
              });
            }
          )
          .subscribe((status) => {
            console.log("📡 Status da subscription de divergências:", status);
            if (status === "SUBSCRIBED") {
              console.log("✅ Canal de divergências subscrito com sucesso");
            } else if (status === "CHANNEL_ERROR") {
              console.error("❌ Erro ao subscrever canal de divergências");
            }
          });
      } catch (err) {
        console.error("❌ Erro ao configurar canal de divergências:", err);
      }
    }

    setupChannel();

    return () => {
      isMounted = false;
      if (channel) {
        console.log("🔌 Removendo canal de divergências");
        supabase.removeChannel(channel);
      }
    };
  }, [supabase, linha]);

  // ========================================
  // REALTIME - Sincronização de Rótulos entre dispositivos
  // ========================================
  useEffect(() => {
    if (!supabase || !isAuthenticated) {
      return;
    }

    console.log("🔄 Configurando Realtime para rótulos");

    const channel = supabase
      .channel("rotulos")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "rotulos",
        },
        async (payload) => {
          console.log("🏷️ Novo rótulo recebido via Realtime:", payload.new);
          const novoRotulo = payload.new;

          // Filtra apenas rótulos da linha atual
          if (novoRotulo.linha !== linha) {
            return;
          }

          // Recarrega todos os rótulos do backend (ordenação correta)
          try {
            console.log(`🔄 Realtime: Recarregando rótulos para linha: "${linha}"`);
            const { data, error } = await supabase
              .from("rotulos")
              .select("id, nome, linha")
              .eq("linha", linha) // ⚠️ IMPORTANTE: Deve usar .eq('linha', linha)
              .order("nome", { ascending: true });

            if (error) {
              console.error("❌ Erro ao recarregar rótulos via Realtime:", error);
              return;
            }

            if (data) {
              const rotulosNomes = data.map((r) => r.nome);
              console.log(`✅ Rótulos atualizados via Realtime: ${rotulosNomes.length} rótulo(s)`, rotulosNomes);
              setRotulosSalvos(rotulosNomes);
              
              // Se não houver texto digitado, atualiza também os filtrados
              const textoDigitado = form.rotuloLata?.trim() || "";
              if (!textoDigitado) {
                setRotulosFiltrados(rotulosNomes);
              }
              // Se houver texto, o useEffect vai fazer a busca com ilike automaticamente
            }
          } catch (err) {
            console.error("❌ Erro ao recarregar rótulos via Realtime:", err);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, linha, isAuthenticated]);

  // Quando o chat abre, marcar todas as mensagens como lidas
  useEffect(() => {
    if (chatMessages.length > 0) {
      setLastReadMessageId(chatMessages[chatMessages.length - 1].id);
      setNewMessageCount(0);
    }
  }, [chatMessages]);

  // Função para rolar até o final
  const scrollToBottom = () => {
    setTimeout(() => {
      // Usa o viewport do ScrollArea do Radix UI
      if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
        if (viewport) {
          viewport.scrollTo({
            top: viewport.scrollHeight,
            behavior: "smooth"
          });
        }
      }
      // Fallback: usa o elemento de referência
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  };

  // Scroll automático quando o chat abrir
  useEffect(() => {
    if (chatMessages.length > 0) {
      scrollToBottom();
    }
  }, [chatMessages]);

  // Scroll automático quando novas mensagens chegarem
  useEffect(() => {
    if (chatMessages.length > 0) {
      scrollToBottom();
    }
  }, [chatMessages]);

  function handleChange(field, value) {
    setForm({ ...form, [field]: value });
  }

  // Função para adicionar novo rótulo
  async function adicionarRotulo(rotuloParaAdicionar = null) {
    // Permite passar o rótulo como parâmetro (quando vem do botão "+" no dropdown)
    // ou usa o novoRotuloInput (quando vem do campo de adicionar)
    const novoRotulo = (rotuloParaAdicionar || novoRotuloInput || form.rotuloLata).trim();
    if (!novoRotulo) return;

    // Se o Supabase não estiver configurado, não faz nada
    if (!supabase || !isAuthenticated) {
      showAlert("⚠️ Supabase não configurado. Configure as variáveis de ambiente.");
      return;
    }

    try {
      // ⚠️ 1️⃣ ANTES de inserir, verifica se já existe no banco
      console.log(`🔍 Verificando se rótulo já existe:`, { 
        linha: `"${linha}"`, 
        nome: `"${novoRotulo}"`
      });
      
      const { data: existente, error: checkError } = await supabase
        .from("rotulos")
        .select("id, nome")
        .eq("nome", novoRotulo)
        .eq("linha", linha)
        .maybeSingle();

      if (checkError) {
        console.error("❌ Erro ao verificar rótulo existente:", checkError);
        // Continua para tentar inserir mesmo assim
      }

      // Se já existe, apenas seleciona
      if (existente) {
        console.log(`✅ Rótulo já existe no banco, apenas selecionando:`, existente);
        handleChange("rotuloLata", novoRotulo);
        setNovoRotuloInput("");
        setRotuloDropdownOpen(false);
        return;
      }

      // ⚠️ 2️⃣ Usa UPSERT em vez de INSERT (blindagem total)
      console.log(`📤 Inserindo novo rótulo com UPSERT:`, { 
        linha: `"${linha}"`, 
        nome: `"${novoRotulo.trim()}"`
      });
      
      const { data, error } = await supabase
        .from("rotulos")
        .upsert(
          {
            nome: novoRotulo.trim(),
            linha
          },
          {
            onConflict: 'nome,linha'
          }
        );

      if (error) {
        console.error("❌ Erro ao salvar rótulo no Supabase:", error);
        console.error("Detalhes do erro:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });

        // Se for erro de duplicata (mesmo com UPSERT, pode acontecer em race condition)
        if (error.code === "23505") {
          console.log("⚠️ Rótulo já existe (race condition), apenas selecionando");
          handleChange("rotuloLata", novoRotulo);
          setNovoRotuloInput("");
          setRotuloDropdownOpen(false);
          return;
        }

        // Diagnóstico de tipo de erro
        const errorMessage = error.message?.toLowerCase() || "";
        const errorCode = error.code || "";

        // Erros de conexão/rede
        if (
          errorMessage.includes("failed to fetch") ||
          errorMessage.includes("network") ||
          errorMessage.includes("connection") ||
          errorMessage.includes("err_connection") ||
          errorMessage.includes("cors") ||
          errorCode === "PGRST301" || // Network error
          errorCode === "PGRST302"    // Connection timeout
        ) {
          showAlert("❌ Erro de conexão com o Supabase!\n\nVerifique:\n- Se o Supabase está configurado corretamente\n- Sua conexão com a internet\n- As variáveis de ambiente VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY\n\nAbra o Console (F12) para mais detalhes.");
        }
        // Erros de schema/tabela
        else if (
          errorMessage.includes("column") ||
          errorMessage.includes("schema") ||
          errorMessage.includes("table") ||
          errorMessage.includes("does not exist") ||
          errorCode === "42703" || // Undefined column
          errorCode === "42P01"    // Undefined table
        ) {
          showAlert(`❌ Erro de estrutura da tabela!\n\n${error.message}\n\nExecute o SQL do arquivo SQL_ROTULOS_FIX.sql no Supabase SQL Editor para corrigir.`);
        }
        // Outros erros
        else {
          showAlert(`❌ Erro ao salvar rótulo: ${error.message}\n\nCódigo: ${error.code || "N/A"}\n\nAbra o Console (F12) para mais detalhes.`);
        }
        return;
      }

      console.log("✅ Rótulo salvo no Supabase com sucesso", data);
      
      // Seleciona o rótulo no campo principal
      handleChange("rotuloLata", novoRotulo);
      setNovoRotuloInput("");
      
      // ⚠️ OBRIGATÓRIO: Recarrega imediatamente todos os rótulos após inserir
      // Sem isso, "salva no banco mas não aparece na tela"
      try {
        console.log(`🔄 Recarregando rótulos após inserção para linha: "${linha}"`);
        const { data: rotulosData, error: reloadError } = await supabase
          .from("rotulos")
          .select("id, nome, linha")
          .eq("linha", linha) // ⚠️ IMPORTANTE: Deve usar .eq('linha', linha) senão gaveta fica vazia
          .order("nome", { ascending: true });
        
        if (reloadError) {
          console.error("❌ Erro ao recarregar rótulos:", reloadError);
          return;
        }

        if (rotulosData) {
          const rotulosNomes = rotulosData.map((r) => r.nome);
          console.log(`✅ Rótulos recarregados: ${rotulosNomes.length} rótulo(s):`, rotulosNomes);
          setRotulosSalvos(rotulosNomes);
          
          // Atualiza também os filtrados
          const textoDigitado = form.rotuloLata?.trim() || "";
          if (textoDigitado) {
            // Refaz a busca com ilike para atualizar os filtrados
            setRotulosFiltrados(rotulosNomes.filter((r) =>
              r.toLowerCase().includes(textoDigitado.toLowerCase())
            ));
          } else {
            setRotulosFiltrados(rotulosNomes);
          }
          
          // Mantém o dropdown aberto após adicionar para ver o resultado
          setRotuloDropdownOpen(true);
        }
      } catch (reloadErr) {
        console.error("⚠️ Erro ao recarregar rótulos após inserção:", reloadErr);
        // Continua mesmo se falhar o reload, o Realtime vai atualizar
      }
    } catch (err) {
      console.error("❌ Erro inesperado ao salvar rótulo:", err);
      
      // Verifica se é erro de rede
      const errMessage = err.message?.toLowerCase() || "";
      const errName = err.name?.toLowerCase() || "";
      
      if (
        errMessage.includes("failed to fetch") ||
        errMessage.includes("network") ||
        errMessage.includes("connection") ||
        errName.includes("network") ||
        errName.includes("typeerror")
      ) {
        showAlert("❌ Erro de conexão!\n\nNão foi possível conectar ao Supabase.\nVerifique sua conexão com a internet e as configurações do Supabase.\n\nAbra o Console (F12) para mais detalhes.");
      } else {
        showAlert(`❌ Erro inesperado: ${err.message}\n\nAbra o Console (F12) para mais detalhes.`);
      }
    }
  }

  // Função para selecionar um rótulo salvo
  function selecionarRotulo(rotulo) {
    handleChange("rotuloLata", rotulo);
    setRotuloDropdownOpen(false);
  }

  function selecionarRotuloFlash(rotulo) {
    setFlashRotulo(rotulo);
    setRotuloFlashDropdownOpen(false);
  }

  function selecionarObservacao(obs) {
    handleChange("observacao", obs);
    setObservacaoDropdownOpen(false);
  }

  async function adicionarObservacao(obsParaAdicionar = null) {
    const novaObs = (obsParaAdicionar || form.observacao).trim();
    if (!novaObs) return;
    if (!supabase || !isAuthenticated) return;

    try {
      const { data: existente } = await supabase
        .from("observacoes")
        .select("id, nome")
        .eq("nome", novaObs)
        .eq("linha", linha)
        .maybeSingle();

      if (existente) {
        handleChange("observacao", novaObs);
        setObservacaoDropdownOpen(false);
        return;
      }

      await supabase.from("observacoes").upsert(
        { nome: novaObs.trim(), linha },
        { onConflict: "linha,nome" }
      );

      const { data } = await supabase
        .from("observacoes")
        .select("id, nome")
        .eq("linha", linha)
        .order("nome", { ascending: true });
      if (data) {
        const nomes = data.map((r) => r.nome);
        setObservacoesSalvas(nomes);
        setObservacoesFiltradas(nomes);
      }
      handleChange("observacao", novaObs);
      setObservacaoDropdownOpen(false);
    } catch (err) {
      console.error("Erro ao salvar observação:", err);
    }
  }

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        rotuloDropdownRef.current &&
        !rotuloDropdownRef.current.contains(event.target) &&
        rotuloInputRef.current &&
        !rotuloInputRef.current.contains(event.target)
      ) {
        setRotuloDropdownOpen(false);
      }
    }

    if (rotuloDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [rotuloDropdownOpen]);

  useEffect(() => {
    function handleClickOutsideFlash(event) {
      if (
        flashRotuloDropdownRef.current &&
        !flashRotuloDropdownRef.current.contains(event.target) &&
        flashRotuloInputRef.current &&
        !flashRotuloInputRef.current.contains(event.target)
      ) {
        setRotuloFlashDropdownOpen(false);
      }
    }

    if (rotuloFlashDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutsideFlash);
      return () => document.removeEventListener("mousedown", handleClickOutsideFlash);
    }
  }, [rotuloFlashDropdownOpen]);

  useEffect(() => {
    function handleClickOutsideObs(event) {
      if (
        observacaoDropdownRef.current &&
        !observacaoDropdownRef.current.contains(event.target) &&
        observacaoInputRef.current &&
        !observacaoInputRef.current.contains(event.target)
      ) {
        setObservacaoDropdownOpen(false);
      }
    }
    if (observacaoDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutsideObs);
      return () => document.removeEventListener("mousedown", handleClickOutsideObs);
    }
  }, [observacaoDropdownOpen]);

  // Abrir todas as pastas quando os registros são carregados pela primeira vez
  useEffect(() => {
    if (registros.length > 0 && pastasAbertas.size === 0) {
      const rotulosUnicos = new Set(registros.map((r) => r.rotuloLata || "Sem Rótulo"));
      setPastasAbertas(rotulosUnicos);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registros.length]); // Só executa quando o número de registros muda

  async function enviar() {
    if (!form.numero || !form.observacao) {
      showAlert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }
    if (linha === "Galão" && !form.rotuloLata?.trim()) {
      showAlert("O nome do projeto tem que ser inserido.");
      return;
    }

    const dataString = new Date().toLocaleString("pt-BR");
    const novoRegistroLocal = {
      id: Date.now(), // ID temporário local
      linha,
      etapa: form.etapa,
      numero: form.numero,
      rotuloLata: form.rotuloLata || "",
      observacao: form.observacao,
      data: dataString,
      operador: userName,
    };

    // Se o Supabase estiver configurado, salva no banco
    if (supabase && isAuthenticated) {
      try {
        // Verifica sessão antes de salvar
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          console.warn("⚠️ Sessão não encontrada, tentando reautenticar...");
          const { error: authError } = await supabase.auth.signInAnonymously();
          if (authError) {
            console.error("❌ Erro ao reautenticar:", authError);
            setRegistros([...registros, novoRegistroLocal]);
            showAlert("Erro de autenticação. Registro salvo apenas localmente.");
            return;
          }
        }

        const registroParaBanco = {
          linha,
          etapa: form.etapa,
          numero: form.numero,
          rotulo_lata: form.rotuloLata || "",
          observacao: form.observacao,
          data: dataString,
          operador: userName,
        };

        console.log("📤 Tentando salvar registro no Supabase:", registroParaBanco);

        // Salva na tabela "registros"
        const { data: insertedData, error: registrosError } = await supabase
          .from("registros")
          .insert(registroParaBanco)
          .select();

        if (registrosError) {
          console.error("❌ Erro ao salvar registro no Supabase:", registrosError);
          console.error("Detalhes do erro:", {
            message: registrosError.message,
            details: registrosError.details,
            hint: registrosError.hint,
            code: registrosError.code,
          });
          
          // Mensagem de erro mais específica
          let errorMsg = "Erro ao salvar registro no Supabase.";
          if (registrosError.code === "42501" || registrosError.message?.includes("permission") || registrosError.message?.includes("RLS")) {
            errorMsg = "Erro de permissão: Verifique se as políticas RLS (Row Level Security) estão configuradas corretamente na tabela 'registros' no Supabase.";
          } else if (registrosError.code === "42703" || registrosError.message?.includes("column")) {
            errorMsg = `Erro: A coluna '${registrosError.message.match(/column "([^"]+)"/)?.[1] || "operador"}' não existe na tabela 'registros'. Execute no SQL Editor do Supabase:\n\nALTER TABLE registros ADD COLUMN IF NOT EXISTS operador TEXT;`;
          } else if (registrosError.message?.includes("relation") || registrosError.message?.includes("does not exist")) {
            errorMsg = "Erro: A tabela 'registros' não existe no Supabase. Crie a tabela primeiro.";
          } else {
            errorMsg = `Erro: ${registrosError.message}`;
          }
          
          // Ainda adiciona localmente mesmo se der erro
          setRegistros([...registros, novoRegistroLocal]);
          showAlert(errorMsg + "\n\nRegistro adicionado localmente, mas não foi sincronizado.");
        } else {
          console.log("✅ Registro salvo na tabela 'registros' com sucesso:", insertedData);
          // O Realtime vai adicionar o registro à lista automaticamente
        }

        // Também salva na tabela "estragos"
        const estragoParaBanco = {
          linha,
          descricao: `${form.etapa}: ${form.observacao}`,
          quantidade: parseNumero(form.numero) || 1,
        };

        const { error: estragosError } = await supabase
          .from("estragos")
          .insert(estragoParaBanco);

        if (estragosError) {
          console.error("❌ Erro ao salvar estrago no Supabase:", estragosError);
          // Não impede o processo, apenas loga o erro
        } else {
          console.log("✅ Estrago salvo na tabela 'estragos' com sucesso");
        }

        // Não adiciona localmente aqui, o Realtime vai adicionar
      } catch (err) {
        console.error("❌ Erro inesperado ao salvar registro:", err);
        // Fallback: adiciona localmente
        setRegistros([...registros, novoRegistroLocal]);
        showAlert("Registro adicionado localmente, mas não foi sincronizado. Verifique a conexão.");
      }
    } else {
      // Se não tiver Supabase configurado, funciona apenas localmente
      setRegistros([...registros, novoRegistroLocal]);
      console.warn("⚠️ Supabase não configurado, registro salvo apenas localmente");
    }

    // Abrir automaticamente a pasta do rótulo quando um novo registro é adicionado
    const rotulo = form.rotuloLata || "Sem Rótulo";
    const novasPastas = new Set(pastasAbertas);
    novasPastas.add(rotulo);
    setPastasAbertas(novasPastas);

    // Limpa o formulário
    setForm({
      etapa: etapas[0],
      numero: "",
      rotuloLata: "",
      observacao: "",
    });

    // Limpa o rascunho do formulário após adicionar ao relatório
    remove(`draft-form-${linha}`);

    showAlert("Registro adicionado com sucesso!");
  }

  function alterarMarcaFlash(etapa, delta) {
    setFlashMarcas((prev) => {
      const atual = prev[etapa] || 0;
      const novo = Math.max(0, atual + delta);
      return { ...prev, [etapa]: novo };
    });
  }

  function renderizarMarcas(count) {
    if (count === 0) return null;
    const grupos = Math.floor(count / 5);
    const resto = count % 5;
    const riscos = "|".repeat(resto);
    const quadrados = "☒".repeat(grupos);
    return (
      <span className="font-mono text-violet-700 tracking-wider">
        {quadrados}{riscos}
      </span>
    );
  }

  async function registrarFlash() {
    const totalMarcas = Object.entries(flashMarcas).reduce((s, [, v]) => s + v, 0);
    if (totalMarcas === 0) {
      showAlert("Adicione pelo menos uma marca em alguma etapa antes de registrar.");
      return;
    }
    if (!flashRotulo?.trim()) {
      showAlert("O nome do projeto tem que ser inserido.");
      return;
    }
    const dataString = new Date().toLocaleString("pt-BR");
    const rotulo = flashRotulo.trim();
    const registrosParaAdicionar = [];

    let idBase = Date.now();
    for (const [etapaReal, count] of Object.entries(flashMarcas)) {
      if (count > 0) {
        registrosParaAdicionar.push({
          id: idBase++,
          linha,
          etapa: "Flash",
          numero: String(count),
          rotuloLata: rotulo,
          observacao: etapaReal,
          data: dataString,
          operador: userName,
        });
      }
    }

    if (supabase && isAuthenticated) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          const { error: authError } = await supabase.auth.signInAnonymously();
          if (authError) {
            setRegistros([...registros, ...registrosParaAdicionar]);
            showAlert("Erro de autenticação. Registros salvos apenas localmente.");
            return;
          }
        }
        const inserts = registrosParaAdicionar.map((r) => ({
          linha,
          etapa: "Flash",
          numero: r.numero,
          rotulo_lata: r.rotuloLata,
          observacao: r.observacao,
          data: r.data,
          operador: r.operador,
        }));
        const { error: registrosError } = await supabase.from("registros").insert(inserts);
        if (registrosError) {
          setRegistros((prev) => [...prev, ...registrosParaAdicionar]);
          setFlashMarcas(Object.fromEntries(etapasFlash.map((e) => [e, 0])));
          showAlert("Erro ao salvar no Supabase. Registros adicionados localmente.");
          return;
        }
        for (const r of registrosParaAdicionar) {
          await supabase.from("estragos").insert({
            linha,
            descricao: `Flash: ${r.observacao}`,
            quantidade: parseNumero(r.numero) || 1,
          });
        }
      } catch (err) {
        setRegistros((prev) => [...prev, ...registrosParaAdicionar]);
        setFlashMarcas(Object.fromEntries(etapasFlash.map((e) => [e, 0])));
        showAlert("Erro ao sincronizar. Registros adicionados localmente.");
        return;
      }
    } else {
      setRegistros((prev) => [...prev, ...registrosParaAdicionar]);
    }

    const novasPastas = new Set(pastasAbertas);
    novasPastas.add(rotulo);
    setPastasAbertas(novasPastas);
    setFlashMarcas(Object.fromEntries(etapasFlash.map((e) => [e, 0])));
    remove(`draft-flash-${linha}`);
    showAlert(`${registrosParaAdicionar.length} registro(s) adicionado(s) com sucesso!`);
  }

  async function estornarRefugo(registroId) {
    // Confirmação antes de estornar
    if (!window.confirm("Tem certeza que deseja estornar este refugo? Esta ação não pode ser desfeita.")) {
      return;
    }

    // Se o Supabase estiver configurado, deleta do banco
    if (supabase && isAuthenticated) {
      try {
        // O registroId pode ser um número (local) ou o ID real do banco
        const { error } = await supabase
          .from("registros")
          .delete()
          .eq("id", registroId);

        if (error) {
          console.error("❌ Erro ao deletar registro do Supabase:", error);
          // Remove localmente mesmo se der erro
          setRegistros((prev) => prev.filter((reg) => reg.id !== registroId));
          showAlert("Registro removido localmente, mas não foi sincronizado. Verifique a conexão.");
        } else {
          console.log("✅ Registro deletado do Supabase com sucesso");
          // Não remove localmente aqui, o Realtime vai remover
        }
      } catch (err) {
        console.error("❌ Erro inesperado ao deletar registro:", err);
        // Fallback: remove localmente
        setRegistros((prev) => prev.filter((reg) => reg.id !== registroId));
      }
    } else {
      // Se não tiver Supabase configurado, remove apenas localmente
      setRegistros((prev) => prev.filter((reg) => reg.id !== registroId));
      console.warn("⚠️ Supabase não configurado, registro removido apenas localmente");
    }
    
    console.log("🗑️ Refugo estornado:", registroId);
  }

  // Função para marcar/desmarcar um registro como refugado
  async function marcarComoRefugado(registroId) {
    // Encontra o registro atual
    const registroAtual = registros.find((reg) => reg.id === registroId);
    if (!registroAtual) return;

    const novoStatusRefugado = !registroAtual.refugado;

    // Atualiza localmente primeiro para feedback imediato
    setRegistros((prev) =>
      prev.map((reg) =>
        reg.id === registroId ? { ...reg, refugado: novoStatusRefugado } : reg
      )
    );

    // Se o Supabase estiver configurado, atualiza no banco
    if (supabase && isAuthenticated) {
      try {
        const { error } = await supabase
          .from("registros")
          .update({ refugado: novoStatusRefugado })
          .eq("id", registroId);

        if (error) {
          console.error("❌ Erro ao atualizar status de refugado no Supabase:", error);
          // Se for erro de coluna não existente, avisa o usuário
          if (error.code === "42703" || error.message?.includes("column")) {
            console.warn("⚠️ Coluna 'refugado' não existe. Execute no SQL Editor do Supabase:\n\nALTER TABLE registros ADD COLUMN IF NOT EXISTS refugado BOOLEAN DEFAULT FALSE;");
          }
        } else {
          console.log(`✅ Registro ${registroId} marcado como refugado: ${novoStatusRefugado}`);
        }
      } catch (err) {
        console.error("❌ Erro inesperado ao marcar como refugado:", err);
      }
    }
  }

  async function registrarDivergencia() {
    if (!divergenciaInput.trim()) {
      showAlert("Por favor, digite a divergência antes de registrar.");
      return;
    }

    // Se o Supabase estiver configurado, salva no banco
    if (supabase && isAuthenticated) {
      try {
        const dataString = new Date().toLocaleString("pt-BR");
        const divergenciaParaBanco = {
          linha,
          texto: divergenciaInput.trim(),
          status: "pendente",
          responsavel: userName,
          data: dataString,
        };

        const { error } = await supabase
          .from("divergencias")
          .insert(divergenciaParaBanco);

        if (error) {
          console.error("❌ Erro ao salvar divergência no Supabase:", error);
          showAlert("Erro ao salvar divergência. Verifique a conexão e tente novamente.");
          return;
        }

        console.log("✅ Divergência salva no Supabase com sucesso");
        // NÃO adiciona localmente - o Realtime vai adicionar
        // Limpa o rascunho após INSERT bem-sucedido
        remove(`draft-divergencias-${linha}`);
        setDivergenciaInput("");
      } catch (err) {
        console.error("❌ Erro inesperado ao salvar divergência:", err);
        showAlert("Erro ao salvar divergência. Tente novamente.");
      }
    } else {
      // Se não tiver Supabase configurado
      showAlert("⚠️ Supabase não configurado. Configure as variáveis de ambiente para usar divergências.");
      setDivergenciaInput("");
    }
  }

  async function marcarDivergenciaComoFeita(divergenciaId) {
    console.log("✅ Marcando divergência como resolvida, ID:", divergenciaId);

    if (!supabase) {
      showAlert("⚠️ Supabase não configurado. Configure as variáveis de ambiente.");
      return;
    }

    // Confirmação antes de marcar como resolvido
    if (!confirm("Tem certeza que deseja marcar esta divergência como resolvida?")) {
      return;
    }

    const divergenciaParaResolver = divergencias.find((div) => div.id === divergenciaId);
    
    if (!divergenciaParaResolver) {
      console.error("❌ Divergência não encontrada localmente com ID:", divergenciaId);
      showAlert("Erro: Divergência não encontrada.");
      return;
    }

    // Remove localmente primeiro (otimista) - desaparece da UI imediatamente
    setDivergencias((prev) => prev.filter((div) => div.id !== divergenciaId));

    try {
      // Verifica sessão antes de marcar como resolvido
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        console.warn("⚠️ Sessão não encontrada, tentando reautenticar...");
        const { error: authError } = await supabase.auth.signInAnonymously();
        if (authError) {
          console.error("❌ Erro ao reautenticar:", authError);
          // Reverte a remoção local se a autenticação falhar
          setDivergencias((prev) => [...prev, divergenciaParaResolver]);
          showAlert("Erro de autenticação. Tente novamente.");
          return;
        }
      }

      // Verifica se o ID é um número grande (criado localmente com Date.now())
      // Se for, a divergência ainda não foi salva no banco, então só remove localmente
      if (typeof divergenciaId === 'number' && divergenciaId > 1000000000000) {
        console.warn("⚠️ Divergência criada localmente, removendo apenas do estado local.");
        // Já foi removido do estado, apenas limpa o rascunho
        remove(`draft-divergencias-${linha}`);
        return;
      }

      // Prepara a data de resolução
      const dataResolucao = new Date().toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      console.log("📤 Atualizando divergência no Supabase, ID:", divergenciaId);
      
      // Atualiza a divergência na mesma tabela
      const { error } = await supabase
        .from("divergencias")
        .update({
          status: "resolvido",
          data_resolucao: dataResolucao,
        })
        .eq("id", divergenciaId);

      if (error) {
        console.error("❌ Erro ao atualizar divergência no Supabase:", error);
        // Reverte a remoção local se o UPDATE falhar
        setDivergencias((prev) => [...prev, divergenciaParaResolver]);
        showAlert(`Erro ao marcar divergência como resolvida: ${error.message}`);
        return;
      }

      console.log("✅ Divergência marcada como resolvida com sucesso");
      // Limpa o rascunho após sucesso
      remove(`draft-divergencias-${linha}`);
    } catch (err) {
      console.error("❌ Erro inesperado ao marcar divergência como resolvida:", err);
      // Reverte a remoção local se houver erro
      setDivergencias((prev) => [...prev, divergenciaParaResolver]);
      showAlert(`Erro ao marcar divergência como resolvida: ${err.message}`);
    }
  }

  async function registrarBipagem16L() {
    if (!bipagem16LCodigo?.trim()) return;
    if (!supabase || !linha || linha !== "16 Litros") return;

    setBipagem16LLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) await supabase.auth.signInAnonymously();

      const { error } = await supabase.from("bipagem_componentes").insert({
        linha: "16 Litros",
        tipo_componente: bipagem16LTipo,
        codigo_etiqueta: bipagem16LCodigo.trim(),
        usuario: userName || "Operador",
      });

      if (error) {
        showAlert(`Erro ao registrar bipagem: ${error.message}`);
        return;
      }
      showAlert(`Componente ${bipagem16LTipo} registrado com sucesso!`);
      setBipagem16LCodigo("");
      bipagem16LInputRef.current?.focus();
    } catch (err) {
      showAlert(`Erro: ${err?.message || err}`);
    } finally {
      setBipagem16LLoading(false);
    }
  }

  async function enviarMensagem() {
    if (!chatInput.trim()) return;
    if (!linha) return;

    // Verifica autenticação antes de enviar
    if (!supabase) {
      showAlert("⚠️ Supabase não configurado!\n\nPara o chat funcionar, configure as variáveis de ambiente no Vercel:\n\n1. Acesse o painel do Vercel\n2. Vá em Settings → Environment Variables\n3. Adicione:\n   - VITE_SUPABASE_URL\n   - VITE_SUPABASE_ANON_KEY\n4. Faça um redeploy\n\nConsulte VERCEL_SETUP.md para mais detalhes.");
      return;
    }

    if (!isAuthenticated) {
      showAlert("Usuário não autenticado. Aguarde alguns instantes e tente novamente.");
      return;
    }

    // Verifica se realmente está autenticado (verificação dupla)
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      console.warn("⚠️ Sessão não encontrada, tentando reautenticar...");
      const { error: authError } = await supabase.auth.signInAnonymously();
      if (authError) {
        console.error("❌ Erro ao reautenticar:", authError);
        showAlert(`Erro de autenticação: ${authError.message}`);
        return;
      }
    }

    try {
      const novaMensagem = {
        linha,
        sender: userName,
        message: chatInput,
      };

      console.log("📤 Enviando mensagem:", novaMensagem);
      console.log("🔐 Usuário autenticado:", session?.user?.id || "Não identificado");

      const { error } = await supabase
        .from("messages")
        .insert(novaMensagem);

      if (error) {
        console.error("❌ Erro ao enviar mensagem:", error);
        console.error("Detalhes completos:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        
        // Mensagem de erro mais específica
        let errorMsg = "Erro ao enviar mensagem";
        if (error.code === "42501") {
          errorMsg = "Erro de permissão: Verifique se as políticas RLS estão corretas e se você está autenticado.";
        } else if (error.code === "PGRST301") {
          errorMsg = "Erro de RLS: Você não tem permissão para inserir mensagens.";
        } else {
          errorMsg = `Erro: ${error.message}`;
        }
        
        showAlert(errorMsg);
        return;
      }

      console.log("✅ Mensagem enviada com sucesso");
      // NÃO adiciona no state aqui
      // Quem adiciona é o Realtime
      setChatInput("");
      // Limpa o rascunho do chat após enviar
      remove(`draft-chat-${linha}`);
      // Scroll para o final após enviar (o Realtime vai adicionar a mensagem)
      setTimeout(() => scrollToBottom(), 300);
    } catch (err) {
      console.error("❌ Erro inesperado:", err);
      showAlert(`Erro inesperado: ${err.message}`);
    }
  }

  async function salvarEdicaoMensagem(messageId) {
    if (!editingMessageText.trim()) {
      showAlert("A mensagem não pode estar vazia.");
      return;
    }

    if (!supabase || !isAuthenticated) {
      showAlert("Erro: Supabase não configurado ou usuário não autenticado.");
      return;
    }

    try {
      // Verifica sessão
      let { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.warn("⚠️ Sessão não encontrada, tentando reautenticar...");
        const { error: authError } = await supabase.auth.signInAnonymously();
        if (authError) {
          console.error("❌ Erro ao reautenticar:", authError);
          showAlert("Erro de autenticação. Tente novamente.");
          return;
        }
        // Busca a sessão novamente após autenticação
        const { data: { session: newSession } } = await supabase.auth.getSession();
        if (!newSession) {
          showAlert("Erro ao obter sessão após autenticação.");
          return;
        }
        session = newSession;
      }

      const editedAt = new Date().toISOString();
      const newMessageText = editingMessageText.trim();

      console.log("📤 Tentando editar mensagem:", {
        messageId,
        newMessage: newMessageText,
        editedAt,
        sender: userName,
      });

      // Atualiza a mensagem no Supabase
      const { data: updatedData, error } = await supabase
        .from("messages")
        .update({
          message: newMessageText,
          edited_at: editedAt,
        })
        .eq("id", messageId)
        .eq("sender", userName) // Garante que só o autor pode editar
        .select();

      if (error) {
        console.error("❌ Erro ao editar mensagem:", error);
        console.error("Detalhes do erro:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        
        // Mensagem de erro mais específica
        let errorMsg = "Erro ao editar mensagem.";
        if (error.code === "42501" || error.message?.includes("permission") || error.message?.includes("RLS")) {
          errorMsg = "Erro de permissão: Verifique se as políticas RLS (Row Level Security) estão configuradas para permitir UPDATE na tabela 'messages' no Supabase.";
        } else if (error.code === "42703" || error.message?.includes("column")) {
          errorMsg = `Erro: A coluna 'edited_at' pode não existir na tabela 'messages'. Execute no SQL Editor do Supabase:\n\nALTER TABLE messages ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP WITH TIME ZONE;`;
        } else if (error.message?.includes("0 rows")) {
          errorMsg = "Erro: Mensagem não encontrada ou você não tem permissão para editá-la. Verifique se você é o autor da mensagem.";
        } else {
          errorMsg = `Erro: ${error.message}`;
        }
        
        showAlert(errorMsg);
        return;
      }

      if (!updatedData || updatedData.length === 0) {
        console.warn("⚠️ Nenhuma mensagem foi atualizada. Verifique se você é o autor da mensagem.");
        showAlert("Erro: Não foi possível editar a mensagem. Verifique se você é o autor.");
        return;
      }

      console.log("✅ Mensagem editada com sucesso:", updatedData);
      
      // Atualiza localmente (o Realtime também vai atualizar)
      setChatMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId
            ? { ...msg, message: newMessageText, edited_at: editedAt }
            : msg
        )
      );

      // Limpa o estado de edição
      setEditingMessageId(null);
      setEditingMessageText("");
    } catch (err) {
      console.error("❌ Erro inesperado ao editar mensagem:", err);
      showAlert(`Erro ao editar mensagem: ${err.message}`);
    }
  }

  // Função auxiliar para gerar resumo por rótulo e etapa (invertido)
  // Soma o número de latas estragadas (campo "numero") ao invés de contar registros
  function gerarResumo(registros) {
    const resumoMap = {};

    registros.forEach((r) => {
      const etapa = r.etapa;
      const rotulo = r.rotuloLata || "Sem rótulo";
      // Converte o campo "numero" para número e soma (usa 0 se não for um número válido)
      const numeroLatas = parseNumero(r.numero);

      if (!resumoMap[rotulo]) {
        resumoMap[rotulo] = {
          rotulo,
          total: 0,
          etapas: {},
        };
      }

      // Soma o número de latas estragadas ao total do rótulo
      resumoMap[rotulo].total += numeroLatas;

      if (!resumoMap[rotulo].etapas[etapa]) {
        resumoMap[rotulo].etapas[etapa] = 0;
      }
      // Soma o número de latas estragadas para esta etapa
      resumoMap[rotulo].etapas[etapa] += numeroLatas;
    });

    return Object.values(resumoMap);
  }

  // Nome do bucket no Supabase Storage (mesmo do AdminPanel)
  const PDF_BUCKET = 'relatorios-pdf';

  async function gerarPDF() {
    if (registros.length === 0) {
      showAlert("Não há registros para gerar o PDF.");
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = 20;

    // ===== LOGO =====
    // Logo posicionada no canto superior direito, dimensões reduzidas
    try {
      doc.addImage(brasilataImage, "PNG", pageWidth - 75, 2, 22, 19);
    } catch (error) {
      console.warn("Erro ao carregar logo:", error);
      // Continua sem o logo se houver erro
    }

    // ===== TÍTULO =====
    doc.setFontSize(16);
    doc.setFont(undefined, "bold");
    doc.text("Relatório de Estragos - Linha de Montagem", pageWidth / 2, y + 10, { align: "center" });

    y += 25;

    // ===== SUBTÍTULO =====
    doc.setFontSize(11);
    doc.setFont(undefined, "normal");
    doc.text(`Linha: ${linha}`, pageWidth / 2, y, { align: "center" });
    y += 6;
    doc.text(`Data: ${new Date().toLocaleString("pt-BR")}`, pageWidth / 2, y, { align: "center" });

    y += 10;
    doc.line(20, y, pageWidth - 20, y);
    y += 10;

    // ===== TOTAL GERAL =====
    const totalGeral = registros.reduce((sum, r) => sum + parseNumero(r.numero), 0);
    doc.setFontSize(13);
    doc.setFont(undefined, "bold");
    doc.text(`Total de Latas Estragadas: ${formatNumeroBr(totalGeral)} kg`, 20, y);
    y += 8;

    doc.line(20, y, pageWidth - 20, y);
    y += 10;

    // ===== RESUMO =====
    doc.setFontSize(13);
    doc.setFont(undefined, "bold");
    doc.text("Resumo de Estragos (por Projeto e Etapa)", 20, y);
    y += 8;

    const resumo = gerarResumo(registros);

    doc.setFontSize(10);
    doc.setFont(undefined, "normal");

    resumo.forEach((item) => {
      // Verifica se precisa de nova página
      if (y > pageHeight - 50) {
        doc.addPage();
        y = 20;
      }

      doc.setFont(undefined, "bold");
      doc.text(`${item.rotulo} — Total: ${formatNumeroBr(item.total)} kg`, 20, y);
      y += 6;

      doc.setFont(undefined, "normal");
      Object.entries(item.etapas).forEach(([etapa, total]) => {
        doc.text(`• ${etapa}: ${formatNumeroBr(total)} kg`, 25, y);
        y += 5;
      });

      y += 4;
    });

    // ===== NOVA PÁGINA =====
    doc.addPage();
    y = 20;

    // ===== DETALHES =====
    doc.setFontSize(13);
    doc.setFont(undefined, "bold");
    doc.text("Registros Detalhados", 20, y);
    y += 10;

    registros.forEach((r, i) => {
      if (y > pageHeight - 30) {
        doc.addPage();
        y = 20;
      }

      doc.setFont(undefined, "bold");
      doc.text(`Registro ${i + 1}`, 20, y);
      y += 6;

      doc.setFont(undefined, "normal");
      doc.setFontSize(10);
      doc.text(`Etapa: ${r.etapa}`, 25, y); y += 5;
      doc.text(`Número (kg): ${r.numero}`, 25, y); y += 5;
      doc.text(`Nome do Projeto: ${r.rotuloLata || "-"}`, 25, y); y += 5;
      doc.text(`Observação: ${r.observacao}`, 25, y); y += 5;
      doc.text(`Data/Hora: ${r.data}`, 25, y); y += 8;

      doc.line(20, y, pageWidth - 20, y);
      y += 5;
    });

    // ===== RODAPÉ =====
    const totalPages = doc.internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.text(
        `Página ${i} de ${totalPages} — Brazilata`,
        pageWidth / 2,
        pageHeight - 10,
        { align: "center" }
      );
    }

    // Formata a data no formato DD_MM_YYYY
    const hoje = new Date();
    const dia = String(hoje.getDate()).padStart(2, '0');
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const ano = hoje.getFullYear();
    const dataFormatada = `${dia}_${mes}_${ano}`;

    // Nome do arquivo para download local (pode ter acento, ex: Híbrido)
    const fileName = `${dataFormatada}-relatorio-estragos-${linha}.pdf`;
    
    // Caminho no Storage precisa ser sem acentos nem caracteres especiais (evita "Invalid key")
    const linhaParaStorage = String(linha)
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/\s+/g, "-");
    const fileNameStorage = `${dataFormatada}-relatorio-estragos-${linhaParaStorage}.pdf`;
    
    // Fazer download local
    doc.save(fileName);

    // Upload automático para o Supabase (para aparecer na área de Relatórios PDF do Admin)
    if (supabase) {
      try {
        // Garantir sessão antes do upload (anon ou já logado)
        let { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          const { error: authErr } = await supabase.auth.signInAnonymously();
          if (authErr) {
            console.error("Erro ao autenticar para envio do PDF:", authErr);
            showAlert("PDF gerado e salvo no seu computador. Não foi possível enviar para o Admin: sessão inválida.");
            return;
          }
          session = (await supabase.auth.getSession()).data?.session;
        }

        const pdfBlob = doc.output('blob');
        const timestamp = Date.now();
        const storageFileName = `${timestamp}_${fileNameStorage}`;
        const caminho = `pdfs/${storageFileName}`;

        // PASSO 1: Upload do PDF para Storage (bucket relatorios-pdf)
        const { error: uploadError } = await supabase.storage
          .from(PDF_BUCKET)
          .upload(caminho, pdfBlob, {
            upsert: true,
            contentType: 'application/pdf',
          });

        if (uploadError) {
          console.error("Erro ao fazer upload do PDF:", uploadError);
          showAlert(`PDF gerado e salvo no seu computador. Não foi possível enviar para o Admin.\n\nErro: ${uploadError.message}\n\nVerifique no Supabase: bucket "${PDF_BUCKET}" existe e permite INSERT.`);
          return;
        }

        // PASSO 2: Salvar metadados na tabela relatorios (mesmos campos que o Admin usa)
        const { error: insertError } = await supabase
          .from("relatorios")
          .insert({
            nome: fileName,
            caminho: caminho,
            linha: linha,
          });

        if (insertError) {
          console.error("Erro ao salvar metadados do PDF:", insertError);
          showAlert(`PDF gerado e salvo no seu computador. Não foi possível listar no Admin.\n\nErro: ${insertError.message}\n\nVerifique no Supabase: tabela "relatorios" com colunas nome, caminho, linha e política INSERT para o usuário.`);
          return;
        }

        // Remover PDFs duplicados (mesma data + mesma linha): manter o mais recente
        try {
          await removerPDFsDuplicadosAntigos(supabase, linha, PDF_BUCKET);
        } catch (err) {
          console.warn("Não foi possível remover PDFs duplicados:", err);
        }

        showAlert("PDF gerado com sucesso! O relatório foi enviado e já aparece na área \"Relatórios PDF\" do painel do Admin.");
      } catch (err) {
        console.error("Erro ao fazer upload automático do PDF:", err);
        showAlert(`PDF gerado e salvo no seu computador. Erro ao enviar para o Admin: ${err?.message || err}`);
      }
    } else {
      showAlert("PDF gerado e salvo no seu computador. Supabase não está configurado; o relatório não será listado no Admin.");
    }
  }

  return (
    <div className="min-h-screen bg-blue-50">
      {/* Header */}
      <header className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 border-b border-blue-200 bg-white/90 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-4 sm:gap-6">
            <Link
              to="/login"
              className="flex items-center space-x-1 sm:space-x-2 text-blue-700 hover:text-blue-900 transition-colors text-sm sm:text-base"
            >
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
              <span>Voltar</span>
            </Link>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-4 flex-1 sm:flex-none justify-center sm:justify-start">
            <div className="flex items-center space-x-1 sm:space-x-2">
              {(() => {
                const imagensPorLinha = {
                  "16 Litros": img16Litros,
                  "18 Litros": img18Litros,
                  "1/4": img14,
                  "Aerossol": imgAerossol,
                  "Híbrido": imgHibrido,
                  "Galão": imgGalao,
                };
                const imgLinha = imagensPorLinha[linha];
                return imgLinha ? (
                  <img src={imgLinha} alt={`Linha ${linha}`} className="h-6 w-6 sm:h-8 sm:w-8 object-cover rounded flex-shrink-0" />
                ) : (
                  <Factory className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 flex-shrink-0" />
                );
              })()}
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg md:text-xl font-bold text-blue-900 truncate">Registro de Estragos</h1>
                <p className="text-xs sm:text-sm text-blue-700 truncate">Linha: {linha}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            {linha === "Galão" && (
              <Button
                variant={modoFlash ? "default" : "outline"}
                onClick={() => setModoFlash(!modoFlash)}
                className={modoFlash ? "bg-violet-500 hover:bg-violet-600 text-white" : "border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-400 text-xs sm:text-sm"}
              >
                <Zap className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                Flash
              </Button>
            )}
            {linha === "Híbrido" && (
              <Link
                to={`/almoxarifado?linha=${encodeURIComponent(linha)}`}
                className="inline-flex items-center justify-center rounded-md border border-blue-200 bg-background px-3 py-2 text-xs sm:text-sm font-medium text-blue-700 hover:bg-blue-50 hover:border-blue-400"
              >
                <Warehouse className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Almoxarifado</span>
                <span className="sm:hidden">Almoxarifado</span>
              </Link>
            )}
            <Button 
              onClick={() => setManualOpen(true)} 
              variant="outline" 
              className="border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-400 text-xs sm:text-sm"
            >
              <BookOpen className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Manual</span>
              <span className="sm:hidden">Manual</span>
            </Button>
            {registros.length > 0 && (
              <Button onClick={gerarPDF} variant="outline" className="border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-400 text-xs sm:text-sm">
                <Download className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                <span className="hidden sm:inline">Gerar PDF</span>
                <span className="sm:hidden">PDF</span>
                <span className="ml-1">({registros.length})</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-6 md:py-8 max-w-7xl">
        <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Chat e Divergências - Coluna Esquerda */}
          <div className="lg:col-span-1 space-y-4 sm:space-y-6">
            {/* Chat - Card Fixo à Esquerda */}
            <Card className="border-blue-200 h-[600px] flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <CardTitle className="text-blue-900 flex items-center space-x-2">
                      <MessageCircle className="h-5 w-5" />
                      <span>Chat de Comunicação</span>
                      {newMessageCount > 0 && (
                        <Badge className="bg-red-500 text-white">
                          {newMessageCount > 9 ? "9+" : newMessageCount}
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="text-blue-700">
                      Comunique-se com a equipe enquanto preenche o relatório
                      {userName && (
                        <span className="block mt-1 text-xs font-medium text-blue-700">
                          Você está logado como: <span className="text-blue-900 font-semibold">{userName}</span>
                        </span>
                      )}
                    </CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      setHistoricoChatDialogOpen(true);
                      if (supabase && linha) {
                        try {
                          const { data, error } = await supabase
                            .from("messages_backup")
                            .select("*")
                            .eq("linha", linha)
                            .order("created_at", { ascending: false })
                            .limit(100);
                          
                          if (error) {
                            console.error("Erro ao carregar histórico:", error);
                            setHistoricoMensagens([]);
                          } else {
                            setHistoricoMensagens(data || []);
                          }
                        } catch (err) {
                          console.error("Erro ao carregar histórico:", err);
                          setHistoricoMensagens([]);
                        }
                      }
                    }}
                    className="border-blue-400/50 bg-blue-500/20 text-blue-700 hover:bg-blue-500/30 hover:text-blue-900 text-xs flex items-center gap-1.5"
                    title="Ver histórico de mensagens"
                  >
                    <History className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Histórico</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col min-h-0">
                <ScrollArea ref={scrollAreaRef} className="flex-1 pr-4 mb-4">
                  <div className="space-y-4">
                    {chatMessages.map((msg) => {
                      const isOwnMessage = msg.sender === userName;
                      const userColor = getUserColor(msg.sender);
                      const initials = getInitials(msg.sender);
                      
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            isOwnMessage ? "items-end" : "items-start"
                          }`}
                        >
                          <div className="flex items-start space-x-2 max-w-[90%]">
                            {!isOwnMessage && (
                              <div
                                className={`${userColor} text-white rounded-full w-8 h-8 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-1`}
                                title={msg.sender}
                              >
                                {initials}
                              </div>
                            )}
                            <div
                              className={`rounded-lg p-3 relative group ${
                                isOwnMessage
                                  ? "bg-gradient-to-r from-blue-600 to-violet-500 text-white"
                                  : `bg-blue-50 border-l-4 ${userColor.replace("bg-", "border-")}`
                              }`}
                            >
                              {!isOwnMessage && (
                                <p className="text-sm font-medium mb-1 text-blue-900">
                                  {msg.sender}
                                </p>
                              )}
                              {isOwnMessage && editingMessageId === msg.id ? (
                                <div className="space-y-2">
                                  <Input
                                    value={editingMessageText}
                                    onChange={(e) => setEditingMessageText(e.target.value)}
                                    onKeyPress={(e) => {
                                      if (e.key === "Enter") {
                                        salvarEdicaoMensagem(msg.id);
                                      }
                                      if (e.key === "Escape") {
                                        setEditingMessageId(null);
                                        setEditingMessageText("");
                                      }
                                    }}
                                    className="bg-white/20 border-white/30 text-white placeholder:text-white/60 focus:bg-white/30"
                                    autoFocus
                                  />
                                  <div className="flex gap-2">
                                    <Button
                                      onClick={() => salvarEdicaoMensagem(msg.id)}
                                      size="sm"
                                      className="bg-white/20 hover:bg-white/30 text-white h-6 px-2 text-xs"
                                    >
                                      <Save className="h-3 w-3 mr-1" />
                                      Salvar
                                    </Button>
                                    <Button
                                      onClick={() => {
                                        setEditingMessageId(null);
                                        setEditingMessageText("");
                                      }}
                                      size="sm"
                                      variant="ghost"
                                      className="bg-white/10 hover:bg-white/20 text-white h-6 px-2 text-xs"
                                    >
                                      <X className="h-3 w-3 mr-1" />
                                      Cancelar
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <p className={`text-sm ${isOwnMessage ? "text-white" : "text-blue-900"}`}>
                                    {msg.message}
                                  </p>
                                  <div className="flex items-center justify-between mt-1">
                                    <p className={`text-xs ${isOwnMessage ? "text-white/80" : "text-blue-700"}`}>
                                      {formatMessageDateTime(msg.created_at, msg.time)}
                                      {msg.edited_at && (
                                        <span className="ml-1 italic">(edit)</span>
                                      )}
                                    </p>
                                    {isOwnMessage && (
                                      <Button
                                        onClick={() => {
                                          setEditingMessageId(msg.id);
                                          setEditingMessageText(msg.message);
                                        }}
                                        size="sm"
                                        variant="ghost"
                                        className={`opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0 ${
                                          isOwnMessage 
                                            ? "hover:bg-white/20 text-white" 
                                            : "hover:bg-blue-100 text-blue-700"
                                        }`}
                                        title="Editar mensagem"
                                      >
                                        <Edit2 className="h-3 w-3" />
                                      </Button>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                            {isOwnMessage && (
                              <div
                                className={`${userColor} text-white rounded-full w-8 h-8 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-1`}
                                title={msg.sender}
                              >
                                {initials}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>
                <Separator className="bg-blue-200 mb-4" />
                <div className="flex space-x-2">
                  <Input
                    placeholder="Digite sua mensagem..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        enviarMensagem();
                      }
                    }}
                    className="border-blue-200 focus:border-blue-400 focus:ring-blue-200"
                  />
                  <Button onClick={enviarMensagem} size="icon" className="bg-gradient-to-r from-blue-600 to-violet-500 hover:from-blue-700 hover:to-violet-600 text-white">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Card de Bipagem de Componentes - apenas na linha 16 Litros */}
            {linha === "16 Litros" && (
              <Card className="border-2 border-violet-300 bg-gradient-to-br from-violet-50 to-blue-50 shadow-lg">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-violet-800 text-sm">
                    <ScanLine className="h-4 w-4 text-violet-600" />
                    Bipagem de Componentes
                  </CardTitle>
                  <CardDescription className="text-violet-700 text-xs">
                    Registre o componente em uso (Anel, Fundo, Tampa 170). Aparece no painel do Moderador Componente.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Select value={bipagem16LTipo} onValueChange={setBipagem16LTipo}>
                      <SelectTrigger className="border-violet-200 bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Anel">Anel</SelectItem>
                        <SelectItem value="Fundo">Fundo</SelectItem>
                        <SelectItem value="Tampa 170">Tampa 170</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                      <Input
                        ref={bipagem16LInputRef}
                        placeholder="Escaneie ou digite o código..."
                        value={bipagem16LCodigo}
                        onChange={(e) => setBipagem16LCodigo(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && registrarBipagem16L()}
                        className="border-violet-200 focus:border-violet-400 flex-1"
                      />
                      <Button
                        onClick={registrarBipagem16L}
                        disabled={bipagem16LLoading || !bipagem16LCodigo?.trim()}
                        className="bg-violet-600 hover:bg-violet-700 text-white shrink-0"
                      >
                        {bipagem16LLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Registrar"}
                      </Button>
                    </div>
                    <p className="text-xs text-violet-600">
                      Posicione o cursor no campo e escaneie com a maquininha ou digite o código
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Card de Divergências - Fixo abaixo do Chat */}
            <Card className="border-2 border-red-300 bg-gradient-to-br from-red-50 via-violet-50 to-blue-50 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-red-700">
                  <AlertCircle className="h-5 w-5 text-red-600 animate-pulse" />
                  Divergências
                </CardTitle>
                <CardDescription className="text-red-600 text-xs font-medium">
                  Registre divergências urgentes que precisam de atenção
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Input
                    placeholder="Descreva a divergência..."
                    value={divergenciaInput}
                    onChange={(e) => setDivergenciaInput(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        registrarDivergencia();
                      }
                    }}
                    className="border-red-200 focus:border-red-400 focus:ring-red-200 bg-white"
                  />
                  <Button
                    onClick={registrarDivergencia}
                    className="w-full bg-gradient-to-r from-red-500 to-violet-500 hover:from-red-600 hover:to-violet-600 text-white font-semibold shadow-md hover:shadow-lg transition-all"
                    size="sm"
                  >
                    Registrar Divergência
                  </Button>
                </div>

                {/* Lista de Divergências (apenas pendentes) */}
                {divergencias.filter((div) => div.status === "pendente").length > 0 && (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {divergencias
                      .filter((div) => div.status === "pendente")
                      .map((div) => (
                        <div
                          key={div.id}
                          className="rounded-lg p-3 border-2 bg-white border-red-300 shadow-md animate-pulse transition-all"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge className="bg-red-500 text-white border-red-600 text-xs">
                                  Pendente
                                </Badge>
                                <span className="text-xs text-blue-700">
                                  {div.responsavel}
                                </span>
                              </div>
                              <p className="text-sm mb-1 text-blue-900 font-medium">
                                {div.texto}
                              </p>
                              <p className="text-xs text-blue-600">
                                {div.data}
                              </p>
                            </div>
                            <Button
                              onClick={() => marcarDivergenciaComoFeita(div.id)}
                              size="sm"
                              className="bg-blue-500 hover:bg-blue-600 text-white flex-shrink-0"
                              title="Marcar como resolvida"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {divergencias.filter((div) => div.status === "pendente").length === 0 && (
                  <p className="text-xs text-center text-blue-600 py-4">
                    Nenhuma divergência pendente
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Dialog do Manual */}
            <Dialog open={manualOpen} onOpenChange={setManualOpen}>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-blue-900 flex items-center gap-2 text-xl">
                    <BookOpen className="h-6 w-6 text-blue-600" />
                    Manual de Montagem de Paletes - {linha}
                  </DialogTitle>
                  <DialogDescription className="text-blue-700">
                    Especificações técnicas para diferentes tipos de paletes
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 mt-4">
                  {linha === "16 Litros" ? (
                    <>
                      {/* Palete 177 latas - 16 Litros */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 177 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>Primeira camada com os anéis para cima</li>
                                <li>O resto com o anel para baixo</li>
                                <li>6 camadas</li>
                                <li>Pac com 3 latas na última camada</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imagem177} 
                                alt="Palete 177 latas" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 178 latas - 16 Litros */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 178 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>Primeira camada com os anéis para cima</li>
                                <li>O resto com o anel para baixo</li>
                                <li>6 camadas</li>
                                <li>Pac com 4 latas na última camada no meio</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imagem178} 
                                alt="Palete 178 latas" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 180 latas - 16 Litros */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 180 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>Primeira camada com os anéis para cima</li>
                                <li>O resto com o anel para baixo</li>
                                <li>6 camadas</li>
                                <li>Sem tampa</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imagem180} 
                                alt="Palete 180 latas" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 208 latas - 16 Litros */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 208 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>Anéis para cima</li>
                                <li>Na última camada anel para baixo</li>
                                <li>Papelão na quinta camada</li>
                                <li>7 camadas</li>
                                <li>Pac com 4 latas na quinta camada</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imagem208} 
                                alt="Palete 208 latas" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 210 latas - 16 Litros */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 210 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>Primeira camada com os anéis para cima</li>
                                <li>O resto com o anel para baixo</li>
                                <li>7 camadas</li>
                                <li>Sem tampa</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imagem210} 
                                alt="Palete 210 latas" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  ) : linha === "Híbrido" ? (
                    <>
                      {/* 290 latas - Híbrido */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">290 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>290 latas</li>
                                <li>6 camadas</li>
                                <li>Dois pacotes Bi/plus de 145 tampas</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imgHibrido290} 
                                alt="290 latas - Híbrido" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* 295 latas - Híbrido */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">295 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>295 latas</li>
                                <li>6 camadas</li>
                                <li>Um pacote Plus de 295 tampas</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imgHibrido295} 
                                alt="295 latas - Híbrido" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* 300 latas - Híbrido */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">300 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>300 latas</li>
                                <li>6 camadas</li>
                                <li>Dois pacotes de 150 tampas</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imgHibrido300} 
                                alt="300 latas - Híbrido" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* 320 latas - Híbrido */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">320 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-blue-900">Configuração:</span>
                              </div>
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>320 latas</li>
                                <li>6 camadas</li>
                                <li>Sem tampa</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img 
                                src={imgHibrido320} 
                                alt="320 latas - Híbrido" 
                                className="max-w-full h-auto max-h-64 rounded-lg shadow-md"
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  ) : linha === "1/4" ? (
                    <>
                      {/* Palete 1188 latas - 1/4 */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 1188 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>9 camadas</li>
                                <li>SEM tampa</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img src={imgMontagem1188} alt="Palete 1188 latas" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 1128 latas - 1/4 */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 1128 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>9 camadas</li>
                                <li>5 pacotes de tampas - verificar se é convencional ou não</li>
                                <li>Pacote de tampa escrito 226 tampas Biplus</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img src={imgMontagem1128} alt="Palete 1128 latas" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 1162 latas - 1/4 */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 1162 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>9 camadas</li>
                                <li>2 pacotes de tampa</li>
                                <li>Pacote de 581 tampas</li>
                                <li>EP/GF ou EP/NA</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img src={imgMontagem1162} alt="Palete 1162 latas" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 1030 latas - 1/4 */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 1030 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>8 camadas</li>
                                <li>2 pacotes de tampa</li>
                                <li>Pacote com 515 tampas</li>
                                <li>Verificar se é EP/GF ou EP/NA</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img src={imgMontagem1030} alt="Palete 1030 latas" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 996 latas - 1/4 */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 996 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>8 camadas</li>
                                <li>5 pacotes de tampa - verificar se é convencional ou não</li>
                                <li>Pacote de tampa com 200 tampas</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img src={imgMontagem996} alt="Palete 996 latas" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 1056 latas - 1/4 */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 1056 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>8 camadas</li>
                                <li>SEM tampa</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img src={imgMontagem1056} alt="Palete 1056 latas" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 1320 latas - 1/4 */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 1320 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>10 camadas</li>
                                <li>SEM tampa</li>
                                <li>Suvinil lata TOP</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img src={imgMontagem1320} alt="Palete 1320 latas" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Palete 1012 latas - 1/4 */}
                      <Card className="border-blue-200">
                        <CardHeader>
                          <CardTitle className="text-blue-900">Palete com 1012 latas</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <ul className="space-y-1 text-sm text-blue-700 list-disc list-inside">
                                <li>9 camadas</li>
                                <li>6 tampas convencional</li>
                              </ul>
                            </div>
                            <div className="flex items-center justify-center bg-blue-50 rounded-lg p-4">
                              <img src={imgMontagem1012} alt="Palete 1012 latas" className="max-w-full h-auto max-h-64 rounded-lg shadow-md" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </>
                  ) : (
                    <Card className="border-blue-200">
                      <CardContent className="py-8">
                        <div className="text-center text-blue-700">
                          <p className="text-lg font-semibold mb-2">Manual em desenvolvimento</p>
                          <p className="text-sm">O manual para a linha "{linha}" será adicionado em breve.</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            {/* Botão de Informação */}
            <div className="flex justify-center">
              <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="icon" 
                    className="w-12 h-12 rounded-full bg-blue-500 hover:bg-blue-600 text-white border-blue-600 shadow-lg hover:shadow-xl transition-all"
                    title="Informações"
                  >
                    <Info className="h-6 w-6" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-blue-900">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-500 text-white">
                        <Info className="h-4 w-4" />
                      </div>
                      Informações
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-blue-900">Como Funciona</h4>
                      <div className="space-y-2 pl-2">
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-blue-900">1. Preencha o Formulário</h5>
                          <p className="text-xs text-blue-700">
                            Selecione a etapa, informe o número e adicione observações sobre o estrago.
                          </p>
                        </div>
                        <Separator className="bg-blue-200" />
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-blue-900">2. Registre o Estrago</h5>
                          <p className="text-xs text-blue-700">
                            Clique em "Registrar Estrago" para adicionar ao relatório.
                          </p>
                        </div>
                        <Separator className="bg-blue-200" />
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-blue-900">3. Use o Chat</h5>
                          <p className="text-xs text-blue-700">
                            Comunique-se com a equipe através do chat integrado para melhor coordenação.
                          </p>
                        </div>
                        <Separator className="bg-blue-200" />
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-blue-900">4. Gere o PDF</h5>
                          <p className="text-xs text-blue-700">
                            Após adicionar registros, clique em "Gerar PDF" para criar o relatório completo.
                          </p>
                        </div>
                      </div>
                    </div>
                    <Separator className="bg-blue-200" />
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-blue-900 flex items-center gap-2">
                        <span>💡</span> Dica
                      </h4>
                      <p className="text-xs text-blue-700 pl-6">
                        O relatório em PDF será gerado automaticamente com todos os registros adicionados, 
                        incluindo data, hora e detalhes de cada estrago registrado.
                      </p>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          {/* Formulário */}
          <div className="lg:col-span-2">
            {linha === "Galão" && modoFlash ? (
              <Card className="border-violet-200 bg-violet-50/30">
                <CardHeader>
                  <CardTitle className="text-violet-900 flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    Registro Flash
                  </CardTitle>
                  <CardDescription className="text-violet-700">
                    Marque os estragos por etapa e registre em lote
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2 relative">
                    <Label className="text-violet-900">Nome do Projeto</Label>
                    <div className="relative">
                      <Input
                        ref={flashRotuloInputRef}
                        type="text"
                        placeholder="Digite o nome do projeto ou selecione da lista"
                        value={flashRotulo}
                        onChange={(e) => {
                          setFlashRotulo(e.target.value);
                          if (!rotuloFlashDropdownOpen) setRotuloFlashDropdownOpen(true);
                        }}
                        onFocus={() => setRotuloFlashDropdownOpen(true)}
                        className="border-violet-200 focus:border-violet-400 focus:ring-violet-200"
                      />
                      {rotuloFlashDropdownOpen && (
                        <div
                          ref={flashRotuloDropdownRef}
                          className="absolute z-50 w-full mt-1 bg-white border border-violet-200 rounded-md shadow-lg max-h-60 overflow-auto"
                          style={{ position: "absolute", top: "100%", left: 0, right: 0 }}
                        >
                          {(() => {
                            const textoFiltro = flashRotulo?.trim() || "";
                            const rotuloJaExiste = textoFiltro && rotulosFiltrados.some(
                              (r) => r.toLowerCase() === textoFiltro.toLowerCase()
                            );
                            return (
                              <>
                                {rotulosLoading ? (
                                  <div className="p-3 border-b border-violet-100">
                                    <div className="px-3 py-2 text-sm text-violet-600">Buscando projetos...</div>
                                  </div>
                                ) : rotulosFiltrados.length > 0 ? (
                                  <div className="p-2 border-b border-violet-100">
                                    <div className="text-xs font-semibold text-violet-700 mb-1">
                                      {textoFiltro
                                        ? `Rótulos encontrados (${rotulosFiltrados.length}):`
                                        : `Rótulos salvos (${rotulosFiltrados.length}):`}
                                    </div>
                                    <div className="space-y-1">
                                      {rotulosFiltrados.map((rotulo) => (
                                        <button
                                          key={rotulo}
                                          type="button"
                                          onClick={() => selecionarRotuloFlash(rotulo)}
                                          className="w-full text-left px-3 py-2 text-sm rounded hover:bg-violet-50 transition-colors text-violet-900"
                                        >
                                          {rotulo}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="p-2 border-b border-violet-100">
                                    <div className="px-3 py-2 text-sm text-gray-500">
                                      {textoFiltro
                                        ? `"${flashRotulo}" não encontrado`
                                        : "Nenhum rótulo salvo ainda"}
                                    </div>
                                  </div>
                                )}
                                {textoFiltro && !rotulosLoading && !rotuloJaExiste && (
                                  <div className="p-2">
                                    <Button
                                      type="button"
                                      onClick={async () => {
                                        const rotuloParaAdicionar = flashRotulo.trim();
                                        if (rotuloParaAdicionar) {
                                          await adicionarRotulo(rotuloParaAdicionar);
                                          setFlashRotulo(rotuloParaAdicionar);
                                          setRotuloFlashDropdownOpen(false);
                                        }
                                      }}
                                      className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 w-full flex items-center justify-center gap-1"
                                      size="sm"
                                    >
                                      <Plus className="h-4 w-4" />
                                      Adicionar novo rótulo: &quot;{flashRotulo}&quot;
                                    </Button>
                                  </div>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-violet-900">Etapas</Label>
                    <div className="space-y-3 border border-violet-200 rounded-lg p-4 bg-white">
                      {etapasFlash.map((etapa) => {
                        const count = flashMarcas[etapa] || 0;
                        return (
                          <div
                            key={etapa}
                            className="flex items-center justify-between gap-3 py-2 border-b border-violet-100 last:border-0"
                          >
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 border-violet-300 text-violet-700 hover:bg-violet-100"
                                  onClick={() => alterarMarcaFlash(etapa, -1)}
                                >
                                  <Minus className="h-4 w-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8 border-violet-300 text-violet-700 hover:bg-violet-100"
                                  onClick={() => alterarMarcaFlash(etapa, 1)}
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </div>
                              <span className="text-sm text-violet-900 truncate">{etapa}</span>
                              <span className="text-sm font-mono text-violet-600 ml-2 min-w-[4rem]">
                                {renderizarMarcas(count)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <Button
                    onClick={registrarFlash}
                    className="w-full bg-gradient-to-r from-violet-500 to-orange-500 hover:from-violet-600 hover:to-orange-600 text-white font-semibold"
                    size="lg"
                  >
                    Registrar
                  </Button>
                </CardContent>
              </Card>
            ) : (
            <Card className="border-blue-200">
              <CardHeader>
                <CardTitle className="text-blue-900">Novo Registro de Estrago</CardTitle>
                <CardDescription className="text-blue-700">
                  Preencha os dados abaixo para registrar um estrago na linha de montagem
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="etapa" className="text-blue-900">Etapa onde ocorreu o estrago</Label>
                  <Select
                    value={form.etapa}
                    onValueChange={(value) => handleChange("etapa", value)}
                  >
                    <SelectTrigger id="etapa">
                      <SelectValue placeholder="Selecione a etapa" />
                    </SelectTrigger>
                    <SelectContent>
                      {etapas.map((etapa) => (
                        <SelectItem key={etapa} value={etapa}>
                          {etapa}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="numero" className="text-blue-900">Número (kg) *</Label>
                  <Input
                    id="numero"
                    type="text"
                    placeholder="Digite a quantidade em kg"
                    value={form.numero}
                    onChange={(e) => {
                      let v = e.target.value.replace(/[^\d,.]/g, "");
                      const sep = v.match(/[,.]/);
                      if (sep) {
                        const i = v.indexOf(sep[0]);
                        v = v.slice(0, i + 1) + v.slice(i + 1).replace(/[,.]/g, "");
                      }
                      handleChange("numero", v);
                    }}
                    className="border-blue-200 focus:border-blue-400 focus:ring-blue-200"
                  />
                </div>

                <div className="space-y-2 relative">
                  <Label htmlFor="rotuloLata" className="text-blue-900">Nome do Projeto</Label>
                  <div className="relative">
                    <Input
                      ref={rotuloInputRef}
                      id="rotuloLata"
                      type="text"
                      placeholder="Digite o nome do projeto"
                      value={form.rotuloLata}
                      onChange={(e) => {
                        handleChange("rotuloLata", e.target.value);
                        // Mantém o dropdown aberto quando está digitando
                        if (!rotuloDropdownOpen) {
                          setRotuloDropdownOpen(true);
                        }
                      }}
                      onFocus={() => setRotuloDropdownOpen(true)}
                      className="border-blue-200 focus:border-blue-400 focus:ring-blue-200"
                    />
                    {rotuloDropdownOpen && (
                      <div
                        ref={rotuloDropdownRef}
                        className="absolute z-50 w-full mt-1 bg-white border border-blue-200 rounded-md shadow-lg max-h-60 overflow-auto"
                        style={{ position: 'absolute', top: '100%', left: 0, right: 0 }}
                      >
                        {(() => {
                          const textoFiltro = form.rotuloLata?.trim() || "";
                          
                          // ✅ SOLUÇÃO: Usa sempre rotulosFiltrados (não mistura listas)
                          const rotulosParaMostrar = rotulosFiltrados;
                          
                          // Verifica se o rótulo digitado já existe exatamente
                          const rotuloJaExiste = textoFiltro && rotulosFiltrados.some(
                            (r) => r.toLowerCase() === textoFiltro.toLowerCase()
                          );
                          
                          // Verifica se há resultados da busca
                          const temResultados = rotulosParaMostrar.length > 0;
                          
                          return (
                            <>
                              {rotulosLoading ? (
                                <div className="p-3 border-b border-blue-100">
                                  <div className="px-3 py-2 text-sm text-blue-600">
                                    Buscando projetos...
                                  </div>
                                </div>
                              ) : rotulosFiltrados.length > 0 ? (
                                <div className="p-2 border-b border-blue-100">
                                  <div className="text-xs font-semibold text-blue-700 mb-1">
                                    {textoFiltro 
                                      ? `Projetos encontrados (${rotulosFiltrados.length}):`
                                      : `Projetos salvos (${rotulosFiltrados.length}):`
                                    }
                                  </div>
                                  <div className="space-y-1">
                                    {rotulosFiltrados.map((rotulo) => (
                                      <button
                                        key={rotulo}
                                        type="button"
                                        onClick={() => selecionarRotulo(rotulo)}
                                        className="w-full text-left px-3 py-2 text-sm rounded hover:bg-blue-50 transition-colors text-blue-900"
                                      >
                                        {rotulo}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="p-2 border-b border-blue-100">
                                  <div className="px-3 py-2 text-sm text-gray-500">
                                    {textoFiltro 
                                      ? `"${form.rotuloLata}" não encontrado`
                                      : "Nenhum projeto salvo ainda"
                                    }
                                  </div>
                                </div>
                              )}
                              
                              {/* Mostra botão de adicionar apenas se está digitando, não está carregando e o rótulo não existe exatamente */}
                              {textoFiltro && !rotulosLoading && !rotuloJaExiste && (
                                <div className="p-2">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 text-sm text-gray-600 px-2 py-2 bg-gray-50 rounded border border-gray-200">
                                      {rotulosFiltrados.length === 0 
                                        ? `"${form.rotuloLata}" não encontrado`
                                        : `Adicionar novo projeto: "${form.rotuloLata}"`
                                      }
                                    </div>
                                    <Button
                                      type="button"
                                      onClick={async () => {
                                        // Usa o texto digitado no campo principal
                                        const rotuloParaAdicionar = form.rotuloLata.trim();
                                        if (rotuloParaAdicionar) {
                                          await adicionarRotulo(rotuloParaAdicionar);
                                        }
                                      }}
                                      disabled={rotuloJaExiste}
                                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                                      size="sm"
                                    >
                                      <Plus className="h-4 w-4" />
                                      <span>Adicionar</span>
                                    </Button>
                                  </div>
                                </div>
                              )}
                              
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2 relative">
                  <Label htmlFor="observacao" className="text-blue-900">Observação *</Label>
                  <div className="relative">
                    <Input
                      ref={observacaoInputRef}
                      id="observacao"
                      type="text"
                      placeholder="Descreva o estrago observado"
                      value={form.observacao}
                      onChange={(e) => {
                        handleChange("observacao", e.target.value);
                        if (!observacaoDropdownOpen) setObservacaoDropdownOpen(true);
                      }}
                      onFocus={() => setObservacaoDropdownOpen(true)}
                      className="border-blue-200 focus:border-blue-400 focus:ring-blue-200"
                    />
                    {observacaoDropdownOpen && (
                      <div
                        ref={observacaoDropdownRef}
                        className="absolute z-50 w-full mt-1 bg-white border border-blue-200 rounded-md shadow-lg max-h-60 overflow-auto"
                        style={{ position: "absolute", top: "100%", left: 0, right: 0 }}
                      >
                        {(() => {
                          const textoFiltro = form.observacao?.trim() || "";
                          const obsJaExiste = textoFiltro && observacoesFiltradas.some((o) => o.toLowerCase() === textoFiltro.toLowerCase());
                          return (
                            <>
                              {observacoesLoading ? (
                                <div className="p-3 border-b border-blue-100">
                                  <div className="px-3 py-2 text-sm text-blue-600">Buscando observações...</div>
                                </div>
                              ) : observacoesFiltradas.length > 0 ? (
                                <div className="p-2 border-b border-blue-100">
                                  <div className="text-xs font-semibold text-blue-700 mb-1">
                                    {textoFiltro ? `Observações encontradas (${observacoesFiltradas.length}):` : `Observações salvas (${observacoesFiltradas.length}):`}
                                  </div>
                                  <div className="space-y-1">
                                    {observacoesFiltradas.map((obs) => (
                                      <button
                                        key={obs}
                                        type="button"
                                        onClick={() => selecionarObservacao(obs)}
                                        className="w-full text-left px-3 py-2 text-sm rounded hover:bg-blue-50 transition-colors text-blue-900"
                                      >
                                        {obs}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="p-2 border-b border-blue-100">
                                  <div className="px-3 py-2 text-sm text-gray-500">
                                    {textoFiltro ? `"${form.observacao}" não encontrada` : "Nenhuma observação salva ainda"}
                                  </div>
                                </div>
                              )}
                              {textoFiltro && !observacoesLoading && !obsJaExiste && (
                                <div className="p-2">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 text-sm text-gray-600 px-2 py-2 bg-gray-50 rounded border border-gray-200">
                                      {observacoesFiltradas.length === 0 ? `"${form.observacao}" não encontrada` : `Adicionar nova observação: "${form.observacao}"`}
                                    </div>
                                    <Button
                                      type="button"
                                      onClick={() => adicionarObservacao(form.observacao.trim())}
                                      disabled={obsJaExiste}
                                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                                      size="sm"
                                    >
                                      <Plus className="h-4 w-4" />
                                      <span>Adicionar</span>
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>

                <Button onClick={enviar} className="w-full bg-gradient-to-r from-blue-600 to-violet-500 hover:from-blue-700 hover:to-violet-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5" size="lg">
                  Registrar Estrago
                </Button>
              </CardContent>
            </Card>
            )}

            {/* Lista de Registros */}
            {registros.length > 0 && (() => {
              // Agrupar registros por rótulo
              const registrosAgrupados = registros.reduce((acc, registro) => {
                const rotulo = registro.rotuloLata || "Sem Rótulo";
                if (!acc[rotulo]) {
                  acc[rotulo] = [];
                }
                acc[rotulo].push(registro);
                return acc;
              }, {});

              // Ordenar as chaves (rótulos)
              const rotulosOrdenados = Object.keys(registrosAgrupados).sort((a, b) => {
                if (a === "Sem Rótulo") return 1;
                if (b === "Sem Rótulo") return -1;
                return a.localeCompare(b);
              });

              const totalEstragos = registros.reduce((sum, r) => sum + parseNumero(r.numero), 0);

              return (
                <Card className="mt-6 border-blue-200">
                  <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
                    <div>
                      <CardTitle className="text-blue-900">Registros Adicionados</CardTitle>
                      <CardDescription className="text-blue-700">
                        {registros.length} registro(s) adicionado(s) neste relatório
                      </CardDescription>
                    </div>
                    <div className="text-right flex-shrink-0 rounded-lg bg-blue-50 border border-blue-200 px-4 py-2">
                      <p className="text-xs font-medium text-blue-700 uppercase tracking-wide">Total de Estragos</p>
                      <p className="text-2xl font-bold text-blue-900">{formatNumeroBr(totalEstragos)} kg</p>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {rotulosOrdenados.map((rotulo) => {
                        const registrosDoRotulo = registrosAgrupados[rotulo];
                        const isAberta = pastasAbertas.has(rotulo);
                        const totalLatasEstragadas = registrosDoRotulo.reduce(
                          (sum, r) => sum + parseNumero(r.numero),
                          0
                        );

                        return (
                          <div
                            key={rotulo}
                            className="border border-blue-200 rounded-lg overflow-hidden"
                          >
                            {/* Cabeçalho da Pasta */}
                            <button
                              type="button"
                              onClick={() => {
                                const novasPastas = new Set(pastasAbertas);
                                if (isAberta) {
                                  novasPastas.delete(rotulo);
                                } else {
                                  novasPastas.add(rotulo);
                                }
                                setPastasAbertas(novasPastas);
                              }}
                              className="w-full flex items-center justify-between p-4 bg-blue-100 hover:bg-blue-200 transition-colors text-left"
                            >
                              <div className="flex items-center gap-3">
                                {isAberta ? (
                                  <ChevronDown className="h-5 w-5 text-blue-700" />
                                ) : (
                                  <ChevronRight className="h-5 w-5 text-blue-700" />
                                )}
                                <Folder className="h-5 w-5 text-blue-700" />
                                <span className="font-semibold text-blue-900">{rotulo}</span>
                                <Badge className="bg-blue-200 text-blue-900 border-blue-300">
                                  {formatNumeroBr(totalLatasEstragadas)} kg de estrago
                                </Badge>
                              </div>
                            </button>

                            {/* Conteúdo da Pasta */}
                            {isAberta && (
                              <div className="p-4 space-y-3 bg-white">
                                {registrosDoRotulo.map((registro) => (
                                  <div
                                    key={registro.id}
                                    className={`border rounded-lg p-4 transition-colors relative ${
                                      registro.refugado
                                        ? "border-red-300 bg-red-50 opacity-50"
                                        : "border-blue-200 hover:bg-blue-50"
                                    }`}
                                  >
                                    {/* Overlay de REFUGADO */}
                                    {registro.refugado && (
                                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                        <span className="text-4xl font-extrabold text-red-500 rotate-[-15deg] opacity-80 select-none">
                                          REFUGADO
                                        </span>
                                      </div>
                                    )}
                                    <div className="flex items-start justify-between gap-4">
                                      <div className="flex-1">
                                        <div className="flex items-center space-x-2 mb-2 flex-wrap gap-1">
                                          <Badge className={
                                            registro.refugado
                                              ? "bg-red-100 text-red-900 border-red-300"
                                              : registro.etapa === "Flash"
                                                ? "bg-violet-500 text-white border-violet-600"
                                                : "bg-blue-100 text-blue-900 border-blue-300"
                                          }>{registro.etapa}</Badge>
                                          <span className={`text-sm ${registro.refugado ? "text-red-700" : "text-blue-700"}`}>
                                            Nº {registro.numero} kg
                                          </span>
                                          {registro.operador && (() => {
                                            const operadorColors = getOperadorColor(registro.operador);
                                            return (
                                              <span
                                                className={`text-xs font-semibold px-2 py-1 rounded border ${operadorColors.text} ${operadorColors.bg}`}
                                              >
                                                {registro.operador}
                                              </span>
                                            );
                                          })()}
                                          {/* Botão de Marcar como Refugado - só mostra se usuário tiver permissão */}
                                          {(linhasPodeRefugar === null || (Array.isArray(linhasPodeRefugar) && linhasPodeRefugar.includes(linha))) && (
                                            <Button
                                              onClick={() => marcarComoRefugado(registro.id)}
                                              variant="ghost"
                                              size="sm"
                                              className={`h-7 px-2 text-xs font-medium ${
                                                registro.refugado
                                                  ? "text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                                  : "text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                                              }`}
                                              title={registro.refugado ? "Desmarcar como refugado" : "Marcar como refugado"}
                                            >
                                              <Ban className="h-3 w-3 mr-1" />
                                              {registro.refugado ? "Desmarcar" : "Refugar"}
                                            </Button>
                                          )}
                                        </div>
                                        <p className={`text-sm mb-2 ${registro.refugado ? "text-red-900" : "text-blue-900"}`}>{registro.observacao}</p>
                                        <p className={`text-xs ${registro.refugado ? "text-red-600" : "text-blue-600"}`}>{registro.data}</p>
                                      </div>
                                      <Button
                                        onClick={() => estornarRefugo(registro.id)}
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 flex-shrink-0"
                                        title="Estornar refugo"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Dialog de Histórico de Chat */}
      <Dialog open={historicoChatDialogOpen} onOpenChange={setHistoricoChatDialogOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="text-blue-900">
              Histórico de Mensagens
            </DialogTitle>
            <DialogDescription>
              Histórico completo de mensagens do chat - Linha: {linha}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[70vh] pr-4">
            <div className="space-y-3">
              {historicoMensagens.length === 0 ? (
                <p className="text-center text-blue-700 py-8">
                  Nenhuma mensagem no histórico
                </p>
              ) : (
                historicoMensagens.map((msg) => {
                  const isOwnMessage = msg.sender === userName;
                  const userColor = getUserColor(msg.sender);
                  const initials = getInitials(msg.sender);
                  
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isOwnMessage ? "items-end" : "items-start"
                      }`}
                    >
                      <div className={`flex items-start space-x-2 max-w-[90%] ${
                        isOwnMessage ? "flex-row-reverse space-x-reverse" : ""
                      }`}>
                        {!isOwnMessage && (
                          <div
                            className={`w-8 h-8 rounded-full ${userColor} flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}
                          >
                            {initials}
                          </div>
                        )}
                        <div
                          className={`rounded-lg p-3 ${
                            isOwnMessage
                              ? "bg-blue-500 text-white"
                              : "bg-blue-50 text-blue-900 border border-blue-200"
                          }`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-semibold text-sm">
                              {msg.sender}
                            </span>
                            <span className={`text-xs ml-2 ${
                              isOwnMessage ? "text-blue-100" : "text-blue-600"
                            }`}>
                              {formatMessageDateTime(msg.created_at)}
                            </span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}

