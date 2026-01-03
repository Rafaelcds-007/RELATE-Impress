import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, FileText, AlertTriangle, MessageCircle, BarChart3, Database } from "lucide-react";
import brazilataBackImage from "../imagem/Brazilata.back.png";

const LINHAS = [
  "16 Litros",
  "18 Litros",
  "1/4",
  "Aerossol",
  "Híbrido",
  "Galão",
];

export default function AdminPanel() {
  const navigate = useNavigate();
  const [registrosPorLinha, setRegistrosPorLinha] = useState({});
  const [totalDivergencias, setTotalDivergencias] = useState(0);
  const [divergencias, setDivergencias] = useState([]);
  const [divergenciasDialogOpen, setDivergenciasDialogOpen] = useState(false);
  const [chatsPorLinha, setChatsPorLinha] = useState({});
  const [chatDialogOpen, setChatDialogOpen] = useState(false);
  const [selectedLinhaChat, setSelectedLinhaChat] = useState("");
  const [mensagensChat, setMensagensChat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backupCounts, setBackupCounts] = useState({});

  // Carregar dados do Supabase
  useEffect(() => {
    async function loadAllData() {
      if (!supabase) {
        console.warn("Supabase não configurado");
        setLoading(false);
        return;
      }

      try {
        // Verifica se já está autenticado
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          // Se não está autenticado, faz signIn anônimo
          const { error: authError } = await supabase.auth.signInAnonymously();
          if (authError) {
            console.error("Erro ao autenticar:", authError);
            setLoading(false);
            return;
          }
        }

        // Carregar registros (estragos) por linha e somar o campo "numero"
        const { data: registros, error: registrosError } = await supabase
          .from("registros")
          .select("linha, numero");

        if (!registrosError && registros) {
          const somaPorLinha = {};
          LINHAS.forEach((linha) => {
            const registrosDaLinha = registros.filter((r) => r.linha === linha);
            // Soma o campo "numero" de cada registro (converte para número)
            somaPorLinha[linha] = registrosDaLinha.reduce((soma, reg) => {
              const numero = parseFloat(reg.numero) || 0;
              return soma + numero;
            }, 0);
          });
          setRegistrosPorLinha(somaPorLinha);
        }

        // Carregar divergências
        const { data: divergenciasData, error: divergenciasError } = await supabase
          .from("divergencias")
          .select("*")
          .order("created_at", { ascending: false });

        if (!divergenciasError && divergenciasData) {
          setDivergencias(divergenciasData);
          setTotalDivergencias(divergenciasData.length);
        }

        // Carregar mensagens (chats) por linha
        const { data: mensagens, error: mensagensError } = await supabase
          .from("messages")
          .select("linha, created_at")
          .order("created_at", { ascending: false });

        if (!mensagensError && mensagens) {
          const chats = {};
          LINHAS.forEach((linha) => {
            const mensagensLinha = mensagens.filter((m) => m.linha === linha);
            chats[linha] = {
              count: mensagensLinha.length,
              lastMessage: mensagensLinha[0]?.created_at || null,
            };
          });
          setChatsPorLinha(chats);
        }

        // Carregar contagens dos backups
        const tabelasBackup = [
          "divergencias_backup",
          "estragos_backup",
          "messages_backup",
          "registros_backup",
        ];
        
        const counts = {};
        for (const tabela of tabelasBackup) {
          const { count, error: countError } = await supabase
            .from(tabela)
            .select("*", { count: "exact", head: true });
          
          if (!countError) {
            counts[tabela] = count || 0;
          }
        }
        setBackupCounts(counts);
      } catch (err) {
        console.error("Erro ao carregar dados:", err);
      } finally {
        setLoading(false);
      }
    }

    loadAllData();
  }, []);

  // Função para abrir chat de uma linha
  const handleOpenChat = async (linha) => {
    setSelectedLinhaChat(linha);
    setChatDialogOpen(true);

    if (!supabase) return;

    try {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("linha", linha)
        .order("created_at", { ascending: true });

      if (!error && data) {
        setMensagensChat(data);
      }
    } catch (err) {
      console.error("Erro ao carregar mensagens:", err);
    }
  };

  // Função para formatar data
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Função para navegar para página de backups
  const handleOpenBackups = () => {
    navigate("/admin/backups");
  };

  const totalEstragos = Object.values(registrosPorLinha).reduce((sum, valor) => sum + valor, 0);

  if (loading) {
    return (
      <div 
        className="min-h-screen relative flex items-center justify-center"
        style={{
          backgroundImage: `url(${brazilataBackImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
        }}
      >
        <div className="absolute inset-0 bg-black/20 backdrop-blur-md"></div>
        <div className="relative z-10 text-center">
          <div className="text-white text-xl drop-shadow-lg">Carregando dados...</div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: `url(${brazilataBackImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Overlay com blur radial - nítido no centro, blur nas bordas */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          backdropFilter: 'blur(15px)',
          WebkitBackdropFilter: 'blur(15px)',
          maskImage: 'radial-gradient(ellipse 90% 90% at center, transparent 40%, black 85%)',
          WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at center, transparent 40%, black 85%)',
        }}
      ></div>
      
      {/* Conteúdo com transparência */}
      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={() => navigate("/login")}
              className="border-white/30 bg-white/80 backdrop-blur-sm text-emerald-700 hover:bg-white/90"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <h1 className="text-4xl font-bold text-white drop-shadow-lg">Painel Administrativo</h1>
          </div>
        </div>

        {/* Cards Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Relatórios */}
          <Card
            className="border-2 border-blue-400/50 hover:border-blue-400 transition-colors bg-black/90 backdrop-blur-sm cursor-pointer hover:shadow-lg"
            onClick={() => {
              // Pode expandir para mostrar detalhes
            }}
          >
            <CardHeader>
              <div className="h-12 w-12 bg-blue-500/30 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-blue-400" />
              </div>
              <CardTitle className="text-blue-300">Relatórios de Estragos</CardTitle>
              <CardDescription className="text-blue-200">
                Soma total dos números de estragos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-blue-400 mb-4">{totalEstragos.toFixed(0)}</div>
              <div className="space-y-2">
                {LINHAS.map((linha) => (
                  <div key={linha} className="flex justify-between items-center text-sm">
                    <span className="text-blue-200">{linha}:</span>
                    <Badge variant="outline" className="border-blue-400/50 text-blue-300 bg-blue-500/20">
                      {(registrosPorLinha[linha] || 0).toFixed(0)}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Divergências */}
          <Card
            className="border-2 border-red-400/50 hover:border-red-400 transition-colors bg-black/90 backdrop-blur-sm cursor-pointer hover:shadow-lg"
            onClick={() => setDivergenciasDialogOpen(true)}
          >
            <CardHeader>
              <div className="h-12 w-12 bg-red-500/30 rounded-lg flex items-center justify-center mb-4">
                <AlertTriangle className="h-6 w-6 text-red-400" />
              </div>
              <CardTitle className="text-red-300">Divergências</CardTitle>
              <CardDescription className="text-red-200">
                Total de divergências registradas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-red-400 mb-4">
                {totalDivergencias}
              </div>
              <p className="text-sm text-red-200">
                Clique para ver todas as divergências
              </p>
            </CardContent>
          </Card>

          {/* Card 3: Chats */}
          <Card className="border-2 border-emerald-400/50 hover:border-emerald-400 transition-colors bg-black/90 backdrop-blur-sm">
            <CardHeader>
              <div className="h-12 w-12 bg-emerald-500/30 rounded-lg flex items-center justify-center mb-4">
                <MessageCircle className="h-6 w-6 text-emerald-400" />
              </div>
              <CardTitle className="text-emerald-300">Chats das Linhas</CardTitle>
              <CardDescription className="text-emerald-200">
                Acesse os chats de cada linha
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {LINHAS.map((linha) => {
                  const chatInfo = chatsPorLinha[linha] || { count: 0, lastMessage: null };
                  return (
                    <button
                      key={linha}
                      onClick={() => handleOpenChat(linha)}
                      className="w-full p-3 rounded-lg border-2 border-emerald-400/30 hover:border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 transition-all text-left"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-medium text-emerald-200">{linha}</span>
                        <Badge variant="outline" className="border-emerald-400/50 text-emerald-300 bg-emerald-500/20">
                          {chatInfo.count} mensagens
                        </Badge>
                      </div>
                      {chatInfo.lastMessage && (
                        <p className="text-xs text-emerald-300 mt-1">
                          Última: {formatDate(chatInfo.lastMessage)}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Card 4: Backups */}
          <Card
            className="border-2 border-purple-400/50 hover:border-purple-400 transition-colors bg-black/90 backdrop-blur-sm cursor-pointer hover:shadow-lg"
            onClick={handleOpenBackups}
          >
            <CardHeader>
              <div className="h-12 w-12 bg-purple-500/30 rounded-lg flex items-center justify-center mb-4">
                <Database className="h-6 w-6 text-purple-400" />
              </div>
              <CardTitle className="text-purple-300">Backups</CardTitle>
              <CardDescription className="text-purple-200">
                Visualizar dados em backup
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-purple-400 mb-4">
                {Object.values(backupCounts).reduce((sum, count) => sum + count, 0)}
              </div>
              <p className="text-sm text-purple-200">
                Clique para ver os backups
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Dialog de Divergências */}
        <Dialog open={divergenciasDialogOpen} onOpenChange={setDivergenciasDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-emerald-900">Todas as Divergências</DialogTitle>
            <DialogDescription>
              Lista completa de divergências registradas em todas as linhas
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] pr-4">
            <div className="space-y-4">
              {divergencias.length === 0 ? (
                <p className="text-center text-emerald-700 py-8">
                  Nenhuma divergência registrada
                </p>
              ) : (
                divergencias.map((div) => (
                  <Card key={div.id} className="border-emerald-200">
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                      <div className="font-semibold text-emerald-900">{div.linha}</div>
                      <div className="text-sm text-emerald-600">
                        {formatDate(div.created_at || div.data)}
                      </div>
                        </div>
                        <Badge
                          variant={div.status === "feito" ? "default" : "outline"}
                          className={
                            div.status === "feito"
                              ? "bg-emerald-600"
                              : "border-amber-400 text-amber-700"
                          }
                        >
                          {div.status === "feito" ? "Resolvida" : "Pendente"}
                        </Badge>
                      </div>
                      <p className="text-emerald-700 mt-2">{div.texto}</p>
                      {div.responsavel && (
                        <p className="text-sm text-emerald-600 mt-2">
                          Responsável: {div.responsavel}
                        </p>
                      )}
                      {div.data_resolucao && (
                        <p className="text-sm text-emerald-600 mt-1">
                          Resolvida em: {formatDate(div.data_resolucao)}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
        </Dialog>

        {/* Dialog de Chat */}
        <Dialog open={chatDialogOpen} onOpenChange={setChatDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-emerald-900">
              Chat - {selectedLinhaChat}
            </DialogTitle>
            <DialogDescription>
              Conversas da linha de produção {selectedLinhaChat}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] pr-4">
            <div className="space-y-3">
              {mensagensChat.length === 0 ? (
                <p className="text-center text-emerald-700 py-8">
                  Nenhuma mensagem nesta linha
                </p>
              ) : (
                mensagensChat.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-emerald-50 rounded-lg p-4 border border-emerald-200"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="font-semibold text-emerald-900">{msg.sender}</div>
                      <div className="text-xs text-emerald-600">{formatDate(msg.created_at)}</div>
                    </div>
                    <p className="text-emerald-700">{msg.message}</p>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}



