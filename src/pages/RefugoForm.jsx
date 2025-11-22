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

  useEffect(() => {
    // Verifica se linha existe e se Supabase está configurado
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    if (!linha || !supabaseUrl || !supabase) {
      return;
    }

    // Carregar mensagens ao abrir
    async function loadMessages() {
      try {
        const { data, error } = await supabase
          .from("messages")
          .select("*")
          .eq("linha", linha)
          .order("created_at", { ascending: true });
        
        if (error) {
          console.error("Erro ao carregar mensagens:", error);
          return;
        }
        
        setChatMessages(data || []);
      } catch (error) {
        console.error("Erro ao carregar mensagens:", error);
      }
    }
    loadMessages();

    // Realtime listener
    try {
      const channel = supabase
        .channel("chat-" + linha)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `linha=eq.${linha}`,
          },
          (payload) => {
            // Evita duplicação verificando se a mensagem já existe
            setChatMessages((prev) => {
              const exists = prev.some((msg) => msg.id === payload.new.id);
              if (exists) return prev;
              return [...prev, payload.new];
            });
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } catch (error) {
      console.error("Erro ao configurar realtime:", error);
    }
  }, [linha]);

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
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    if (!chatInput.trim()) return;
    
    if (!linha || !supabaseUrl || !supabase) {
      // Se Supabase não estiver configurado, adiciona mensagem localmente
      const novaMensagem = {
        id: Date.now(),
        sender: "Operador",
        message: chatInput,
        created_at: new Date().toISOString(),
        time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      };
      setChatMessages((prev) => [...prev, novaMensagem]);
      setChatInput("");
      return;
    }
    
    try {
      const novaMensagem = {
        linha,
        sender: "Operador",
        message: chatInput,
      };
      const { error } = await supabase.from("messages").insert(novaMensagem);
      
      if (error) {
        console.error("Erro ao enviar mensagem:", error);
        alert("Erro ao enviar mensagem. Verifique a configuração do Supabase.");
        return;
      }
      
      setChatInput("");
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error);
      alert("Erro ao enviar mensagem. Verifique a configuração do Supabase.");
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="flex items-center space-x-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Voltar</span>
          </Link>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Factory className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-xl font-bold text-foreground">Registro de Estragos</h1>
                <p className="text-sm text-muted-foreground">Linha: {linha}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Dialog open={chatOpen} onOpenChange={setChatOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="icon" className="relative">
                  <MessageCircle className="h-5 w-5" />
                  {chatMessages.length > 1 && (
                    <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center">
                      {chatMessages.length - 1}
                    </Badge>
                  )}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md h-[600px] flex flex-col">
                <DialogHeader>
                  <DialogTitle>Chat de Comunicação</DialogTitle>
                  <DialogDescription>
                    Comunique-se com a equipe enquanto preenche o relatório
                  </DialogDescription>
                </DialogHeader>
                <ScrollArea className="flex-1 pr-4">
                  <div className="space-y-4">
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          msg.sender === "Operador" ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`rounded-lg p-3 max-w-[80%] ${
                            msg.sender === "Operador"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          <p className="text-sm font-medium mb-1">{msg.sender}</p>
                          <p className="text-sm">{msg.message}</p>
                          <p className="text-xs mt-1 opacity-70">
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
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                <Separator />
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
                  />
                  <Button onClick={enviarMensagem} size="icon">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            {registros.length > 0 && (
              <Button onClick={gerarPDF} variant="outline">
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
            <Card>
              <CardHeader>
                <CardTitle>Novo Registro de Estrago</CardTitle>
                <CardDescription>
                  Preencha os dados abaixo para registrar um estrago na linha de montagem
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="etapa">Etapa onde ocorreu o estrago</Label>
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
                  <Label htmlFor="numero">Número *</Label>
                  <Input
                    id="numero"
                    type="text"
                    placeholder="Digite o número do estrago"
                    value={form.numero}
                    onChange={(e) => handleChange("numero", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="observacao">Observação *</Label>
                  <Input
                    id="observacao"
                    type="text"
                    placeholder="Descreva o estrago observado"
                    value={form.observacao}
                    onChange={(e) => handleChange("observacao", e.target.value)}
                  />
                </div>

                <Button onClick={enviar} className="w-full" size="lg">
                  Registrar Estrago
                </Button>
              </CardContent>
            </Card>

            {/* Lista de Registros */}
            {registros.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Registros Adicionados</CardTitle>
                  <CardDescription>
                    {registros.length} registro(s) adicionado(s) neste relatório
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {registros.map((registro) => (
                      <div
                        key={registro.id}
                        className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <Badge variant="secondary">{registro.etapa}</Badge>
                              <span className="text-sm text-muted-foreground">
                                Nº {registro.numero}
                              </span>
                            </div>
                            <p className="text-sm mb-2">{registro.observacao}</p>
                            <p className="text-xs text-muted-foreground">{registro.data}</p>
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
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Como Funciona</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm">1. Preencha o Formulário</h4>
                  <p className="text-xs text-muted-foreground">
                    Selecione a etapa, informe o número e adicione observações sobre o estrago.
                  </p>
                </div>
                <Separator />
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm">2. Registre o Estrago</h4>
                  <p className="text-xs text-muted-foreground">
                    Clique em "Registrar Estrago" para adicionar ao relatório.
                  </p>
                </div>
                <Separator />
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm">3. Use o Chat</h4>
                  <p className="text-xs text-muted-foreground">
                    Comunique-se com a equipe através do chat integrado para melhor coordenação.
                  </p>
                </div>
                <Separator />
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm">4. Gere o PDF</h4>
                  <p className="text-xs text-muted-foreground">
                    Após adicionar registros, clique em "Gerar PDF" para criar o relatório completo.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="mt-6 bg-primary/5 border-primary/20">
              <CardHeader>
                <CardTitle className="text-sm">💡 Dica</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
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

