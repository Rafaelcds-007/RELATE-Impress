import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { ArrowLeft, AlertTriangle, CheckCircle, ChevronLeft, ChevronRight, Trophy, Star, Wrench, Crown, Factory, Calendar, Filter, UserPlus, LogIn, Package, Tag, Clock } from "lucide-react";
import bcrypt from "bcryptjs";
import brazilataBackImage from "../imagem/Moderador.back.png";
import { useAlert } from "@/contexts/AlertContext";

const ADMIN_PASSWORD = "admin123";

const LINHAS = [
  "PLA",
  "ABS",
  "TPU",
  "PETG",
];

export default function ModeradorPanel() {
  const navigate = useNavigate();
  const { showAlert } = useAlert();
  const [moderadorLogado, setModeradorLogado] = useState(null);
  const [moderadores, setModeradores] = useState([]);
  const [loginModeradorId, setLoginModeradorId] = useState("");
  const [loginSenha, setLoginSenha] = useState("");
  const [loginError, setLoginError] = useState("");
  const [cadastroOpen, setCadastroOpen] = useState(false);
  const [cadastroAdminOk, setCadastroAdminOk] = useState(false);
  const [cadastroAdminSenha, setCadastroAdminSenha] = useState("");
  const [cadastroAdminError, setCadastroAdminError] = useState(false);
  const [cadastroNome, setCadastroNome] = useState("");
  const [cadastroSenha, setCadastroSenha] = useState("");
  const [cadastroConfirmar, setCadastroConfirmar] = useState("");
  const [cadastroTipo, setCadastroTipo] = useState("sistema");
  const [cadastroSaving, setCadastroSaving] = useState(false);
  const [cadastroError, setCadastroError] = useState("");
  const [conquistasDialogOpen, setConquistasDialogOpen] = useState(false);
  const [divergenciasPendentes, setDivergenciasPendentes] = useState([]);
  const [divergenciasResolvidas, setDivergenciasResolvidas] = useState([]);
  const [divergenciasBackup, setDivergenciasBackup] = useState([]);
  const [bipagemComponentes, setBipagemComponentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentMissionIndex, setCurrentMissionIndex] = useState(0);
  const [linhaFiltro, setLinhaFiltro] = useState("Todas");
  const [backupDialogOpen, setBackupDialogOpen] = useState(false);

  // Conquistas baseadas no número de divergências resolvidas PELO MODERADOR LOGADO
  const resolvidasDoModerador = moderadorLogado
    ? divergenciasResolvidas.filter((d) => d.resolvido_por === moderadorLogado.id)
    : [];
  const resolvidasCount = resolvidasDoModerador.length;
  const conquistas = [
    { id: 1, nome: "Primeira Correção", descricao: "Resolveu sua primeira divergência!", icon: Trophy, objetivo: 1, desbloqueada: resolvidasCount >= 1 },
    { id: 2, nome: "Mestre Iniciante", descricao: "Resolveu 5 divergências!", icon: Star, objetivo: 5, desbloqueada: resolvidasCount >= 5 },
    { id: 3, nome: "Operador Eficiente", descricao: "Resolveu 10 divergências!", icon: Wrench, objetivo: 10, desbloqueada: resolvidasCount >= 10 },
    { id: 4, nome: "Lenda da Fábrica", descricao: "Resolveu 25 divergências!", icon: Crown, objetivo: 25, desbloqueada: resolvidasCount >= 25 },
  ];

  // Carregar moderadores
  const loadModeradores = async () => {
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from("moderadores")
        .select("id, nome, ativo, tipo")
        .eq("ativo", true)
        .order("nome");
      if (!error && data) {
        setModeradores((data || []).map((m) => ({ ...m, tipo: m.tipo ?? "sistema" })));
      }
    } catch (e) {
      console.warn("Tabela moderadores pode não existir:", e);
    }
  };

  // Função para carregar todos os dados
  const loadAllData = async () => {
    if (!supabase) {
      console.warn("Supabase não configurado");
      setLoading(false);
      return;
    }

    try {
      await loadModeradores();
      const saved = localStorage.getItem("moderadorLogado");
      if (saved) {
        try {
          const m = JSON.parse(saved);
          setModeradorLogado({ ...m, tipo: m.tipo || "sistema" });
        } catch {}
      }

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

      // Carregar todas as divergências resolvidas (de todas as linhas, incluindo resolvido_por)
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

      // Carregar bipagem de componentes (para Moderador Componente)
      try {
        const { data: bipagemData, error: bipagemError } = await supabase
          .from("bipagem_componentes")
          .select("*")
          .order("created_at", { ascending: false });
        if (!bipagemError && bipagemData) setBipagemComponentes(bipagemData);
      } catch {
        // Tabela pode não existir ainda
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

  const handleLoginModerador = async (e) => {
    e?.preventDefault();
    setLoginError("");
    if (!loginModeradorId || !loginSenha || !supabase) return;
    const mod = moderadores.find((m) => String(m.id) === loginModeradorId);
    if (!mod) {
      setLoginError("Selecione um moderador.");
      return;
    }
    try {
      const { data, error } = await supabase
        .from("moderadores")
        .select("id, nome, senha_hash, tipo")
        .eq("id", mod.id)
        .single();
      if (error || !data) {
        setLoginError("Erro ao buscar moderador.");
        return;
      }
      const ok = await bcrypt.compare(loginSenha, data.senha_hash);
      if (!ok) {
        setLoginError("Senha incorreta.");
        return;
      }
      const m = { id: data.id, nome: data.nome, tipo: data.tipo ?? "sistema" };
      setModeradorLogado(m);
      localStorage.setItem("moderadorLogado", JSON.stringify(m));
      setLoginModeradorId("");
      setLoginSenha("");
    } catch (err) {
      setLoginError("Erro ao fazer login.");
    }
  };

  const handleLogoutModerador = () => {
    setModeradorLogado(null);
    localStorage.removeItem("moderadorLogado");
  };

  const handleAbrirCadastro = () => {
    setCadastroOpen(true);
    setCadastroAdminOk(false);
    setCadastroAdminSenha("");
    setCadastroAdminError(false);
    setCadastroNome("");
    setCadastroSenha("");
    setCadastroConfirmar("");
    setCadastroTipo("sistema");
    setCadastroError("");
  };

  const handleVerificarAdminCadastro = (e) => {
    e?.preventDefault();
    if (cadastroAdminSenha === ADMIN_PASSWORD) {
      setCadastroAdminError(false);
      setCadastroAdminOk(true);
    } else {
      setCadastroAdminError(true);
    }
  };

  const handleCadastrarModerador = async (e) => {
    e?.preventDefault();
    setCadastroError("");
    if (!cadastroAdminOk && cadastroAdminSenha !== ADMIN_PASSWORD) {
      setCadastroError("Senha do ADM incorreta.");
      return;
    }
    if (!cadastroNome?.trim()) {
      setCadastroError("Informe o nome do moderador.");
      return;
    }
    if (!cadastroSenha || cadastroSenha.length < 4) {
      setCadastroError("Senha deve ter pelo menos 4 caracteres.");
      return;
    }
    if (cadastroSenha !== cadastroConfirmar) {
      setCadastroError("As senhas não coincidem.");
      return;
    }
    if (!supabase) return;
    setCadastroSaving(true);
    try {
      const hash = await bcrypt.hash(cadastroSenha, 10);
      const { error } = await supabase.from("moderadores").insert({
        nome: cadastroNome.trim(),
        senha_hash: hash,
        ativo: true,
        tipo: cadastroTipo,
      });
      if (error) {
        setCadastroError(error.message || "Erro ao cadastrar.");
        setCadastroSaving(false);
        return;
      }
      await loadModeradores();
      setCadastroOpen(false);
      setCadastroAdminOk(false);
      setCadastroNome("");
      setCadastroSenha("");
      setCadastroConfirmar("");
    } catch (err) {
      setCadastroError("Erro ao cadastrar.");
    }
    setCadastroSaving(false);
  };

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
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "bipagem_componentes",
            },
            (payload) => {
              const nova = payload.new;
              setBipagemComponentes((prev) => {
                const exists = prev.some((b) => b.id === nova.id);
                if (exists) return prev;
                return [nova, ...prev];
              });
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

      const updateData = {
        status: "resolvido",
        data_resolucao: dataResolucao,
      };
      if (moderadorLogado?.id) {
        updateData.resolvido_por = moderadorLogado.id;
      }
      const { error } = await supabase
        .from("divergencias")
        .update(updateData)
        .eq("id", currentMission.id);

      if (error) {
        showAlert(`Erro ao marcar divergência como resolvida: ${error.message}`);
        return;
      }

      // Atualiza o estado localmente (otimista) - o Realtime vai confirmar
      const divergenciaResolvida = {
        ...currentMission,
        status: "resolvido",
        data_resolucao: dataResolucao,
        resolvido_por: moderadorLogado?.id,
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
      showAlert(`Erro: ${err.message}`);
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

  // Tela de Login do Moderador
  if (!moderadorLogado) {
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
        <div className="absolute inset-0 bg-black/50"></div>
        <div className="relative z-10 w-full max-w-md mx-4">
          <Card className="border-2 border-violet-400 bg-violet-50/95 backdrop-blur-sm">
            <CardContent className="p-6 sm:p-8">
              <div className="text-center mb-6">
                <Factory className="h-10 w-10 text-violet-600 mx-auto mb-2" />
                <h1 className="text-2xl font-bold text-blue-900">Central de Missões</h1>
                <p className="text-sm text-blue-700 mt-1">Quem está entrando?</p>
              </div>
              {moderadores.length === 0 && (
                <div className="mb-4 p-3 bg-violet-100 border border-violet-300 rounded-lg text-sm text-violet-900">
                  Nenhum moderador cadastrado. Clique em &quot;Cadastre-se&quot; e informe a senha do ADM para criar o primeiro.
                </div>
              )}
              <form onSubmit={handleLoginModerador} className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-blue-900">Moderador</Label>
                  <Select value={loginModeradorId} onValueChange={(v) => { setLoginModeradorId(v); setLoginError(""); }} disabled={moderadores.length === 0}>
                    <SelectTrigger className="bg-white border-violet-200">
                      <SelectValue placeholder={moderadores.length === 0 ? "Cadastre-se primeiro" : "Selecione..."} />
                    </SelectTrigger>
                    <SelectContent>
                      {moderadores.map((m) => (
                        <SelectItem key={m.id} value={String(m.id)}>{m.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-blue-900">Senha</Label>
                  <Input
                    type="password"
                    value={loginSenha}
                    onChange={(e) => { setLoginSenha(e.target.value); setLoginError(""); }}
                    placeholder="Digite sua senha"
                    className="bg-white border-violet-200"
                  />
                </div>
                {loginError && <p className="text-sm text-red-600">{loginError}</p>}
                <Button type="submit" className="w-full bg-violet-500 hover:bg-violet-600 text-white">
                  <LogIn className="h-4 w-4 mr-2" />
                  Entrar
                </Button>
              </form>
              <div className="mt-4 pt-4 border-t border-violet-200">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-violet-300 text-violet-800 hover:bg-violet-100"
                  onClick={handleAbrirCadastro}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Cadastre-se
                </Button>
              </div>
              <div className="mt-4">
                <Button variant="ghost" size="sm" onClick={() => navigate("/login")} className="text-blue-700">
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Voltar ao Login
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Dialog Cadastro Moderador */}
        <Dialog open={cadastroOpen} onOpenChange={setCadastroOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                Cadastrar Moderador
              </DialogTitle>
              <DialogDescription>
                É necessária a senha do ADM para cadastrar um novo moderador.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={!cadastroAdminOk ? handleVerificarAdminCadastro : handleCadastrarModerador} className="space-y-4">
              {!cadastroAdminOk ? (
                <>
                  <div className="space-y-2">
                    <Label>Senha do ADM</Label>
                    <Input
                      type="password"
                      value={cadastroAdminSenha}
                      onChange={(e) => { setCadastroAdminSenha(e.target.value); setCadastroAdminError(false); }}
                      placeholder="Digite a senha do administrador"
                    />
                    {cadastroAdminError && <p className="text-sm text-red-600">Senha incorreta.</p>}
                  </div>
                  <Button type="submit" className="w-full">Continuar</Button>
                </>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label>Nome do moderador</Label>
                    <Input
                      value={cadastroNome}
                      onChange={(e) => setCadastroNome(e.target.value)}
                      placeholder="Ex: João Silva"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo de moderador</Label>
                    <Select value={cadastroTipo} onValueChange={setCadastroTipo}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sistema">Sistema (resolve divergências)</SelectItem>
                        <SelectItem value="componente">Componente (biblioteca de etiquetas)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Senha</Label>
                    <Input
                      type="password"
                      value={cadastroSenha}
                      onChange={(e) => setCadastroSenha(e.target.value)}
                      placeholder="Mínimo 4 caracteres"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Confirmar senha</Label>
                    <Input
                      type="password"
                      value={cadastroConfirmar}
                      onChange={(e) => setCadastroConfirmar(e.target.value)}
                      placeholder="Repita a senha"
                    />
                  </div>
                  {cadastroError && <p className="text-sm text-red-600">{cadastroError}</p>}
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={() => setCadastroAdminOk(false)}>
                      Voltar
                    </Button>
                    <Button type="submit" disabled={cadastroSaving} className="flex-1">
                      {cadastroSaving ? "Cadastrando..." : "Cadastrar"}
                    </Button>
                  </div>
                </>
              )}
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Moderador Componente - Biblioteca de etiquetas
  if (moderadorLogado?.tipo === "componente") {
    const agrupadoPorEtiqueta = bipagemComponentes.reduce((acc, b) => {
      const cod = b.codigo_etiqueta || "(sem código)";
      if (!acc[cod]) acc[cod] = [];
      acc[cod].push(b);
      return acc;
    }, {});
    const formatarDataHora = (d) => {
      if (!d) return "";
      const dt = new Date(d);
      return dt.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    };

    return (
      <div 
        className="min-h-screen relative"
        style={{
          backgroundImage: `url(${brazilataBackImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundAttachment: "fixed",
        }}
      >
        <div className="absolute inset-0 bg-black/50 pointer-events-none" />
        <div className="relative z-10 container mx-auto px-3 sm:px-4 py-4 sm:py-8">
          <div className="mb-6 flex items-center justify-between flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate("/login")} className="border-white/30 bg-white/80 backdrop-blur-sm text-blue-700 hover:bg-white/90">
              <ArrowLeft className="h-4 w-4 mr-2" /> Voltar
            </Button>
            <div className="flex items-center gap-2">
              <span className="text-white/90 text-sm px-2 py-1 bg-white/20 rounded">{moderadorLogado.nome}</span>
              <Button variant="ghost" size="sm" onClick={handleLogoutModerador} className="text-white/80 hover:text-white">Sair</Button>
            </div>
          </div>
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-2 mb-3">
              <Package className="h-8 w-8 text-violet-400" />
              <h1 className="text-3xl font-bold text-white drop-shadow-lg">Biblioteca de Componentes</h1>
              <Package className="h-8 w-8 text-violet-400" />
            </div>
            <p className="text-violet-200 text-sm">Etiquetas bipadas na linha de produção com data, hora e linhas</p>
          </div>
          <Card className="border-2 border-violet-400 bg-violet-50/95 backdrop-blur-sm max-w-5xl mx-auto">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-violet-900">
                <Tag className="h-5 w-5 text-violet-600" />
                Etiquetas utilizadas na linha
              </CardTitle>
              <CardDescription>Agrupadas por código, com data/hora e tipo de componente</CardDescription>
            </CardHeader>
            <CardContent>
              {Object.keys(agrupadoPorEtiqueta).length === 0 ? (
                <p className="text-center text-violet-700 py-8">Nenhuma etiqueta bipada ainda. As bipagens da linha de produção aparecerão aqui em tempo real.</p>
              ) : (
                <ScrollArea className="max-h-[70vh] pr-4">
                  <div className="space-y-6">
                    {Object.entries(agrupadoPorEtiqueta).map(([codigo, registros]) => (
                      <Card key={codigo} className="border-violet-200 bg-white">
                        <CardHeader className="py-3">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Tag className="h-4 w-4 text-violet-600" />
                            {codigo}
                            <Badge variant="outline" className="text-xs">{registros.length} uso(s)</Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0 space-y-2">
                          {registros.map((r) => (
                            <div key={r.id} className="flex items-center justify-between gap-4 py-2 border-b border-violet-100 last:border-0 text-sm">
                              <div className="flex items-center gap-2">
                                <Badge className="bg-violet-200 text-violet-900">{r.tipo_componente}</Badge>
                                <span className="text-blue-800">{r.linha ?? "PLA"}</span>
                                {r.usuario && <span className="text-gray-600">• {r.usuario}</span>}
                              </div>
                              <div className="flex items-center gap-1 text-violet-700">
                                <Clock className="h-3.5 w-3.5" />
                                {formatarDataHora(r.created_at)}
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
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
        {/* Header: Voltar + Conquistas + Moderador */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => navigate("/login")}
            className="border-white/30 bg-white/80 backdrop-blur-sm text-blue-700 hover:bg-white/90 text-sm sm:text-base"
          >
            <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            Voltar
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setConquistasDialogOpen(true)}
              className="border-violet-400 bg-violet-50/80 backdrop-blur-sm text-violet-800 hover:bg-violet-100 text-sm"
            >
              <Trophy className="h-4 w-4 mr-2" />
              Conquistas
            </Button>
            <span className="text-white/90 text-sm px-2 py-1 bg-white/20 rounded">
              {moderadorLogado.nome}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogoutModerador}
              className="text-white/80 hover:text-white text-xs"
            >
              Sair
            </Button>
          </div>
        </div>

        {/* Header - Título Central */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="flex items-center justify-center space-x-2 sm:space-x-3 mb-3 sm:mb-4">
            <Factory className="h-6 w-6 sm:h-8 sm:w-8 text-blue-400" />
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white drop-shadow-lg">RELATE</h1>
            <Factory className="h-6 w-6 sm:h-8 sm:w-8 text-blue-400" />
          </div>
          <div className="flex items-center justify-center space-x-2 mb-6 sm:mb-8">
            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-violet-400"></div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-violet-400 drop-shadow-lg whitespace-nowrap">• CENTRAL DE MISSÕES •</h2>
            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-violet-400"></div>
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
            <Card className="border-4 border-blue-400 bg-blue-500/90 backdrop-blur-sm px-6 py-6 min-w-[180px] max-w-[200px] w-full sm:w-auto">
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
                <Filter className="h-4 w-4 sm:h-5 sm:w-5 text-violet-400" />
                <Select value={linhaFiltro} onValueChange={setLinhaFiltro}>
                  <SelectTrigger className="w-[160px] sm:w-[200px] bg-white/90 backdrop-blur-sm border-2 border-violet-400 text-blue-900 font-semibold text-sm sm:text-base">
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
              <Card className="border-2 sm:border-4 border-violet-400 bg-violet-50/95 backdrop-blur-sm">
                <CardContent className="p-4 sm:p-6 md:p-8">
                  <div className="flex items-start space-x-2 sm:space-x-3 mb-3 sm:mb-4">
                    <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6 text-violet-600 flex-shrink-0 mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm sm:text-base md:text-lg font-bold text-violet-900 mb-2">A MISSÃO ATIVA</div>
                      <div className="text-lg sm:text-xl md:text-2xl font-bold text-blue-900 mb-3 sm:mb-4 break-words">{currentMission.texto}</div>
                      <div className="text-sm sm:text-base text-blue-700 mb-3 sm:mb-4">
                        <div className="font-semibold mb-1">Linha: {currentMission.linha}</div>
                        {currentMission.responsavel && (
                          <div className="text-xs sm:text-sm text-blue-600">
                            Responsável: {currentMission.responsavel}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 text-xs sm:text-sm text-blue-600">
                        <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span>{formatDate(currentMission.created_at || currentMission.data)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 sm:mt-6">
                    <Button
                      onClick={handleResolveMission}
                      className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-bold py-3 sm:py-4 text-base sm:text-lg border-2 sm:border-4 border-white shadow-lg"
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
                          ? "bg-blue-400 scale-125"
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
            <Card className="border-2 sm:border-4 border-violet-400 bg-violet-50/95 backdrop-blur-sm max-w-4xl mx-auto">
              <CardContent className="p-4 sm:p-6 md:p-8">
                <div className="text-lg sm:text-xl md:text-2xl font-bold text-blue-900 mb-3 sm:mb-4">
                  {linhaFiltro === "Todas" ? "🎉 Nenhuma missão pendente!" : `🎉 Nenhuma missão pendente na linha "${linhaFiltro}"!`}
                </div>
                <div className="text-sm sm:text-base text-blue-700 mt-2 mb-4">
                  {linhaFiltro === "Todas" ? "Todas as divergências foram resolvidas." : "Todas as divergências desta linha foram resolvidas."}
                </div>
                
                {/* Filtro por Linha - também aparece quando não há missões */}
                <div className="flex items-center justify-center space-x-2 sm:space-x-3">
                  <Filter className="h-4 w-4 sm:h-5 sm:w-5 text-violet-600" />
                  <Select value={linhaFiltro} onValueChange={setLinhaFiltro}>
                    <SelectTrigger className="w-[160px] sm:w-[200px] bg-white/90 backdrop-blur-sm border-2 border-violet-400 text-blue-900 font-semibold text-sm sm:text-base">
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

      </div>

      {/* Dialog Conquistas */}
      <Dialog open={conquistasDialogOpen} onOpenChange={setConquistasDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trophy className="h-6 w-6 text-violet-500" />
              Conquistas de {moderadorLogado?.nome}
            </DialogTitle>
            <DialogDescription>
              Resolva divergências para desbloquear as conquistas. Você resolveu {resolvidasCount} até agora.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            {conquistas.map((conquista) => {
              const Icon = conquista.icon;
              return (
                <Card
                  key={conquista.id}
                  className={`border-2 ${
                    conquista.desbloqueada
                      ? "border-violet-400 bg-violet-50/95"
                      : "border-gray-300 bg-gray-100"
                  }`}
                >
                  <CardContent className="p-4 text-center">
                    <div
                      className={`mb-3 mx-auto w-14 h-14 flex items-center justify-center ${
                        conquista.desbloqueada
                          ? "text-violet-600"
                          : "opacity-40 grayscale"
                      }`}
                    >
                      <Icon className="h-12 w-12" />
                    </div>
                    <div className={`font-bold mb-1 ${conquista.desbloqueada ? "text-blue-900" : "text-gray-500"}`}>
                      {conquista.nome}
                    </div>
                    <div className={`text-xs mb-2 ${conquista.desbloqueada ? "text-blue-700" : "text-gray-400"}`}>
                      {conquista.descricao}
                    </div>
                    <div className={`text-sm font-bold ${conquista.desbloqueada ? "text-violet-600" : "text-gray-400"}`}>
                      Objetivo: {conquista.objetivo}x
                    </div>
                    {conquista.desbloqueada ? (
                      <Badge className="mt-2 bg-blue-600 text-white">Desbloqueada!</Badge>
                    ) : (
                      <span className="text-xs text-gray-400">Em modo silhueta até cumprir</span>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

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
