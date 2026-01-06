import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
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
import { Factory, ArrowLeft, Download, MessageCircle, Send, X, Trash2, Info, CheckCircle2, AlertCircle, Plus, Folder, ChevronDown, ChevronRight } from "lucide-react";
import jsPDF from "jspdf";
import brasilataImage from "@/imagem/brazilata.png.png";

export default function RefugoForm() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const linha = params.get("linha");

  // Redireciona se linha não estiver definida
  useEffect(() => {
    if (!linha) {
      navigate("/login");
    }
  }, [linha, navigate]);

  if (!linha) {
    return null;
  }

  const etapas = [
    "Máquina de Solda",
    "Recravadeira",
    "Final de Linha",
    "Pestanha",
    "Tesoura",
    "Pulmão",
    "Transportadora",
    "Teste",
    "Expansora",
  ];

  const [form, setForm] = useState({
    etapa: etapas[0],
    numero: "",
    rotuloLata: "",
    observacao: "",
  });

  const [chatMessages, setChatMessages] = useState([]);

  const [chatInput, setChatInput] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [divergenciaInput, setDivergenciaInput] = useState("");
  const [divergencias, setDivergencias] = useState([]);
  const [registros, setRegistros] = useState([]);
  const [newMessageCount, setNewMessageCount] = useState(0);
  const [lastReadMessageId, setLastReadMessageId] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const userName = localStorage.getItem("userName") || "Operador";
  const messagesEndRef = useRef(null);
  const scrollAreaRef = useRef(null);
  const [rotulosSalvos, setRotulosSalvos] = useState([]);
  const [rotuloDropdownOpen, setRotuloDropdownOpen] = useState(false);
  const [novoRotuloInput, setNovoRotuloInput] = useState("");
  const rotuloInputRef = useRef(null);
  const rotuloDropdownRef = useRef(null);
  const [pastasAbertas, setPastasAbertas] = useState(new Set());

  // Função para gerar cor única baseada no nome do usuário
  function getUserColor(senderName) {
    const colors = [
      "bg-blue-500",
      "bg-green-500",
      "bg-purple-500",
      "bg-pink-500",
      "bg-indigo-500",
      "bg-yellow-500",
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
      // Garante que o campo rotuloLata existe (compatibilidade com rascunhos antigos)
      setForm({
        etapa: savedForm.etapa || etapas[0],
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

    // NÃO restaurar divergências do localStorage quando Supabase está disponível
    // localStorage só é usado como fallback offline (nunca como fonte principal)

    // Carregar rótulos salvos
    const rotulosKey = `rotulos-salvos-${linha}`;
    const rotulosCarregados = loadWithExpiry(rotulosKey);
    if (rotulosCarregados && Array.isArray(rotulosCarregados)) {
      setRotulosSalvos(rotulosCarregados);
    } else {
      // Inicializar com array vazio se não houver rótulos salvos
      setRotulosSalvos([]);
    }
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
          alert(`Erro de autenticação: ${error.message}. Verifique a configuração do Supabase.`);
          return;
        }

        if (data?.user) {
          console.log("✅ Autenticação anônima bem-sucedida:", data.user.id);
          setIsAuthenticated(true);
        }
      } catch (err) {
        console.error("❌ Erro inesperado na autenticação:", err);
        alert(`Erro ao autenticar: ${err.message}`);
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
        if (messages.length > 0 && chatOpen) {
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
      .channel(`messages-${linha}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `linha=eq.${linha}`,
        },
        (payload) => {
          console.log("Mensagem recebida:", payload.new);
          const newMessage = payload.new;
          const isOwnMessage = newMessage.sender === userName;
          
          // Evita duplicação verificando se a mensagem já existe
          setChatMessages((prev) => {
            const exists = prev.some((msg) => msg.id === payload.new.id);
            if (exists) {
              console.log("Mensagem já existe, ignorando duplicata");
              return prev;
            }
            
            // Se o chat estiver fechado e não for mensagem própria, adicionar notificação
            if (!chatOpen && !isOwnMessage) {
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
            
            // Se o chat estiver aberto, marcar como lida
            if (chatOpen) {
              setLastReadMessageId(newMessage.id);
              setNewMessageCount(0);
            }
            
            return [...prev, newMessage];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [linha, chatOpen, userName, isAuthenticated]);

  // ========================================
  // REALTIME - Sincronização de Registros entre dispositivos
  // ========================================
  useEffect(() => {
    if (!supabase || !isAuthenticated) {
      return;
    }

    console.log("🔄 Configurando Realtime para registros");

    const channel = supabase
      .channel("registros-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "registros",
        },
        (payload) => {
          console.log("📝 Novo registro recebido via Realtime:", payload.new);
          const novoRegistro = payload.new;
          
          // Filtra apenas registros da linha atual
          if (novoRegistro.linha !== linha) {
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
          };

          // Adiciona o novo registro (evita duplicação)
          setRegistros((prev) => {
            const exists = prev.some((reg) => reg.id === registroFormatado.id);
            if (exists) {
              console.log("⚠️ Registro já existe, ignorando duplicata");
              return prev;
            }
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
        },
        (payload) => {
          console.log("🗑️ Registro deletado via Realtime:", payload.old);
          const registroDeletado = payload.old;
          
          // Filtra apenas registros da linha atual
          if (registroDeletado.linha !== linha) {
            return;
          }
          
          // Remove o registro da lista local
          setRegistros((prev) => prev.filter((reg) => reg.id !== registroDeletado.id));
        }
      )
      .subscribe();

    return () => {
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

    let channel = null;

    // 🔥 espera a sessão existir antes de configurar o listener
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        console.warn("⚠️ Sessão não encontrada, Realtime de divergências não será configurado");
        return;
      }

      channel = supabase
        .channel("divergencias-realtime")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "divergencias",
          },
          (payload) => {
            console.log("⚠️ Nova divergência recebida via Realtime:", payload.new);
            const novaDivergencia = payload.new;
            
            // Filtra apenas divergências da linha atual
            if (novaDivergencia.linha !== linha) {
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
          },
          (payload) => {
            console.log("✏️ Divergência atualizada via Realtime:", payload);
            console.log("✏️ Payload.new:", payload.new);
            console.log("✏️ Payload.old:", payload.old);
            
            const divergenciaAtualizada = payload.new;
            
            // Filtra apenas divergências da linha atual
            if (divergenciaAtualizada.linha !== linha) {
              console.log(`⚠️ Ignorando divergência de outra linha: ${divergenciaAtualizada.linha} (atual: ${linha})`);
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

            console.log("✏️ Divergência atualizada via Realtime:", divergenciaAtualizadaFormatada);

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
        .subscribe();
    });

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [supabase, linha]);

  // Quando o chat abre, marcar todas as mensagens como lidas
  useEffect(() => {
    if (chatOpen && chatMessages.length > 0) {
      setLastReadMessageId(chatMessages[chatMessages.length - 1].id);
      setNewMessageCount(0);
    }
  }, [chatOpen, chatMessages]);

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
    if (chatOpen && chatMessages.length > 0) {
      scrollToBottom();
    }
  }, [chatOpen]);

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
  function adicionarRotulo() {
    const rotulo = novoRotuloInput.trim();
    if (rotulo && !rotulosSalvos.includes(rotulo)) {
      const novosRotulos = [...rotulosSalvos, rotulo];
      setRotulosSalvos(novosRotulos);
      const rotulosKey = `rotulos-salvos-${linha}`;
      saveWithExpiry(rotulosKey, novosRotulos, 365 * 24 * 60 * 60 * 1000); // Salva por 1 ano
      handleChange("rotuloLata", rotulo);
      setNovoRotuloInput("");
      setRotuloDropdownOpen(false);
    } else if (rotulo && rotulosSalvos.includes(rotulo)) {
      // Se o rótulo já existe, apenas seleciona ele
      handleChange("rotuloLata", rotulo);
      setNovoRotuloInput("");
      setRotuloDropdownOpen(false);
    }
  }

  // Função para selecionar um rótulo salvo
  function selecionarRotulo(rotulo) {
    handleChange("rotuloLata", rotulo);
    setRotuloDropdownOpen(false);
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
      alert("Por favor, preencha todos os campos obrigatórios.");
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
    };

    // Se o Supabase estiver configurado, salva no banco
    if (supabase && isAuthenticated) {
      try {
        const registroParaBanco = {
          linha,
          etapa: form.etapa,
          numero: form.numero,
          rotulo_lata: form.rotuloLata || "",
          observacao: form.observacao,
          data: dataString,
        };

        const { error } = await supabase
          .from("registros")
          .insert(registroParaBanco);

        if (error) {
          console.error("❌ Erro ao salvar registro no Supabase:", error);
          // Ainda adiciona localmente mesmo se der erro
          setRegistros([...registros, novoRegistroLocal]);
          alert("Registro adicionado localmente, mas não foi sincronizado. Verifique a conexão.");
        } else {
          console.log("✅ Registro salvo no Supabase com sucesso");
          // Não adiciona localmente aqui, o Realtime vai adicionar
        }
      } catch (err) {
        console.error("❌ Erro inesperado ao salvar registro:", err);
        // Fallback: adiciona localmente
        setRegistros([...registros, novoRegistroLocal]);
        alert("Registro adicionado localmente, mas não foi sincronizado. Verifique a conexão.");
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

    alert("Registro adicionado com sucesso!");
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
          alert("Registro removido localmente, mas não foi sincronizado. Verifique a conexão.");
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

  async function registrarDivergencia() {
    if (!divergenciaInput.trim()) {
      alert("Por favor, digite a divergência antes de registrar.");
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
          alert("Erro ao salvar divergência. Verifique a conexão e tente novamente.");
          return;
        }

        console.log("✅ Divergência salva no Supabase com sucesso");
        // NÃO adiciona localmente - o Realtime vai adicionar
        // Limpa o rascunho após INSERT bem-sucedido
        remove(`draft-divergencias-${linha}`);
        setDivergenciaInput("");
      } catch (err) {
        console.error("❌ Erro inesperado ao salvar divergência:", err);
        alert("Erro ao salvar divergência. Tente novamente.");
      }
    } else {
      // Se não tiver Supabase configurado
      alert("⚠️ Supabase não configurado. Configure as variáveis de ambiente para usar divergências.");
      setDivergenciaInput("");
    }
  }

  async function marcarDivergenciaComoFeita(divergenciaId) {
    console.log("🗑️ Deletando divergência com ID:", divergenciaId, typeof divergenciaId);

    if (!supabase) {
      alert("⚠️ Supabase não configurado. Configure as variáveis de ambiente.");
      return;
    }

    // Confirmação antes de deletar
    if (!confirm("Tem certeza que deseja deletar esta divergência?")) {
      return;
    }

    const divergenciaParaDeletar = divergencias.find((div) => div.id === divergenciaId);
    
    if (!divergenciaParaDeletar) {
      console.error("❌ Divergência não encontrada localmente com ID:", divergenciaId);
      alert("Erro: Divergência não encontrada.");
      return;
    }

    // Remove localmente primeiro (otimista) - desaparece da UI imediatamente
    setDivergencias((prev) => prev.filter((div) => div.id !== divergenciaId));

    try {
      // Verifica sessão antes de deletar
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        console.warn("⚠️ Sessão não encontrada, tentando reautenticar...");
        const { error: authError } = await supabase.auth.signInAnonymously();
        if (authError) {
          console.error("❌ Erro ao reautenticar:", authError);
          // Reverte a remoção local se a autenticação falhar
          setDivergencias((prev) => [...prev, divergenciaParaDeletar]);
          alert("Erro de autenticação. Tente novamente.");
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

      console.log("📤 Enviando DELETE para Supabase, ID:", divergenciaId);
      const { error } = await supabase
        .from("divergencias")
        .delete()
        .eq("id", divergenciaId);

      if (error) {
        console.error("❌ Erro ao deletar divergência no Supabase:", error);
        console.error("Detalhes do erro:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        // Reverte a remoção local se o DELETE falhar
        setDivergencias((prev) => [...prev, divergenciaParaDeletar]);
        alert(`Erro ao deletar divergência: ${error.message}`);
        return;
      }

      console.log("✅ Divergência deletada do Supabase com sucesso");
      // Limpa o rascunho após DELETE bem-sucedido
      remove(`draft-divergencias-${linha}`);
    } catch (err) {
      console.error("❌ Erro inesperado ao deletar divergência:", err);
      // Reverte a remoção local se houver erro
      setDivergencias((prev) => [...prev, divergenciaParaDeletar]);
      alert(`Erro ao deletar divergência: ${err.message}`);
    }
  }

  async function enviarMensagem() {
    if (!chatInput.trim()) return;
    if (!linha) return;

    // Verifica autenticação antes de enviar
    if (!supabase) {
      alert("⚠️ Supabase não configurado!\n\nPara o chat funcionar, configure as variáveis de ambiente no Vercel:\n\n1. Acesse o painel do Vercel\n2. Vá em Settings → Environment Variables\n3. Adicione:\n   - VITE_SUPABASE_URL\n   - VITE_SUPABASE_ANON_KEY\n4. Faça um redeploy\n\nConsulte VERCEL_SETUP.md para mais detalhes.");
      return;
    }

    if (!isAuthenticated) {
      alert("Usuário não autenticado. Aguarde alguns instantes e tente novamente.");
      return;
    }

    // Verifica se realmente está autenticado (verificação dupla)
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      console.warn("⚠️ Sessão não encontrada, tentando reautenticar...");
      const { error: authError } = await supabase.auth.signInAnonymously();
      if (authError) {
        console.error("❌ Erro ao reautenticar:", authError);
        alert(`Erro de autenticação: ${authError.message}`);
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
        
        alert(errorMsg);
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
      alert(`Erro inesperado: ${err.message}`);
    }
  }

  // Função auxiliar para gerar resumo por etapa e rótulo
  // Soma o número de latas estragadas (campo "numero") ao invés de contar registros
  function gerarResumo(registros) {
    const resumoMap = {};

    registros.forEach((r) => {
      const etapa = r.etapa;
      const rotulo = r.rotuloLata || "Sem rótulo";
      // Converte o campo "numero" para número e soma (usa 0 se não for um número válido)
      const numeroLatas = Number(r.numero) || 0;

      if (!resumoMap[etapa]) {
        resumoMap[etapa] = {
          etapa,
          total: 0,
          rotulos: {},
        };
      }

      // Soma o número de latas estragadas ao total da etapa
      resumoMap[etapa].total += numeroLatas;

      if (!resumoMap[etapa].rotulos[rotulo]) {
        resumoMap[etapa].rotulos[rotulo] = 0;
      }
      // Soma o número de latas estragadas para este rótulo
      resumoMap[etapa].rotulos[rotulo] += numeroLatas;
    });

    return Object.values(resumoMap);
  }

  function gerarPDF() {
    if (registros.length === 0) {
      alert("Não há registros para gerar o PDF.");
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let y = 20;

    // ===== LOGO =====
    // Logo posicionada no canto superior direito, mantendo proporções corretas
    try {
      // Posição: x no canto direito (largura da página - largura da logo - margem), y no topo
      // Dimensões ajustadas: largura reduzida e altura proporcional para não distorcer
      // A logo é mais larga que alta, então mantendo proporção aproximada de 4:1
      doc.addImage(brasilataImage, "PNG", pageWidth - 125, 0.5, 40, 35);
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
    const totalGeral = registros.reduce((sum, r) => sum + (Number(r.numero) || 0), 0);
    doc.setFontSize(13);
    doc.setFont(undefined, "bold");
    doc.text(`Total de Latas Estragadas: ${totalGeral}`, 20, y);
    y += 10;
    
    doc.line(20, y, pageWidth - 20, y);
    y += 10;

    // ===== RESUMO =====
    doc.setFontSize(13);
    doc.setFont(undefined, "bold");
    doc.text("Resumo de Estragos (por Etapa e Rótulo)", 20, y);
    y += 8;

    const resumo = gerarResumo(registros);

    doc.setFontSize(10);
    doc.setFont(undefined, "normal");

    resumo.forEach((item) => {
      doc.setFont(undefined, "bold");
      doc.text(`${item.etapa} — Total: ${item.total}`, 20, y);
      y += 6;

      doc.setFont(undefined, "normal");
      Object.entries(item.rotulos).forEach(([rotulo, total]) => {
        doc.text(`• ${rotulo}: ${total}`, 25, y);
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
      doc.text(`Número: ${r.numero}`, 25, y); y += 5;
      doc.text(`Rótulo: ${r.rotuloLata || "-"}`, 25, y); y += 5;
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

    doc.save(`relatorio-estragos-${linha}.pdf`);
  }

  return (
    <div className="min-h-screen bg-emerald-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 border-b border-emerald-200 bg-white/90 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="flex items-center space-x-2 text-emerald-700 hover:text-emerald-900 transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Voltar</span>
          </Link>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Factory className="h-8 w-8 text-emerald-600" />
              <div>
                <h1 className="text-xl font-bold text-emerald-900">Registro de Estragos</h1>
                <p className="text-sm text-emerald-700">Linha: {linha}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Dialog open={chatOpen} onOpenChange={setChatOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="relative border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-400">
                  <MessageCircle className="h-5 w-5" />
                  {newMessageCount > 0 && (
                    <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center bg-red-500 text-white">
                      {newMessageCount > 9 ? "9+" : newMessageCount}
                    </Badge>
                  )}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md h-[600px] flex flex-col">
                <DialogHeader>
                  <DialogTitle className="text-emerald-900">Chat de Comunicação</DialogTitle>
                  <DialogDescription className="text-emerald-700">
                    Comunique-se com a equipe enquanto preenche o relatório
                    {userName && (
                      <span className="block mt-1 text-xs font-medium text-emerald-700">
                        Você está logado como: <span className="text-emerald-900 font-semibold">{userName}</span>
                      </span>
                    )}
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea ref={scrollAreaRef} className="flex-1 pr-4">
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
                          <div className="flex items-start space-x-2 max-w-[80%]">
                            {!isOwnMessage && (
                              <div
                                className={`${userColor} text-white rounded-full w-8 h-8 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-1`}
                                title={msg.sender}
                              >
                                {initials}
                              </div>
                            )}
                            <div
                              className={`rounded-lg p-3 ${
                                isOwnMessage
                                  ? "bg-gradient-to-r from-emerald-600 to-amber-500 text-white"
                                  : `bg-emerald-50 border-l-4 ${userColor.replace("bg-", "border-")}`
                              }`}
                            >
                              {!isOwnMessage && (
                                <p className="text-sm font-medium mb-1 text-emerald-900">
                                  {msg.sender}
                                </p>
                              )}
                              <p className={`text-sm ${isOwnMessage ? "text-white" : "text-emerald-900"}`}>
                                {msg.message}
                              </p>
                              <p className={`text-xs mt-1 ${isOwnMessage ? "text-white/80" : "text-emerald-700"}`}>
                                {formatMessageDateTime(msg.created_at, msg.time)}
                              </p>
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
                <Separator className="bg-emerald-200" />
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
                    className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-200"
                  />
                  <Button onClick={enviarMensagem} size="icon" className="bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            {registros.length > 0 && (
              <Button onClick={gerarPDF} variant="outline" className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-400">
                <Download className="h-4 w-4 mr-2" />
                Gerar PDF ({registros.length})
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Formulário */}
          <div className="lg:col-span-2">
            <Card className="border-emerald-200">
              <CardHeader>
                <CardTitle className="text-emerald-900">Novo Registro de Estrago</CardTitle>
                <CardDescription className="text-emerald-700">
                  Preencha os dados abaixo para registrar um estrago na linha de montagem
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="etapa" className="text-emerald-900">Etapa onde ocorreu o estrago</Label>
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
                  <Label htmlFor="numero" className="text-emerald-900">Número *</Label>
                  <Input
                    id="numero"
                    type="text"
                    placeholder="Digite o número do estrago"
                    value={form.numero}
                    onChange={(e) => {
                      const apenasNumeros = e.target.value.replace(/\D/g, "");
                      handleChange("numero", apenasNumeros);
                    }}
                    className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-200"
                  />
                </div>

                <div className="space-y-2 relative">
                  <Label htmlFor="rotuloLata" className="text-emerald-900">Rótulo Lata</Label>
                  <div className="relative">
                    <Input
                      ref={rotuloInputRef}
                      id="rotuloLata"
                      type="text"
                      placeholder="Digite o rótulo da lata estragada"
                      value={form.rotuloLata}
                      onChange={(e) => handleChange("rotuloLata", e.target.value)}
                      onFocus={() => setRotuloDropdownOpen(true)}
                      className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-200 pr-10"
                    />
                    {rotuloDropdownOpen && (
                      <div
                        ref={rotuloDropdownRef}
                        className="absolute z-50 w-full mt-1 bg-white border border-emerald-200 rounded-md shadow-lg max-h-60 overflow-auto"
                      >
                        {rotulosSalvos.length > 0 && (
                          <div className="p-2 border-b border-emerald-100">
                            <div className="text-xs font-semibold text-emerald-700 mb-1">Rótulos salvos:</div>
                            <div className="space-y-1">
                              {rotulosSalvos
                                .filter((rotulo) =>
                                  rotulo.toLowerCase().includes(form.rotuloLata.toLowerCase())
                                )
                                .map((rotulo, index) => (
                                  <button
                                    key={index}
                                    type="button"
                                    onClick={() => selecionarRotulo(rotulo)}
                                    className="w-full text-left px-3 py-2 text-sm rounded hover:bg-emerald-50 transition-colors"
                                  >
                                    {rotulo}
                                  </button>
                                ))}
                              {rotulosSalvos.filter((rotulo) =>
                                rotulo.toLowerCase().includes(form.rotuloLata.toLowerCase())
                              ).length === 0 && form.rotuloLata && (
                                <div className="px-3 py-2 text-sm text-gray-500">
                                  Nenhum rótulo encontrado
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                        <div className="p-2 border-t border-emerald-100">
                          <div className="text-xs font-semibold text-emerald-700 mb-2">Adicionar novo rótulo:</div>
                          <div className="flex gap-2">
                            <Input
                              type="text"
                              placeholder="Digite o novo rótulo"
                              value={novoRotuloInput}
                              onChange={(e) => setNovoRotuloInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  adicionarRotulo();
                                }
                              }}
                              className="flex-1 text-sm border-emerald-200 focus:border-emerald-400 focus:ring-emerald-200"
                            />
                            <Button
                              type="button"
                              onClick={adicionarRotulo}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3"
                              size="sm"
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="observacao" className="text-emerald-900">Observação *</Label>
                  <Input
                    id="observacao"
                    type="text"
                    placeholder="Descreva o estrago observado"
                    value={form.observacao}
                    onChange={(e) => handleChange("observacao", e.target.value)}
                    className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-200"
                  />
                </div>

                <Button onClick={enviar} className="w-full bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5" size="lg">
                  Registrar Estrago
                </Button>
              </CardContent>
            </Card>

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

              return (
                <Card className="mt-6 border-emerald-200">
                  <CardHeader>
                    <CardTitle className="text-emerald-900">Registros Adicionados</CardTitle>
                    <CardDescription className="text-emerald-700">
                      {registros.length} registro(s) adicionado(s) neste relatório
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {rotulosOrdenados.map((rotulo) => {
                        const registrosDoRotulo = registrosAgrupados[rotulo];
                        const isAberta = pastasAbertas.has(rotulo);
                        const totalRegistros = registrosDoRotulo.length;

                        return (
                          <div
                            key={rotulo}
                            className="border border-emerald-200 rounded-lg overflow-hidden"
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
                              className="w-full flex items-center justify-between p-4 bg-emerald-100 hover:bg-emerald-200 transition-colors text-left"
                            >
                              <div className="flex items-center gap-3">
                                {isAberta ? (
                                  <ChevronDown className="h-5 w-5 text-emerald-700" />
                                ) : (
                                  <ChevronRight className="h-5 w-5 text-emerald-700" />
                                )}
                                <Folder className="h-5 w-5 text-emerald-700" />
                                <span className="font-semibold text-emerald-900">{rotulo}</span>
                                <Badge className="bg-emerald-200 text-emerald-900 border-emerald-300">
                                  {totalRegistros} {totalRegistros === 1 ? "registro" : "registros"}
                                </Badge>
                              </div>
                            </button>

                            {/* Conteúdo da Pasta */}
                            {isAberta && (
                              <div className="p-4 space-y-3 bg-white">
                                {registrosDoRotulo.map((registro) => (
                                  <div
                                    key={registro.id}
                                    className="border border-emerald-200 rounded-lg p-4 hover:bg-emerald-50 transition-colors"
                                  >
                                    <div className="flex items-start justify-between gap-4">
                                      <div className="flex-1">
                                        <div className="flex items-center space-x-2 mb-2">
                                          <Badge className="bg-emerald-100 text-emerald-900 border-emerald-300">{registro.etapa}</Badge>
                                          <span className="text-sm text-emerald-700">
                                            Nº {registro.numero}
                                          </span>
                                        </div>
                                        <p className="text-sm mb-2 text-emerald-900">{registro.observacao}</p>
                                        <p className="text-xs text-emerald-600">{registro.data}</p>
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

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Card de Divergências */}
            <Card className="sticky top-24 border-2 border-red-300 bg-gradient-to-br from-red-50 via-amber-50 to-emerald-50 shadow-lg">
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
                    className="w-full bg-gradient-to-r from-red-500 to-amber-500 hover:from-red-600 hover:to-amber-600 text-white font-semibold shadow-md hover:shadow-lg transition-all"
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
                                <span className="text-xs text-emerald-700">
                                  {div.responsavel}
                                </span>
                              </div>
                              <p className="text-sm mb-1 text-emerald-900 font-medium">
                                {div.texto}
                              </p>
                              <p className="text-xs text-emerald-600">
                                {div.data}
                              </p>
                            </div>
                            <Button
                              onClick={() => marcarDivergenciaComoFeita(div.id)}
                              size="sm"
                              className="bg-red-500 hover:bg-red-600 text-white flex-shrink-0"
                              title="Deletar divergência"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {divergencias.filter((div) => div.status === "pendente").length === 0 && (
                  <p className="text-xs text-center text-emerald-600 py-4">
                    Nenhuma divergência pendente
                  </p>
                )}
              </CardContent>
            </Card>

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
                    <DialogTitle className="flex items-center gap-2 text-emerald-900">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-500 text-white">
                        <Info className="h-4 w-4" />
                      </div>
                      Informações
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-emerald-900">Como Funciona</h4>
                      <div className="space-y-2 pl-2">
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-emerald-900">1. Preencha o Formulário</h5>
                          <p className="text-xs text-emerald-700">
                            Selecione a etapa, informe o número e adicione observações sobre o estrago.
                          </p>
                        </div>
                        <Separator className="bg-emerald-200" />
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-emerald-900">2. Registre o Estrago</h5>
                          <p className="text-xs text-emerald-700">
                            Clique em "Registrar Estrago" para adicionar ao relatório.
                          </p>
                        </div>
                        <Separator className="bg-emerald-200" />
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-emerald-900">3. Use o Chat</h5>
                          <p className="text-xs text-emerald-700">
                            Comunique-se com a equipe através do chat integrado para melhor coordenação.
                          </p>
                        </div>
                        <Separator className="bg-emerald-200" />
                        <div className="space-y-1">
                          <h5 className="font-semibold text-xs text-emerald-900">4. Gere o PDF</h5>
                          <p className="text-xs text-emerald-700">
                            Após adicionar registros, clique em "Gerar PDF" para criar o relatório completo.
                          </p>
                        </div>
                      </div>
                    </div>
                    <Separator className="bg-emerald-200" />
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-emerald-900 flex items-center gap-2">
                        <span>💡</span> Dica
                      </h4>
                      <p className="text-xs text-emerald-700 pl-6">
                        O relatório em PDF será gerado automaticamente com todos os registros adicionados, 
                        incluindo data, hora e detalhes de cada estrago registrado.
                      </p>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

