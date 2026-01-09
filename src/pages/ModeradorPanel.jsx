import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ArrowLeft, AlertTriangle, CheckCircle, ChevronLeft, ChevronRight, Trophy, Star, Wrench, Crown, Factory, Calendar, Filter } from "lucide-react";
import brazilataBackImage from "../imagem/Brasilatapixel.png";

const LINHAS = [
  "16 Litros",
  "18 Litros",
  "1/4",
  "Aerossol",
  "Híbrido",
  "Galão",
];

export default function ModeradorPanel() {
  const navigate = useNavigate();
  const [divergenciasPendentes, setDivergenciasPendentes] = useState([]);
  const [divergenciasResolvidas, setDivergenciasResolvidas] = useState([]);
  const [divergenciasBackup, setDivergenciasBackup] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMissionIndex, setCurrentMissionIndex] = useState(0);
  const [linhaFiltro, setLinhaFiltro] = useState("Todas");
  const [backupDialogOpen, setBackupDialogOpen] = useState(false);

  // Conquistas baseadas no número de divergências resolvidas
  const resolvidasCount = divergenciasResolvidas.length;
  const conquistas = [
    { id: 1, nome: "Primeira Correção", descricao: "Resolveu sua primeira divergência!", icon: Trophy, objetivo: 1, desbloqueada: resolvidasCount >= 1 },
    { id: 2, nome: "Mestre Iniciante", descricao: "Resolveu 5 divergências!", icon: Star, objetivo: 5, desbloqueada: resolvidasCount >= 5 },
    { id: 3, nome: "Operador Eficiente", descricao: "Resolveu 10 divergências!", icon: Wrench, objetivo: 10, desbloqueada: resolvidasCount >= 10 },
    { id: 4, nome: "Lenda da Fábrica", descricao: "Resolveu 25 divergências!", icon: Crown, objetivo: 25, desbloqueada: resolvidasCount >= 25 },
  ];

  // Função para carregar todos os dados
  const loadAllData = async () => {
    if (!supabase) {
      console.warn("Supabase não configurado");
      setLoading(false);
      return;
    }

    try {
      // Verifica se já está autenticado
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        const { error: authError } = await supabase.auth.signInAnonymously();
        if (authError) {
          console.error("Erro ao autenticar:", authError);
          setLoading(false);
          return;
        }
      }

      // Carregar todas as divergências pendentes (de todas as linhas)
      const { data: pendentesData, error: pendentesError } = await supabase
        .from("divergencias")
        .select("*")
        .eq("status", "pendente")
        .order("created_at", { ascending: false });

      if (!pendentesError && pendentesData) {
        setDivergenciasPendentes(pendentesData);
      }

      // Carregar todas as divergências resolvidas (de todas as linhas)
      const { data: resolvidasData, error: resolvidasError } = await supabase
        .from("divergencias")
        .select("*")
        .eq("status", "resolvido")
        .order("data_resolucao", { ascending: false })
        .order("created_at", { ascending: false });

      if (!resolvidasError && resolvidasData) {
        setDivergenciasResolvidas(resolvidasData);
      }

      // Carregar divergências do backup (apenas pendentes)
      const { data: backupData, error: backupError } = await supabase
        .from("divergencias_backup")
        .select("*")
        .eq("status", "pendente")
        .order("created_at", { ascending: false });

      if (!backupError && backupData) {
        setDivergenciasBackup(backupData);
      }
    } catch (err) {
      console.error("Erro ao carregar dados:", err);
    } finally {
      setLoading(false);
    }
  };

  // Carregar dados do Supabase ao montar
  useEffect(() => {
    loadAllData();
  }, []);

  // ========================================
  // REALTIME - Sincronização de Divergências entre dispositivos
  // ========================================
  useEffect(() => {
    if (!supabase) {
      return;
    }

    console.log("🔄 Configurando Realtime para divergências no ModeradorPanel");

    let channel = null;

    // Verifica sessão antes de configurar o listener
    async function setupChannel() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          console.warn("⚠️ Sessão não encontrada, Realtime não será configurado");
          return;
        }

        channel = supabase
          .channel("moderador-divergencias-realtime", {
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
            },
            (payload) => {
              console.log("⚠️ Nova divergência recebida via Realtime no Moderador:", payload.new);
              const novaDivergencia = payload.new;
              
              // Se for pendente, adiciona à lista de pendentes
              if (novaDivergencia.status === "pendente") {
                setDivergenciasPendentes((prev) => {
                  const exists = prev.some((div) => div.id === novaDivergencia.id);
                  if (exists) {
                    console.log("⚠️ Divergência já existe, ignorando duplicata");
                    return prev;
                  }
                  console.log("✅ Adicionando nova divergência pendente via Realtime");
                  // Insere no início da lista (mais recente primeiro)
                  return [novaDivergencia, ...prev];
                });
              }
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
              console.log("✏️ Divergência atualizada via Realtime no Moderador:", payload.new);
              const divergenciaAtualizada = payload.new;
              
              // Se foi resolvida, remove de pendentes e adiciona em resolvidas
              if (divergenciaAtualizada.status === "resolvido") {
                console.log(`✅ Divergência resolvida, movendo para resolvidas: ${divergenciaAtualizada.id}`);
                
                // Remove de pendentes
                setDivergenciasPendentes((prev) => {
                  const filtered = prev.filter((div) => div.id !== divergenciaAtualizada.id);
                  console.log(`✅ Divergência removida de pendentes. Restam ${filtered.length} divergência(s) pendente(s)`);
                  return filtered;
                });
                
                // Adiciona em resolvidas
                setDivergenciasResolvidas((prev) => {
                  const exists = prev.some((div) => div.id === divergenciaAtualizada.id);
                  if (exists) {
                    // Se já existe, atualiza
                    return prev.map((div) =>
                      div.id === divergenciaAtualizada.id ? divergenciaAtualizada : div
                    );
                  }
                  // Insere no início (mais recente primeiro)
                  return [divergenciaAtualizada, ...prev];
                });
              } else if (divergenciaAtualizada.status === "pendente") {
                // Se ainda é pendente, apenas atualiza na lista de pendentes
                setDivergenciasPendentes((prev) => {
                  const existe = prev.some((div) => div.id === divergenciaAtualizada.id);
                  if (!existe) {
                    // Se não existe, adiciona
                    return [divergenciaAtualizada, ...prev];
                  }
                  // Se existe, atualiza
                  return prev.map((div) =>
                    div.id === divergenciaAtualizada.id ? divergenciaAtualizada : div
                  );
                });
              }
            }
          )
          .subscribe((status) => {
            console.log("📡 Status da subscription de divergências no Moderador:", status);
            if (status === "SUBSCRIBED") {
              console.log("✅ Canal de divergências subscrito com sucesso no Moderador");
            } else if (status === "CHANNEL_ERROR") {
              console.error("❌ Erro ao subscrever canal de divergências no Moderador");
            }
          });
      } catch (err) {
        console.error("❌ Erro ao configurar canal de divergências:", err);
      }
    }

    setupChannel();

    return () => {
      if (channel) {
        console.log("🔌 Removendo canal de divergências do Moderador");
        supabase.removeChannel(channel);
      }
    };
  }, [supabase]);

  // Função para formatar data
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  // Filtrar divergências por linha
  const divergenciasFiltradas = linhaFiltro === "Todas" 
    ? divergenciasPendentes 
    : divergenciasPendentes.filter(d => d.linha === linhaFiltro);

  // Resetar índice quando o filtro mudar
  useEffect(() => {
    setCurrentMissionIndex(0);
  }, [linhaFiltro]);

  // Ajustar índice quando as divergências pendentes mudarem (evita índice inválido)
  useEffect(() => {
    const divergenciasFiltradas = linhaFiltro === "Todas" 
      ? divergenciasPendentes 
      : divergenciasPendentes.filter(d => d.linha === linhaFiltro);
    
    if (currentMissionIndex >= divergenciasFiltradas.length && divergenciasFiltradas.length > 0) {
      setCurrentMissionIndex(divergenciasFiltradas.length - 1);
    } else if (divergenciasFiltradas.length === 0) {
      setCurrentMissionIndex(0);
    }
  }, [divergenciasPendentes, linhaFiltro, currentMissionIndex]);

  // Navegação entre missões
  const currentMission = divergenciasFiltradas[currentMissionIndex];
  const totalMissions = divergenciasFiltradas.length;

  const handlePreviousMission = () => {
    setCurrentMissionIndex((prev) => (prev > 0 ? prev - 1 : totalMissions - 1));
  };

  const handleNextMission = () => {
    setCurrentMissionIndex((prev) => (prev < totalMissions - 1 ? prev + 1 : 0));
  };

  const handleMissionSelect = (index) => {
    setCurrentMissionIndex(index);
  };

  // Marcar divergência como resolvida
  const handleResolveMission = async () => {
    if (!currentMission || !supabase) return;

    if (!confirm("Tem certeza que deseja marcar esta divergência como resolvida?")) {
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        await supabase.auth.signInAnonymously();
      }

      const dataResolucao = new Date().toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

      const { error } = await supabase
        .from("divergencias")
        .update({
          status: "resolvido",
          data_resolucao: dataResolucao,
        })
        .eq("id", currentMission.id);

      if (error) {
        alert(`Erro ao marcar divergência como resolvida: ${error.message}`);
        return;
      }

      // Atualiza o estado localmente (otimista) - o Realtime vai confirmar
      const divergenciaResolvida = {
        ...currentMission,
        status: "resolvido",
        data_resolucao: dataResolucao,
      };

      // Remove de pendentes
      setDivergenciasPendentes((prev) => {
        const filtered = prev.filter((div) => div.id !== currentMission.id);
        return filtered;
      });

      // Adiciona em resolvidas
      setDivergenciasResolvidas((prev) => {
        const exists = prev.some((div) => div.id === divergenciaResolvida.id);
        if (exists) {
          return prev.map((div) =>
            div.id === divergenciaResolvida.id ? divergenciaResolvida : div
          );
        }
        // Insere no início (mais recente primeiro)
        return [divergenciaResolvida, ...prev];
      });

      console.log("✅ Divergência marcada como resolvida localmente (Realtime vai confirmar)");
    } catch (err) {
      console.error("Erro ao resolver divergência:", err);
      alert(`Erro: ${err.message}`);
    }
  };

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
      {/* Overlay preto com 20% de opacidade */}
      <div className="absolute inset-0 bg-black/50 pointer-events-none"></div>
      
      {/* Overlay com blur radial */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          backdropFilter: 'blur(15px)',
          WebkitBackdropFilter: 'blur(15px)',
          maskImage: 'radial-gradient(ellipse 90% 90% at center, transparent 40%, black 85%)',
          WebkitMaskImage: 'radial-gradient(ellipse 90% 90% at center, transparent 40%, black 85%)',
        }}
      ></div>
      
      {/* Conteúdo */}
      <div className="relative z-10 container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        {/* Botão Voltar */}
        <div className="mb-4 sm:mb-6">
          <Button
            variant="outline"
            onClick={() => navigate("/login")}
            className="border-white/30 bg-white/80 backdrop-blur-sm text-emerald-700 hover:bg-white/90 text-sm sm:text-base"
          >
            <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            Voltar
          </Button>
        </div>

        {/* Header - Título Central */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="flex items-center justify-center space-x-2 sm:space-x-3 mb-3 sm:mb-4">
            <Factory className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-400" />
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white drop-shadow-lg">Brasilata</h1>
            <Factory className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-400" />
          </div>
          <div className="flex items-center justify-center space-x-2 mb-6 sm:mb-8">
            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-400"></div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-amber-400 drop-shadow-lg whitespace-nowrap">• CENTRAL DE MISSÕES •</h2>
            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-400"></div>
          </div>

          {/* Boxes de Status */}
          <div className="flex justify-center space-x-6 mb-12 flex-wrap gap-4">
            {/* Pendentes */}
            <Card className="border-4 border-red-400 bg-red-500/90 backdrop-blur-sm px-6 py-6 min-w-[180px] max-w-[200px] w-full sm:w-auto">
              <CardContent className="p-0">
                <div className="text-center">
                  <div className="text-5xl sm:text-6xl font-bold text-white mb-2 break-words">{divergenciasPendentes.length}</div>
                  <div className="text-lg sm:text-xl font-semibold text-white">PENDENTES</div>
                </div>
              </CardContent>
            </Card>

            {/* Resolvidas */}
            <Card className="border-4 border-emerald-400 bg-emerald-500/90 backdrop-blur-sm px-6 py-6 min-w-[180px] max-w-[200px] w-full sm:w-auto">
              <CardContent className="p-0">
                <div className="text-center">
                  <div className="text-5xl sm:text-6xl font-bold text-white mb-2 break-words">{divergenciasResolvidas.length}</div>
                  <div className="text-lg sm:text-xl font-semibold text-white">RESOLVIDAS</div>
                </div>
              </CardContent>
            </Card>

            {/* Não Resolvidas (Backup) - Botão Clicável */}
            <Card 
              onClick={() => setBackupDialogOpen(true)}
              className="border-4 border-black bg-gray-600/90 backdrop-blur-sm px-6 py-6 min-w-[180px] max-w-[200px] w-full sm:w-auto cursor-pointer hover:bg-gray-700/90 transition-all hover:scale-105 hover:border-gray-500"
            >
              <CardContent className="p-0">
                <div className="text-center">
                  <div className="text-5xl sm:text-6xl font-bold text-white mb-2 break-words">{divergenciasBackup.length}</div>
                  <div className="text-lg sm:text-xl font-semibold text-white">NÃO RESOLVIDAS</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Missão Ativa */}
        {totalMissions > 0 ? (
          <div className="mb-12">
            <div className="text-center mb-4">
              <h3 className="text-lg sm:text-xl md:text-2xl font-bold text-white drop-shadow-lg mb-3 sm:mb-4">
                MISSÃO {currentMissionIndex + 1} DE {totalMissions}
              </h3>
              
              {/* Filtro por Linha */}
              <div className="flex items-center justify-center space-x-2 sm:space-x-3 mb-4 sm:mb-6">
                <Filter className="h-4 w-4 sm:h-5 sm:w-5 text-amber-400" />
                <Select value={linhaFiltro} onValueChange={setLinhaFiltro}>
                  <SelectTrigger className="w-[160px] sm:w-[200px] bg-white/90 backdrop-blur-sm border-2 border-amber-400 text-emerald-900 font-semibold text-sm sm:text-base">
                    <SelectValue placeholder="Filtrar por linha" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Todas">Todas as Linhas</SelectItem>
                    {LINHAS.map((linha) => (
                      <SelectItem key={linha} value={linha}>
                        {linha}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Card da Missão */}
            <div className="relative max-w-4xl mx-auto px-4 sm:px-0">
              {/* Setas de Navegação */}
              {totalMissions > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handlePreviousMission}
                    className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 sm:-translate-x-12 w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white border-2 border-white/30"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-6 sm:w-6" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleNextMission}
                    className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 sm:translate-x-12 w-8 h-8 sm:w-12 sm:h-12 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white border-2 border-white/30"
                  >
                    <ChevronRight className="h-4 w-4 sm:h-6 sm:w-6" />
                  </Button>
                </>
              )}

              {/* Card Principal */}
              <Card className="border-2 sm:border-4 border-amber-400 bg-amber-50/95 backdrop-blur-sm">
                <CardContent className="p-4 sm:p-6 md:p-8">
                  <div className="flex items-start space-x-2 sm:space-x-3 mb-3 sm:mb-4">
                    <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600 flex-shrink-0 mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm sm:text-base md:text-lg font-bold text-amber-900 mb-2">A MISSÃO ATIVA</div>
                      <div className="text-lg sm:text-xl md:text-2xl font-bold text-emerald-900 mb-3 sm:mb-4 break-words">{currentMission.texto}</div>
                      <div className="text-sm sm:text-base text-emerald-700 mb-3 sm:mb-4">
                        <div className="font-semibold mb-1">Linha: {currentMission.linha}</div>
                        {currentMission.responsavel && (
                          <div className="text-xs sm:text-sm text-emerald-600">
                            Responsável: {currentMission.responsavel}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 text-xs sm:text-sm text-emerald-600">
                        <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span>{formatDate(currentMission.created_at || currentMission.data)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 sm:mt-6">
                    <Button
                      onClick={handleResolveMission}
                      className="w-full bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-bold py-3 sm:py-4 text-base sm:text-lg border-2 sm:border-4 border-white shadow-lg"
                    >
                      <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                      ✓ CORRIGIDO!
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Dots de Navegação */}
              {totalMissions > 1 && (
                <div className="flex justify-center space-x-2 mt-4 sm:mt-6 flex-wrap gap-2">
                  {Array.from({ length: totalMissions }).map((_, index) => (
                    <button
                      key={index}
                      onClick={() => handleMissionSelect(index)}
                      className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full transition-all ${
                        index === currentMissionIndex
                          ? "bg-emerald-400 scale-125"
                          : "bg-gray-400 hover:bg-gray-500"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center mb-8 sm:mb-12 px-4">
            <Card className="border-2 sm:border-4 border-amber-400 bg-amber-50/95 backdrop-blur-sm max-w-4xl mx-auto">
              <CardContent className="p-4 sm:p-6 md:p-8">
                <div className="text-lg sm:text-xl md:text-2xl font-bold text-emerald-900 mb-3 sm:mb-4">
                  {linhaFiltro === "Todas" ? "🎉 Nenhuma missão pendente!" : `🎉 Nenhuma missão pendente na linha "${linhaFiltro}"!`}
                </div>
                <div className="text-sm sm:text-base text-emerald-700 mt-2 mb-4">
                  {linhaFiltro === "Todas" ? "Todas as divergências foram resolvidas." : "Todas as divergências desta linha foram resolvidas."}
                </div>
                
                {/* Filtro por Linha - também aparece quando não há missões */}
                <div className="flex items-center justify-center space-x-2 sm:space-x-3">
                  <Filter className="h-4 w-4 sm:h-5 sm:w-5 text-amber-600" />
                  <Select value={linhaFiltro} onValueChange={setLinhaFiltro}>
                    <SelectTrigger className="w-[160px] sm:w-[200px] bg-white/90 backdrop-blur-sm border-2 border-amber-400 text-emerald-900 font-semibold text-sm sm:text-base">
                      <SelectValue placeholder="Filtrar por linha" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Todas">Todas as Linhas</SelectItem>
                      {LINHAS.map((linha) => (
                        <SelectItem key={linha} value={linha}>
                          {linha}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Seção de Conquistas */}
        <div className="text-center mt-8 sm:mt-12 md:mt-16">
          <div className="flex items-center justify-center space-x-2 sm:space-x-3 mb-4 sm:mb-6">
            <Trophy className="h-5 w-5 sm:h-6 sm:w-6 text-amber-400" />
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-amber-400 drop-shadow-lg">CONQUISTAS</h2>
            <Trophy className="h-5 w-5 sm:h-6 sm:w-6 text-amber-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 max-w-6xl mx-auto">
            {conquistas.map((conquista) => {
              const Icon = conquista.icon;
              return (
                <Card
                  key={conquista.id}
                  className={`border-2 ${
                    conquista.desbloqueada
                      ? "border-amber-400 bg-amber-50/95"
                      : "border-gray-400 bg-gray-800/50"
                  } backdrop-blur-sm`}
                >
                  <CardContent className="p-6 text-center">
                    <div className={`mb-4 ${conquista.desbloqueada ? "text-amber-600" : "text-gray-500"}`}>
                      <Icon className="h-12 w-12 mx-auto" />
                    </div>
                    <div className={`font-bold mb-2 ${conquista.desbloqueada ? "text-emerald-900" : "text-gray-400"}`}>
                      {conquista.nome}
                    </div>
                    <div className={`text-sm mb-3 ${conquista.desbloqueada ? "text-emerald-700" : "text-gray-500"}`}>
                      {conquista.descricao}
                    </div>
                    <div className={`text-lg font-bold ${conquista.desbloqueada ? "text-amber-600" : "text-gray-600"}`}>
                      {conquista.objetivo}x
                    </div>
                    {conquista.desbloqueada && (
                      <Badge className="mt-2 bg-emerald-600 text-white">Desbloqueada!</Badge>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dialog com Detalhes das Divergências do Backup */}
      <Dialog open={backupDialogOpen} onOpenChange={setBackupDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] bg-gray-900/95 border-4 border-black">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-white flex items-center space-x-2">
              <AlertTriangle className="h-6 w-6 text-gray-400" />
              <span>Divergências Não Resolvidas (Backup)</span>
              <Badge className="ml-2 bg-gray-600 text-white border-2 border-black">
                {divergenciasBackup.length} {divergenciasBackup.length === 1 ? 'registro' : 'registros'}
              </Badge>
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              Lista completa de divergências pendentes do backup
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[60vh] pr-4">
            {divergenciasBackup.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg">Nenhuma divergência não resolvida encontrada</p>
              </div>
            ) : (
              <div className="space-y-4">
                {divergenciasBackup.map((divergencia) => (
                  <Card 
                    key={divergencia.id} 
                    className="border-2 border-gray-600 bg-gray-800/90 backdrop-blur-sm"
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge variant="outline" className="bg-gray-700 text-white border-gray-500">
                              {divergencia.linha || "N/A"}
                            </Badge>
                            <Badge variant="outline" className="bg-red-900/50 text-red-300 border-red-700">
                              {divergencia.status || "pendente"}
                            </Badge>
                          </div>
                          <div className="text-white font-semibold text-lg mb-2">
                            {divergencia.texto || "Sem descrição"}
                          </div>
                          {divergencia.responsavel && (
                            <div className="text-gray-400 text-sm mb-1">
                              <span className="font-semibold">Responsável:</span> {divergencia.responsavel}
                            </div>
                          )}
                          <div className="flex items-center space-x-2 text-gray-400 text-sm">
                            <Calendar className="h-4 w-4" />
                            <span>
                              Criado em: {formatDate(divergencia.created_at || divergencia.data) || "Data não disponível"}
                            </span>
                          </div>
                          {divergencia.data_resolucao && (
                            <div className="flex items-center space-x-2 text-gray-400 text-sm mt-1">
                              <CheckCircle className="h-4 w-4" />
                              <span>
                                Resolvido em: {divergencia.data_resolucao}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
