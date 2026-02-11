import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { removerPDFsDuplicadosAntigos, removerPDFsDuplicadosTodasLinhas, removerPDFsMesesAnteriores } from "@/lib/relatoriosUtils";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, FileText, AlertTriangle, MessageCircle, BarChart3, Database, CheckCircle, FileUp, Download, Calendar, TrendingUp, History, Folder, Scale, Archive } from "lucide-react";
import brazilataBackImage from "../imagem/Brazilata.back.png";
import { useAlert } from "@/contexts/AlertContext";

const LINHAS = [
  "16 Litros",
  "18 Litros",
  "1/4",
  "Aerossol",
  "Híbrido",
  "Galão",
];

// ⚠️ IMPORTANTE: Nome do bucket no Supabase Storage (case-sensitive)
// DEVE ser exatamente igual ao nome criado no Supabase Dashboard
const PDF_BUCKET = 'relatorios-pdf';

export default function AdminPanel() {
  const navigate = useNavigate();
  const { showAlert } = useAlert();
  const [registrosPorLinha, setRegistrosPorLinha] = useState({});
  const [totalDivergencias, setTotalDivergencias] = useState(0);
  const [divergencias, setDivergencias] = useState([]);
  const [divergenciasResolvidas, setDivergenciasResolvidas] = useState([]);
  const [divergenciasDialogOpen, setDivergenciasDialogOpen] = useState(false);
  const [divergenciasResolvidasDialogOpen, setDivergenciasResolvidasDialogOpen] = useState(false);
  const [chatsPorLinha, setChatsPorLinha] = useState({});
  const [chatDialogOpen, setChatDialogOpen] = useState(false);
  const [selectedLinhaChat, setSelectedLinhaChat] = useState("");
  const [mensagensChat, setMensagensChat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backupCounts, setBackupCounts] = useState({});
  const [relatoriosDialogOpen, setRelatoriosDialogOpen] = useState(false);
  const [relatorios, setRelatorios] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadLinha, setUploadLinha] = useState(LINHAS[0]);
  const [filtroLinhaRelatorios, setFiltroLinhaRelatorios] = useState("Todas");
  const [relatoriosViewMode, setRelatoriosViewMode] = useState("main"); // 'main' | 'backup'
  const [relatoriosBackup, setRelatoriosBackup] = useState([]);
  const [historicoChatDialogOpen, setHistoricoChatDialogOpen] = useState(false);
  const [historicoMensagens, setHistoricoMensagens] = useState([]);
  const [historicoLinha, setHistoricoLinha] = useState("todas");
  const [licencaDialogOpen, setLicencaDialogOpen] = useState(false);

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

        // Carregar divergências pendentes
        const { data: divergenciasData, error: divergenciasError } = await supabase
          .from("divergencias")
          .select("*")
          .eq("status", "pendente")
          .order("created_at", { ascending: false });

        if (!divergenciasError && divergenciasData) {
          setDivergencias(divergenciasData);
          setTotalDivergencias(divergenciasData.length);
        }

        // Carregar divergências resolvidas (mesma tabela, filtro por status)
        const { data: resolvidasData, error: resolvidasError } = await supabase
          .from("divergencias")
          .select("*")
          .eq("status", "resolvido")
          .order("data_resolucao", { ascending: false })
          .order("created_at", { ascending: false });

        if (!resolvidasError && resolvidasData) {
          setDivergenciasResolvidas(resolvidasData);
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

  // Função para abrir histórico de chat
  const handleOpenHistoricoChat = async () => {
    setHistoricoLinha("todas");
    setHistoricoChatDialogOpen(true);
    await carregarHistoricoMensagens("todas");
  };

  // Função para carregar histórico de mensagens
  const carregarHistoricoMensagens = async (linhaFiltro) => {
    if (!supabase) return;

    try {
      let query = supabase
        .from("messages_backup")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);

      // Se não for "todas", filtra por linha
      if (linhaFiltro !== "todas") {
        query = query.eq("linha", linhaFiltro);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Erro ao carregar histórico de mensagens:", error);
        setHistoricoMensagens([]);
      } else {
        setHistoricoMensagens(data || []);
      }
    } catch (err) {
      console.error("Erro ao carregar histórico:", err);
      setHistoricoMensagens([]);
    }
  };

  // Função para mudar o filtro de linha no histórico
  const handleMudarFiltroLinhaHistorico = async (novaLinha) => {
    setHistoricoLinha(novaLinha);
    await carregarHistoricoMensagens(novaLinha);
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

  // Função para carregar relatórios do Supabase
  const loadRelatorios = async () => {
    if (!supabase) {
      console.warn("⚠️ Supabase não configurado");
      return;
    }

    try {
      console.log("🔄 Carregando relatórios do Supabase...");
      const { data, error } = await supabase
        .from("relatorios")
        .select("*")
        .or("backup.is.null,backup.eq.false")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("❌ Erro ao carregar relatórios:", error);
        showAlert(`Erro ao carregar relatórios: ${error.message}`);
        return;
      }

      // Apagar PDFs de meses anteriores (a partir do dia 2 de cada mês)
      try {
        await removerPDFsMesesAnteriores(supabase, PDF_BUCKET);
      } catch (err) {
        console.warn("Limpeza de meses anteriores:", err);
      }

      // Mover duplicados para backup (mesma data + mesma linha): manter só o mais recente
      try {
        await removerPDFsDuplicadosTodasLinhas(supabase, PDF_BUCKET);
        // Recarregar apenas relatórios principais (não backup)
        const { data: dataDepois } = await supabase
          .from("relatorios")
          .select("*")
          .or("backup.is.null,backup.eq.false")
          .order("created_at", { ascending: false });
        if (dataDepois) {
          setRelatorios(dataDepois);
        } else {
          setRelatorios(data ? data.filter((r) => !r.backup) : []);
        }
      } catch (cleanupErr) {
        console.warn("Limpeza de duplicados:", cleanupErr);
        const mainData = (data || []).filter((r) => !r.backup);
        setRelatorios(mainData);
      }
    } catch (err) {
      console.error("❌ Erro inesperado ao carregar relatórios:", err);
      showAlert(`Erro ao carregar relatórios: ${err.message}`);
    }
  };

  const loadRelatoriosBackup = async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from("relatorios")
        .select("*")
        .eq("backup", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      setRelatoriosBackup(data || []);
    } catch (err) {
      console.error("Erro ao carregar backup:", err);
      setRelatoriosBackup([]);
    }
  };

  // Função para fazer upload de PDF
  const handleUploadPDF = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !supabase) return;

    // Verificar se é PDF
    if (file.type !== "application/pdf") {
      showAlert("Por favor, selecione um arquivo PDF.");
      return;
    }

    setUploading(true);

    try {
      // Gerar nome único para o arquivo
      const fileName = `${Date.now()}_${file.name}`;
      const caminho = `pdfs/${fileName}`;

      // 🟢 PASSO 1: Upload do PDF para Storage
      const { error: uploadError } = await supabase.storage
        .from(PDF_BUCKET)
        .upload(caminho, file, {
          upsert: true,
          contentType: 'application/pdf',
        });

      if (uploadError) {
        console.error("Erro ao fazer upload:", uploadError);
        // Erro comum: nome do bucket diferente
        if (uploadError.message?.includes("Bucket not found") || uploadError.message?.includes("not found")) {
          showAlert(`❌ Erro: Bucket "${PDF_BUCKET}" não encontrado!\n\nVerifique:\n1. O bucket foi criado no Supabase Dashboard?\n2. O nome do bucket no código (constante PDF_BUCKET) está igual ao nome no Supabase?\n3. O nome é exatamente "relatorios-pdf" (minúsculas, com hífen)?`);
        } else {
          showAlert(`Erro ao fazer upload: ${uploadError.message}`);
        }
        setUploading(false);
        return;
      }

      // 🟢 PASSO 2: Salvar metadados na tabela relatorios
      // Storage guarda o arquivo, tabela guarda informações sobre o arquivo
      const { error: insertError } = await supabase
        .from("relatorios")
        .insert({
          nome: file.name,
          caminho: caminho,
          linha: filtroLinhaRelatorios === "Todas" ? "Geral" : filtroLinhaRelatorios,
        });

      if (insertError) {
        console.error("Erro ao salvar metadados:", insertError);
        showAlert(`Erro ao salvar metadados: ${insertError.message}`);
        setUploading(false);
        return;
      }

      const linhaParaLimpeza = filtroLinhaRelatorios === "Todas" ? "Geral" : filtroLinhaRelatorios;
      try {
        await removerPDFsDuplicadosAntigos(supabase, linhaParaLimpeza, PDF_BUCKET);
      } catch (err) {
        console.warn("Não foi possível remover PDFs duplicados:", err);
      }

      // Recarregar lista de relatórios
      await loadRelatorios();
      showAlert("PDF enviado com sucesso!");
    } catch (err) {
      console.error("Erro ao fazer upload:", err);
      showAlert(`Erro ao fazer upload: ${err.message}`);
    } finally {
      setUploading(false);
      // Limpar input
      event.target.value = "";
    }
  };

  // Função para agrupar relatórios por data
  const agruparPorData = (relatorios) => {
    const agrupados = {};
    
    if (!relatorios || relatorios.length === 0) {
      return agrupados;
    }

    relatorios.forEach((relatorio) => {
      if (!relatorio.created_at) {
        console.warn("⚠️ Relatório sem created_at:", relatorio);
        return;
      }

      const data = new Date(relatorio.created_at);
      const dataFormatada = data.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });

      if (!agrupados[dataFormatada]) {
        agrupados[dataFormatada] = [];
      }
      agrupados[dataFormatada].push(relatorio);
    });

    return agrupados;
  };

  // Agrupa relatórios por pasta (linha); relatórios sem linha conhecida vão para "Geral"
  const agruparPorLinha = (relatorios) => {
    const porLinha = {};
    if (!relatorios || relatorios.length === 0) return porLinha;
    relatorios.forEach((r) => {
      const linha = r.linha && LINHAS.includes(r.linha) ? r.linha : "Geral";
      if (!porLinha[linha]) porLinha[linha] = [];
      porLinha[linha].push(r);
    });
    return porLinha;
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
      className="min-h-screen relative overflow-x-hidden"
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
      <div className="relative z-10 container mx-auto px-3 sm:px-4 py-4 sm:py-8 max-w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="flex items-center space-x-2 sm:space-x-4 flex-1 min-w-0">
            <Button
              variant="outline"
              onClick={() => navigate("/login")}
              className="border-white/30 bg-white/80 backdrop-blur-sm text-emerald-700 hover:bg-white/90 text-sm sm:text-base flex-shrink-0"
            >
              <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Voltar</span>
            </Button>
            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white drop-shadow-lg truncate min-w-0">Painel Administrativo</h1>
          </div>
          
          {/* Botão central - Visualizar Gráficos */}
          <div className="flex items-center justify-center w-full sm:w-auto">
            <Button
              variant="outline"
              onClick={() => navigate("/admin/graphs")}
              className="border-white/30 bg-white/80 backdrop-blur-sm text-emerald-700 hover:bg-white/90 text-sm sm:text-base flex-shrink-0 shadow-lg"
            >
              <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              Visualizar Gráficos
            </Button>
          </div>

          {/* Botão direito - Relatórios + Sobre/Licença */}
          <div className="flex items-center justify-end flex-1 min-w-0 gap-2">
            <Button
              variant="outline"
              onClick={() => setLicencaDialogOpen(true)}
              className="border-white/30 bg-white/80 backdrop-blur-sm text-emerald-700 hover:bg-white/90 text-sm sm:text-base flex-shrink-0"
              title="Sobre / Licença"
            >
              <Scale className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Licença</span>
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                setRelatoriosDialogOpen(true);
                await loadRelatorios();
              }}
              className="border-white/30 bg-white/80 backdrop-blur-sm text-emerald-700 hover:bg-white/90 text-sm sm:text-base w-full sm:w-auto flex-shrink-0"
            >
              <FileText className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              Relatórios
            </Button>
          </div>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {/* Card 1: Relatórios */}
          <Card
            className="border-2 border-blue-400/50 hover:border-blue-400 transition-colors bg-black/90 backdrop-blur-sm cursor-pointer hover:shadow-lg"
            onClick={() => {
              // Pode expandir para mostrar detalhes
            }}
          >
            <CardHeader>
              <div className="h-10 w-10 sm:h-12 sm:w-12 bg-blue-500/30 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
                <BarChart3 className="h-5 w-5 sm:h-6 sm:w-6 text-blue-400" />
              </div>
              <CardTitle className="text-blue-300 text-base sm:text-lg">Relatórios de Estragos</CardTitle>
              <CardDescription className="text-blue-200 text-xs sm:text-sm">
                Soma total dos números de estragos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-bold text-blue-400 mb-3 sm:mb-4">{totalEstragos.toFixed(0)}</div>
              <div className="space-y-1.5 sm:space-y-2">
                {LINHAS.map((linha) => (
                  <div key={linha} className="flex justify-between items-center text-xs sm:text-sm">
                    <span className="text-blue-200 truncate mr-2">{linha}:</span>
                    <Badge variant="outline" className="border-blue-400/50 text-blue-300 bg-blue-500/20 flex-shrink-0">
                      {(registrosPorLinha[linha] || 0).toFixed(0)}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Divergências Pendentes */}
          <Card
            className="border-2 border-red-400/50 hover:border-red-400 transition-colors bg-black/90 backdrop-blur-sm cursor-pointer hover:shadow-lg"
            onClick={() => setDivergenciasDialogOpen(true)}
          >
            <CardHeader>
              <div className="h-10 w-10 sm:h-12 sm:w-12 bg-red-500/30 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
                <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6 text-red-400" />
              </div>
              <CardTitle className="text-red-300 text-base sm:text-lg">Divergências Pendentes</CardTitle>
              <CardDescription className="text-red-200 text-xs sm:text-sm">
                Total de divergências pendentes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-bold text-red-400 mb-3 sm:mb-4">
                {totalDivergencias}
              </div>
              <p className="text-xs sm:text-sm text-red-200">
                Clique para ver todas as divergências pendentes
              </p>
            </CardContent>
          </Card>

          {/* Card 3: Divergências Resolvidas */}
          <Card
            className="border-2 border-green-400/50 hover:border-green-400 transition-colors bg-black/90 backdrop-blur-sm cursor-pointer hover:shadow-lg"
            onClick={() => setDivergenciasResolvidasDialogOpen(true)}
          >
            <CardHeader>
              <div className="h-10 w-10 sm:h-12 sm:w-12 bg-green-500/30 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
                <CheckCircle className="h-5 w-5 sm:h-6 sm:w-6 text-green-400" />
              </div>
              <CardTitle className="text-green-300 text-base sm:text-lg">Divergências Resolvidas</CardTitle>
              <CardDescription className="text-green-200 text-xs sm:text-sm">
                Total de divergências resolvidas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-bold text-green-400 mb-3 sm:mb-4">
                {divergenciasResolvidas.length}
              </div>
              <p className="text-xs sm:text-sm text-green-200">
                Clique para ver todas as divergências resolvidas
              </p>
            </CardContent>
          </Card>

          {/* Card 4: Chats */}
          <Card className="border-2 border-emerald-400/50 hover:border-emerald-400 transition-colors bg-black/90 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 bg-emerald-500/30 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
                    <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-400" />
                  </div>
                  <CardTitle className="text-emerald-300 text-base sm:text-lg">Chats das Linhas</CardTitle>
                  <CardDescription className="text-emerald-200 text-xs sm:text-sm">
                    Acesse os chats de cada linha
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenHistoricoChat}
                  className="border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 hover:text-emerald-100 text-xs flex items-center gap-1.5"
                  title="Ver histórico de mensagens"
                >
                  <History className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Histórico</span>
                </Button>
              </div>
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

          {/* Card 5: Backups */}
          <Card
            className="border-2 border-purple-400/50 hover:border-purple-400 transition-colors bg-black/90 backdrop-blur-sm cursor-pointer hover:shadow-lg"
            onClick={handleOpenBackups}
          >
            <CardHeader>
              <div className="h-10 w-10 sm:h-12 sm:w-12 bg-purple-500/30 rounded-lg flex items-center justify-center mb-3 sm:mb-4">
                <Database className="h-5 w-5 sm:h-6 sm:w-6 text-purple-400" />
              </div>
              <CardTitle className="text-purple-300 text-base sm:text-lg">Backups</CardTitle>
              <CardDescription className="text-purple-200 text-xs sm:text-sm">
                Visualizar dados em backup
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-bold text-purple-400 mb-3 sm:mb-4">
                {Object.values(backupCounts).reduce((sum, count) => sum + count, 0)}
              </div>
              <p className="text-xs sm:text-sm text-purple-200">
                Clique para ver os backups
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Dialog de Divergências Pendentes */}
        <Dialog open={divergenciasDialogOpen} onOpenChange={setDivergenciasDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-red-900">Divergências Pendentes</DialogTitle>
            <DialogDescription>
              Lista de divergências pendentes que precisam de atenção
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] pr-4">
            <div className="space-y-4">
              {divergencias.length === 0 ? (
                <p className="text-center text-red-700 py-8">
                  Nenhuma divergência pendente
                </p>
              ) : (
                divergencias.map((div) => (
                  <Card key={div.id} className="border-red-200">
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                      <div className="font-semibold text-red-900">{div.linha}</div>
                      <div className="text-sm text-red-600">
                        {formatDate(div.created_at || div.data)}
                      </div>
                        </div>
                        <Badge
                          variant="outline"
                          className="border-amber-400 text-amber-700"
                        >
                          Pendente
                        </Badge>
                      </div>
                      <p className="text-red-700 mt-2">{div.texto}</p>
                      {div.responsavel && (
                        <p className="text-sm text-red-600 mt-2">
                          Responsável: {div.responsavel}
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

        {/* Dialog de Divergências Resolvidas */}
        <Dialog open={divergenciasResolvidasDialogOpen} onOpenChange={setDivergenciasResolvidasDialogOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-green-900">Divergências Resolvidas</DialogTitle>
            <DialogDescription>
              Lista de divergências que foram resolvidas
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[60vh] pr-4">
            <div className="space-y-4">
              {divergenciasResolvidas.length === 0 ? (
                <p className="text-center text-green-700 py-8">
                  Nenhuma divergência resolvida ainda
                </p>
              ) : (
                divergenciasResolvidas.map((div) => (
                  <Card key={div.id} className="border-green-200">
                    <CardContent className="pt-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                      <div className="font-semibold text-green-900">{div.linha}</div>
                      <div className="text-sm text-green-600">
                        Registrada em: {formatDate(div.created_at || div.data)}
                      </div>
                      </div>
                        <Badge
                          variant="default"
                          className="bg-green-600 text-white"
                        >
                          Resolvida
                        </Badge>
                      </div>
                      <p className="text-green-700 mt-2">{div.texto}</p>
                      {div.responsavel && (
                        <p className="text-sm text-green-600 mt-2">
                          Responsável: {div.responsavel}
                        </p>
                      )}
                      {div.data_resolucao && (
                        <p className="text-sm text-green-600 mt-1 font-semibold">
                          Resolvida em: {div.data_resolucao}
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

        {/* Dialog de Histórico de Chat */}
        <Dialog open={historicoChatDialogOpen} onOpenChange={setHistoricoChatDialogOpen}>
          <DialogContent className="sm:max-w-4xl max-h-[85vh]">
            <DialogHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <DialogTitle className="text-emerald-900">
                    Histórico de Mensagens
                  </DialogTitle>
                  <DialogDescription>
                    Histórico completo de mensagens do chat
                  </DialogDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={historicoLinha} onValueChange={handleMudarFiltroLinhaHistorico}>
                    <SelectTrigger className="w-[180px] bg-white border-emerald-300 text-emerald-900">
                      <SelectValue placeholder="Selecione a linha" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="todas" className="text-emerald-900">
                        Todas as Linhas
                      </SelectItem>
                      {LINHAS.map((linha) => (
                        <SelectItem
                          key={linha}
                          value={linha}
                          className="text-emerald-900"
                        >
                          {linha}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="h-[70vh] pr-4">
              <div className="space-y-3">
                {historicoMensagens.length === 0 ? (
                  <p className="text-center text-emerald-700 py-8">
                    Nenhuma mensagem no histórico
                  </p>
                ) : (
                  historicoMensagens.map((msg) => (
                    <div
                      key={msg.id}
                      className="bg-emerald-50 rounded-lg p-4 border border-emerald-200"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-semibold text-emerald-900">{msg.sender}</div>
                        <div className="text-xs text-emerald-600">{formatDate(msg.created_at)}</div>
                      </div>
                      <div className="text-sm text-emerald-700 mb-1">
                        <span className="font-medium">Linha:</span> {msg.linha}
                      </div>
                      <p className="text-emerald-700">{msg.message}</p>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* Dialog de Relatórios PDF */}
        <Dialog 
          open={relatoriosDialogOpen} 
          onOpenChange={(open) => {
            setRelatoriosDialogOpen(open);
            if (open) {
              loadRelatorios();
              setRelatoriosViewMode("main");
            }
          }}
        >
          <DialogContent className="sm:max-w-4xl max-h-[85vh]">
            <DialogHeader>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <DialogTitle className="text-emerald-900">Relatórios PDF</DialogTitle>
                  <DialogDescription>
                    Gerencie e visualize os relatórios PDF organizados por pasta (linha) e por data
                  </DialogDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-shrink-0 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                  onClick={() => {
                    if (relatoriosViewMode === "main") {
                      setRelatoriosViewMode("backup");
                      loadRelatoriosBackup();
                    } else {
                      setRelatoriosViewMode("main");
                    }
                  }}
                >
                  <Archive className="h-4 w-4 mr-1.5" />
                  {relatoriosViewMode === "main" ? "Backup" : "Voltar"}
                </Button>
              </div>
            </DialogHeader>
            
            {relatoriosViewMode === "main" && (
            <>
            {/* Filtro por linha + upload */}
            <div className="mb-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-emerald-800">Filtrar por linha:</span>
                <Select value={filtroLinhaRelatorios} onValueChange={setFiltroLinhaRelatorios}>
                  <SelectTrigger className="w-[180px] border-emerald-300 text-emerald-800">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Todas">Todas</SelectItem>
                    {LINHAS.map((l) => (
                      <SelectItem key={l} value={l}>{l}</SelectItem>
                    ))}
                    <SelectItem value="Geral">Geral</SelectItem>
                  </SelectContent>
                </Select>
                {filtroLinhaRelatorios !== "Todas" && (
                  <span className="text-xs text-emerald-600">(novos PDFs serão salvos em &quot;{filtroLinhaRelatorios}&quot;)</span>
                )}
              </div>
              <label className="flex items-center justify-center w-full p-3 border-2 border-dashed border-emerald-300 rounded-lg cursor-pointer hover:bg-emerald-50 transition-colors">
                <FileUp className="h-5 w-5 mr-2 text-emerald-600" />
                <span className="text-emerald-700 font-medium">
                  {uploading ? "Enviando..." : "Adicionar PDF"}
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleUploadPDF}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

            {/* Lista de PDFs principais (respeitando o filtro por linha) */}
            {(() => {
              const filteredRelatorios = filtroLinhaRelatorios === "Todas"
                ? relatorios
                : relatorios.filter((r) => (r.linha && LINHAS.includes(r.linha) ? r.linha : "Geral") === filtroLinhaRelatorios);
              return (
            <ScrollArea className="h-[55vh] pr-4">
              {filteredRelatorios.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p className="font-medium">
                    {relatorios.length === 0
                      ? "Nenhum relatório PDF encontrado"
                      : `Nenhum relatório na linha "${filtroLinhaRelatorios}"`}
                  </p>
                  <p className="text-sm mt-2">
                    {relatorios.length === 0
                      ? 'Clique em "Adicionar PDF" acima para enviar um relatório'
                      : 'Altere o filtro para "Todas" ou escolha outra linha'}
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Ordem: linhas em LINHAS, depois "Geral"; com filtro, só a linha selecionada tem itens */}
                  {[...LINHAS, "Geral"]
                    .filter((linha) => {
                      const lista = agruparPorLinha(filteredRelatorios)[linha];
                      return lista && lista.length > 0;
                    })
                    .map((linha) => {
                      const listaDaLinha = agruparPorLinha(filteredRelatorios)[linha];
                      const porData = agruparPorData(listaDaLinha);
                      return (
                        <div key={linha} className="space-y-3">
                          {/* Pasta (cabeçalho da linha) */}
                          <div className="flex items-center space-x-2 pb-2 border-b-2 border-emerald-400 bg-emerald-50/50 rounded-t-lg px-3 py-2">
                            <Folder className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-bold text-lg text-emerald-900">{linha}</h3>
                            <Badge variant="outline" className="border-emerald-400 text-emerald-700 bg-white">
                              {listaDaLinha.length} {listaDaLinha.length === 1 ? "relatório" : "relatórios"}
                            </Badge>
                          </div>
                          {/* Dentro da pasta: agrupado por data */}
                          <div className="pl-2 space-y-4">
                            {Object.entries(porData)
                              .sort((a, b) => {
                                const dateA = a[1][0]?.created_at ? new Date(a[1][0].created_at) : new Date(0);
                                const dateB = b[1][0]?.created_at ? new Date(b[1][0].created_at) : new Date(0);
                                return dateB - dateA;
                              })
                              .map(([dataFormatada, relatoriosData]) => (
                                <div key={`${linha}-${dataFormatada}`} className="space-y-2">
                                  <div className="flex items-center space-x-2 text-sm text-emerald-700">
                                    <Calendar className="h-4 w-4" />
                                    <span className="font-medium">{dataFormatada}</span>
                                    <Badge variant="outline" className="border-emerald-300 text-emerald-600 text-xs">
                                      {relatoriosData.length} {relatoriosData.length === 1 ? "relatório" : "relatórios"}
                                    </Badge>
                                  </div>
                                  <div className="space-y-2 pl-5">
                                    {relatoriosData
                                      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                                      .map((relatorio) => (
                                        <Card
                                          key={relatorio.id}
                                          className="border-emerald-200 hover:border-emerald-400 hover:shadow-md transition-all"
                                        >
                                          <CardContent className="pt-4 pb-4">
                                            <div className="flex items-center justify-between">
                                              <div className="flex-1 min-w-0">
                                                <div className="flex items-center space-x-2 mb-2">
                                                  <FileText className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                                                  <span className="font-semibold text-emerald-900 truncate">
                                                    {relatorio.nome}
                                                  </span>
                                                </div>
                                                <div className="text-xs text-emerald-600 ml-7">
                                                  <span>{formatDate(relatorio.created_at)}</span>
                                                </div>
                                              </div>
                                              <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                  try {
                                                    const { data } = supabase.storage
                                                      .from(PDF_BUCKET)
                                                      .getPublicUrl(relatorio.caminho);
                                                    if (data?.publicUrl) {
                                                      window.open(data.publicUrl, "_blank");
                                                    } else {
                                                      showAlert("Erro ao gerar URL do arquivo");
                                                    }
                                                  } catch (err) {
                                                    console.error("Erro ao abrir PDF:", err);
                                                    showAlert(`Erro ao abrir PDF: ${err.message}`);
                                                  }
                                                }}
                                                className="border-emerald-400 text-emerald-700 hover:bg-emerald-50 ml-4 flex-shrink-0"
                                              >
                                                <Download className="h-4 w-4 mr-2" />
                                                Abrir
                                              </Button>
                                            </div>
                                          </CardContent>
                                        </Card>
                                      ))}
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </ScrollArea>
          );
          })()}
            </>
            )}

            {relatoriosViewMode === "backup" && (
              <div className="space-y-4">
                <p className="text-sm text-emerald-700">
                  Relatórios movidos para backup (duplicados do mesmo dia ou de meses anteriores).
                </p>
                <ScrollArea className="h-[55vh] pr-4">
                  {relatoriosBackup.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Archive className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p className="font-medium">Nenhum relatório em backup</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {[...LINHAS, "Geral"]
                        .filter((linha) => {
                          const lista = agruparPorLinha(relatoriosBackup)[linha];
                          return lista && lista.length > 0;
                        })
                        .map((linha) => {
                          const listaDaLinha = agruparPorLinha(relatoriosBackup)[linha];
                          const porData = agruparPorData(listaDaLinha);
                          return (
                            <div key={linha} className="space-y-3">
                              <div className="flex items-center space-x-2 pb-2 border-b-2 border-amber-400 bg-amber-50/50 rounded-t-lg px-3 py-2">
                                <Folder className="h-5 w-5 text-amber-600" />
                                <h3 className="font-bold text-lg text-amber-900">{linha}</h3>
                                <Badge variant="outline" className="border-amber-400 text-amber-700 bg-white">
                                  {listaDaLinha.length} {listaDaLinha.length === 1 ? "relatório" : "relatórios"}
                                </Badge>
                              </div>
                              <div className="pl-2 space-y-4">
                                {Object.entries(porData)
                                  .sort((a, b) => {
                                    const dateA = a[1][0]?.created_at ? new Date(a[1][0].created_at) : new Date(0);
                                    const dateB = b[1][0]?.created_at ? new Date(b[1][0].created_at) : new Date(0);
                                    return dateB - dateA;
                                  })
                                  .map(([dataFormatada, relatoriosData]) => (
                                    <div key={`${linha}-${dataFormatada}`} className="space-y-2">
                                      <div className="flex items-center space-x-2 text-sm text-amber-700">
                                        <Calendar className="h-4 w-4" />
                                        <span className="font-medium">{dataFormatada}</span>
                                        <Badge variant="outline" className="border-amber-300 text-amber-600 text-xs">
                                          {relatoriosData.length} {relatoriosData.length === 1 ? "relatório" : "relatórios"}
                                        </Badge>
                                      </div>
                                      <div className="space-y-2 pl-5">
                                        {relatoriosData
                                          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                                          .map((relatorio) => (
                                            <Card key={relatorio.id} className="border-amber-200 hover:border-amber-400">
                                              <CardContent className="pt-4 pb-4">
                                                <div className="flex items-center justify-between">
                                                  <div className="flex-1 min-w-0">
                                                    <div className="flex items-center space-x-2 mb-2">
                                                      <FileText className="h-5 w-5 text-amber-600 flex-shrink-0" />
                                                      <span className="font-semibold text-amber-900 truncate">{relatorio.nome}</span>
                                                    </div>
                                                    <div className="text-xs text-amber-600 ml-7">{formatDate(relatorio.created_at)}</div>
                                                  </div>
                                                  <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                      try {
                                                        const { data } = supabase.storage.from(PDF_BUCKET).getPublicUrl(relatorio.caminho);
                                                        if (data?.publicUrl) window.open(data.publicUrl, "_blank");
                                                        else showAlert("Erro ao gerar URL do arquivo");
                                                      } catch (err) {
                                                        console.error("Erro ao abrir PDF:", err);
                                                        showAlert(`Erro ao abrir PDF: ${err.message}`);
                                                      }
                                                    }}
                                                    className="border-amber-400 text-amber-700 hover:bg-amber-50 ml-4 flex-shrink-0"
                                                  >
                                                    <Download className="h-4 w-4 mr-2" />
                                                    Abrir
                                                  </Button>
                                                </div>
                                              </CardContent>
                                            </Card>
                                          ))}
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </ScrollArea>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Dialog Sobre / Licença */}
        <Dialog open={licencaDialogOpen} onOpenChange={setLicencaDialogOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-emerald-900 flex items-center gap-2">
                <Scale className="h-5 w-5" />
                Sobre / Licença do Software
              </DialogTitle>
              <DialogDescription className="text-emerald-700">
                Licença de uso do software RELATE
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-[60vh] pr-4">
              <div className="space-y-4 text-sm text-emerald-900 whitespace-pre-wrap">
                <div className="font-semibold text-base">LICENÇA DE USO DO SOFTWARE — RELATE</div>
                <div>
                  <strong>Nome do Software:</strong> RELATE<br />
                  <strong>Autor e Proprietário:</strong> Rafael Costa Dos Santos<br />
                  <strong>CNPJ/CPF:</strong> 52830629884<br />
                  <strong>Ano:</strong> 2026
                </div>
                <div>
                  <strong>1. Propriedade Intelectual</strong><br />
                  O software RELATE, incluindo seu código-fonte, arquitetura, banco de dados, layout, fluxos, documentação e conceitos, é de propriedade exclusiva do desenvolvedor Rafael Costa Dos Santos, sendo protegido pela Lei nº 9.609/98 (Lei do Software) e pela Lei nº 9.610/98 (Direitos Autorais).
                </div>
                <div>
                  <strong>2. Tipo de Licença</strong><br />
                  Este software é licenciado, não vendido. A empresa licenciada recebe apenas o direito de uso, em caráter privado, não exclusivo e intransferível.
                </div>
                <div>
                  <strong>3. Limitações de Uso</strong><br />
                  É expressamente proibido: copiar total ou parcialmente o software; reproduzir, modificar, adaptar ou criar obras derivadas; redistribuir, sublicenciar ou revender o software; compartilhar o código-fonte ou a arquitetura com terceiros; utilizar o software como base para outro produto — sem autorização expressa e formal do desenvolvedor.
                </div>
                <div>
                  <strong>4. Escopo de Uso</strong><br />
                  O uso do software é restrito: à empresa licenciada; às unidades previamente acordadas; à finalidade de uso interno operacional e administrativo.
                </div>
                <div>
                  <strong>5. Código-Fonte</strong><br />
                  O código-fonte não é transferido à empresa licenciada, salvo mediante contrato específico de cessão ou escrow, se aplicável.
                </div>
                <div>
                  <strong>6. Atualizações e Manutenção</strong><br />
                  Atualizações, melhorias e suporte poderão ser oferecidos mediante acordo separado.
                </div>
                <div>
                  <strong>7. Violação</strong><br />
                  O uso indevido do software sujeita o infrator às penalidades previstas na legislação civil e penal aplicável.
                </div>
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}



