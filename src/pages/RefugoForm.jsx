import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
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
import { Factory, ArrowLeft, Download, MessageCircle, Send, X } from "lucide-react";
import jsPDF from "jspdf";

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
  ];

  const [form, setForm] = useState({
    etapa: etapas[0],
    numero: "",
    observacao: "",
  });

  const [chatMessages, setChatMessages] = useState([]);

  const [chatInput, setChatInput] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [registros, setRegistros] = useState([]);
  const [newMessageCount, setNewMessageCount] = useState(0);
  const [lastReadMessageId, setLastReadMessageId] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const userName = localStorage.getItem("userName") || "Operador";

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

  // Quando o chat abre, marcar todas as mensagens como lidas
  useEffect(() => {
    if (chatOpen && chatMessages.length > 0) {
      setLastReadMessageId(chatMessages[chatMessages.length - 1].id);
      setNewMessageCount(0);
    }
  }, [chatOpen, chatMessages]);

  function handleChange(field, value) {
    setForm({ ...form, [field]: value });
  }

  function enviar() {
    if (!form.numero || !form.observacao) {
      alert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    const novoRegistro = {
      id: Date.now(),
      linha,
      etapa: form.etapa,
      numero: form.numero,
      observacao: form.observacao,
      data: new Date().toLocaleString("pt-BR"),
    };

    setRegistros([...registros, novoRegistro]);

    // Limpa o formulário
    setForm({
      etapa: etapas[0],
      numero: "",
      observacao: "",
    });

    alert("Registro adicionado com sucesso!");
  }

  async function enviarMensagem() {
    if (!chatInput.trim()) return;
    if (!linha) return;

    // Verifica autenticação antes de enviar
    if (!supabase) {
      alert("Supabase não configurado");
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
    } catch (err) {
      console.error("❌ Erro inesperado:", err);
      alert(`Erro inesperado: ${err.message}`);
    }
  }

  function gerarPDF() {
    if (registros.length === 0) {
      alert("Não há registros para gerar o PDF. Adicione pelo menos um registro primeiro.");
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 20;

    // Título
    doc.setFontSize(18);
    doc.text("Relatório de Estragos - Linha de Montagem", pageWidth / 2, yPosition, {
      align: "center",
    });
    yPosition += 10;

    // Linha
    doc.setFontSize(14);
    doc.text(`Linha: ${linha}`, pageWidth / 2, yPosition, { align: "center" });
    yPosition += 15;

    // Data do relatório
    doc.setFontSize(10);
    doc.text(
      `Data do Relatório: ${new Date().toLocaleString("pt-BR")}`,
      pageWidth / 2,
      yPosition,
      { align: "center" }
    );
    yPosition += 15;

    // Separador
    doc.line(20, yPosition, pageWidth - 20, yPosition);
    yPosition += 10;

    // Registros
    doc.setFontSize(12);
    registros.forEach((registro, index) => {
      if (yPosition > pageHeight - 40) {
        doc.addPage();
        yPosition = 20;
      }

      doc.setFontSize(12);
      doc.setFont(undefined, "bold");
      doc.text(`Registro ${index + 1}:`, 20, yPosition);
      yPosition += 7;

      doc.setFont(undefined, "normal");
      doc.setFontSize(10);
      doc.text(`Etapa: ${registro.etapa}`, 25, yPosition);
      yPosition += 6;
      doc.text(`Número: ${registro.numero}`, 25, yPosition);
      yPosition += 6;
      doc.text(`Observação: ${registro.observacao}`, 25, yPosition);
      yPosition += 6;
      doc.text(`Data/Hora: ${registro.data}`, 25, yPosition);
      yPosition += 10;

      if (index < registros.length - 1) {
        doc.line(20, yPosition, pageWidth - 20, yPosition);
        yPosition += 5;
      }
    });

    // Rodapé
    const totalPages = doc.internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.text(
        `Página ${i} de ${totalPages}`,
        pageWidth / 2,
        pageHeight - 10,
        { align: "center" }
      );
    }

    doc.save(`relatorio-estragos-${linha}-${new Date().toISOString().split("T")[0]}.pdf`);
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
                <ScrollArea className="flex-1 pr-4">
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
                                {msg.created_at
                                  ? new Date(msg.created_at).toLocaleTimeString("pt-BR", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : msg.time || new Date().toLocaleTimeString("pt-BR", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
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
                    onChange={(e) => handleChange("numero", e.target.value)}
                    className="border-emerald-200 focus:border-emerald-400 focus:ring-emerald-200"
                  />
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
            {registros.length > 0 && (
              <Card className="mt-6 border-emerald-200">
                <CardHeader>
                  <CardTitle className="text-emerald-900">Registros Adicionados</CardTitle>
                  <CardDescription className="text-emerald-700">
                    {registros.length} registro(s) adicionado(s) neste relatório
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {registros.map((registro) => (
                      <div
                        key={registro.id}
                        className="border border-emerald-200 rounded-lg p-4 hover:bg-emerald-50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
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
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar - Info */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24 border-emerald-200">
              <CardHeader>
                <CardTitle className="text-emerald-900">Como Funciona</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm text-emerald-900">1. Preencha o Formulário</h4>
                  <p className="text-xs text-emerald-700">
                    Selecione a etapa, informe o número e adicione observações sobre o estrago.
                  </p>
                </div>
                <Separator className="bg-emerald-200" />
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm text-emerald-900">2. Registre o Estrago</h4>
                  <p className="text-xs text-emerald-700">
                    Clique em "Registrar Estrago" para adicionar ao relatório.
                  </p>
                </div>
                <Separator className="bg-emerald-200" />
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm text-emerald-900">3. Use o Chat</h4>
                  <p className="text-xs text-emerald-700">
                    Comunique-se com a equipe através do chat integrado para melhor coordenação.
                  </p>
                </div>
                <Separator className="bg-emerald-200" />
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm text-emerald-900">4. Gere o PDF</h4>
                  <p className="text-xs text-emerald-700">
                    Após adicionar registros, clique em "Gerar PDF" para criar o relatório completo.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="mt-6 bg-emerald-50 border-emerald-200">
              <CardHeader>
                <CardTitle className="text-sm text-emerald-900">💡 Dica</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-emerald-700">
                  O relatório em PDF será gerado automaticamente com todos os registros adicionados, 
                  incluindo data, hora e detalhes de cada estrago registrado.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

