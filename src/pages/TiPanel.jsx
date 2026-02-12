import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import bcrypt from "bcryptjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Settings,
  Lock,
  Users,
  ArrowLeft,
  Search,
  CheckCircle2,
  XCircle,
  Shield,
  FileText,
  Database,
  Workflow,
  UserCircle,
} from "lucide-react";
import img16Litros from "../imagem/16litros.png";
import img18Litros from "../imagem/18litros.png";
import img14 from "../imagem/14.png";
import imgAerossol from "../imagem/aerossol.png";
import imgHibrido from "../imagem/hibrido.png";
import imgGalao from "../imagem/galão.png";
import brazilataLogo from "../imagem/brazilata.png.png";

const LINHAS = [
  { id: "16-litros", name: "16 Litros", image: img16Litros },
  { id: "18-litros", name: "18 Litros", image: img18Litros },
  { id: "1-4", name: "1/4", image: img14 },
  { id: "aerossol", name: "Aerossol", image: imgAerossol },
  { id: "hibrido", name: "Híbrido", image: imgHibrido },
  { id: "galao", name: "Galão", image: imgGalao },
];

const TI_SESSION_KEY = "ti_authenticated";
const TI_SESSION_EXPIRY = 60 * 60 * 1000; // 1 hora

function isTiAuthenticated() {
  try {
    const data = sessionStorage.getItem(TI_SESSION_KEY);
    if (!data) return false;
    const { expiresAt } = JSON.parse(data);
    return Date.now() < expiresAt;
  } catch {
    return false;
  }
}

function setTiAuthenticated() {
  sessionStorage.setItem(
    TI_SESSION_KEY,
    JSON.stringify({ expiresAt: Date.now() + TI_SESSION_EXPIRY })
  );
}

export default function TiPanel() {
  const navigate = useNavigate();
  const [abaAtiva, setAbaAtiva] = useState("reset-pin");

  // Reset PIN state
  const [buscarApelido, setBuscarApelido] = useState("");
  const [usuarioEncontrado, setUsuarioEncontrado] = useState(null);
  const [novoPinTemp, setNovoPinTemp] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);

  // Permissões state
  const [usuarios, setUsuarios] = useState([]);
  const [usuariosLoading, setUsuariosLoading] = useState(false);
  const [usuarioSelecionado, setUsuarioSelecionado] = useState(null);
  const [linhasPermitidas, setLinhasPermitidas] = useState([]);
  const [linhasPodeRefugar, setLinhasPodeRefugar] = useState([]);
  const [permissoesSaving, setPermissoesSaving] = useState(false);
  const [permissoesError, setPermissoesError] = useState("");
  const [permissoesSuccess, setPermissoesSuccess] = useState(false);

  useEffect(() => {
    if (!isTiAuthenticated()) {
      navigate("/login");
      return;
    }
  }, [navigate]);

  useEffect(() => {
    if (abaAtiva === "permissoes") {
      carregarUsuarios();
    }
  }, [abaAtiva]);

  useEffect(() => {
    if (usuarioSelecionado) {
      const permitidas = usuarioSelecionado.linhas_permitidas || [];
      setLinhasPermitidas(Array.isArray(permitidas) ? [...permitidas] : []);
      const podeRefugar = usuarioSelecionado.linhas_pode_refugar || [];
      setLinhasPodeRefugar(Array.isArray(podeRefugar) ? [...podeRefugar] : []);
    } else {
      setLinhasPermitidas([]);
      setLinhasPodeRefugar([]);
    }
  }, [usuarioSelecionado]);

  async function carregarUsuarios() {
    if (!supabase) return;
    setUsuariosLoading(true);
    try {
      let { data, error } = await supabase
        .from("profiles")
        .select("id, apelido, nome_completo, ativo, linhas_permitidas, linhas_pode_refugar")
        .order("apelido");

      // Se falhar (ex: coluna linhas_pode_refugar não existe), tenta sem ela
      if (error && (error.message?.includes("linhas_pode_refugar") || error.code === "42703")) {
        const res = await supabase
          .from("profiles")
          .select("id, apelido, nome_completo, ativo, linhas_permitidas")
          .order("apelido");
        data = res.data;
        error = res.error;
      }
      if (error) throw error;
      setUsuarios((data || []).map((u) => ({ ...u, linhas_pode_refugar: u.linhas_pode_refugar ?? [] })));
    } catch (err) {
      console.error("Erro ao carregar usuários:", err);
      setUsuarios([]);
    } finally {
      setUsuariosLoading(false);
    }
  }

  const handleBuscarUsuario = async () => {
    if (!buscarApelido.trim()) {
      setResetError("Por favor, informe o apelido do usuário.");
      return;
    }

    if (!supabase) {
      setResetError("Erro: Supabase não configurado.");
      return;
    }

    setResetLoading(true);
    setResetError("");

    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("id, apelido, nome_completo, ativo")
        .eq("apelido", buscarApelido.trim())
        .single();

      if (error) {
        if (error.code === "PGRST116") {
          setResetError("Apelido não encontrado.");
        } else {
          setResetError("Erro ao buscar usuário. Tente novamente.");
        }
        setUsuarioEncontrado(null);
        setResetLoading(false);
        return;
      }

      setUsuarioEncontrado(profile);
      setResetLoading(false);
    } catch (err) {
      console.error("Erro ao buscar usuário:", err);
      setResetError(`Erro inesperado: ${err.message}`);
      setResetLoading(false);
    }
  };

  const handleGerarPinTemp = () => {
    setNovoPinTemp(String(Math.floor(1000 + Math.random() * 9000)));
  };

  const handleResetarPin = async () => {
    if (!usuarioEncontrado || !novoPinTemp) {
      setResetError("Por favor, gere um PIN temporário.");
      return;
    }

    if (!/^\d{4}$/.test(novoPinTemp)) {
      setResetError("O PIN temporário deve ter 4 dígitos.");
      return;
    }

    if (!supabase) {
      setResetError("Erro: Supabase não configurado.");
      return;
    }

    setResetLoading(true);
    setResetError("");

    try {
      const pinHash = await bcrypt.hash(novoPinTemp, 10);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          pin_hash: pinHash,
          pin_reset_required: true,
        })
        .eq("id", usuarioEncontrado.id);

      if (updateError) throw updateError;

      setResetSuccess(true);
      setTimeout(() => {
        setBuscarApelido("");
        setUsuarioEncontrado(null);
        setNovoPinTemp("");
        setResetSuccess(false);
      }, 3000);
    } catch (err) {
      setResetError(`Erro ao resetar PIN: ${err.message}`);
    } finally {
      setResetLoading(false);
    }
  };

  function toggleLinha(nomeLinha) {
    setLinhasPermitidas((prev) =>
      prev.includes(nomeLinha)
        ? prev.filter((l) => l !== nomeLinha)
        : [...prev, nomeLinha]
    );
  }

  function toggleLinhaPodeRefugar(nomeLinha) {
    setLinhasPodeRefugar((prev) =>
      prev.includes(nomeLinha)
        ? prev.filter((l) => l !== nomeLinha)
        : [...prev, nomeLinha]
    );
  }

  async function salvarPermissoes() {
    if (!usuarioSelecionado || !supabase) return;

    setPermissoesSaving(true);
    setPermissoesError("");
    setPermissoesSuccess(false);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          linhas_permitidas: linhasPermitidas,
          linhas_pode_refugar: linhasPodeRefugar,
        })
        .eq("id", usuarioSelecionado.id);

      if (error) throw error;

      setPermissoesSuccess(true);
      setUsuarioSelecionado((u) => ({
        ...u,
        linhas_permitidas: linhasPermitidas,
        linhas_pode_refugar: linhasPodeRefugar,
      }));
      setUsuarios((prev) =>
        prev.map((u) =>
          u.id === usuarioSelecionado.id
            ? { ...u, linhas_permitidas: linhasPermitidas, linhas_pode_refugar: linhasPodeRefugar }
            : u
        )
      );
      setTimeout(() => setPermissoesSuccess(false), 3000);
    } catch (err) {
      setPermissoesError(`Erro ao salvar: ${err.message}`);
    } finally {
      setPermissoesSaving(false);
    }
  }

  const handleSair = () => {
    sessionStorage.removeItem(TI_SESSION_KEY);
    navigate("/login");
  };

  if (!isTiAuthenticated()) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-amber-50">
      <div className="max-w-4xl mx-auto p-4 sm:p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <img src={brazilataLogo} alt="Brazilata" className="h-10" />
            <div>
              <h1 className="text-xl font-bold text-emerald-900 flex items-center gap-2">
                <Settings className="h-6 w-6" />
                Painel TI
              </h1>
              <p className="text-sm text-emerald-600">Reset de PIN, Permissões e Documentação</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleSair} className="border-emerald-200">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={abaAtiva === "reset-pin" ? "default" : "outline"}
            onClick={() => setAbaAtiva("reset-pin")}
            className={abaAtiva === "reset-pin" ? "bg-emerald-600 hover:bg-emerald-700" : "border-emerald-200"}
          >
            <Lock className="h-4 w-4 mr-2" />
            Reset PIN
          </Button>
          <Button
            variant={abaAtiva === "permissoes" ? "default" : "outline"}
            onClick={() => setAbaAtiva("permissoes")}
            className={abaAtiva === "permissoes" ? "bg-emerald-600 hover:bg-emerald-700" : "border-emerald-200"}
          >
            <Shield className="h-4 w-4 mr-2" />
            Permissões de Usuário
          </Button>
          <Button
            variant={abaAtiva === "documentacao" ? "default" : "outline"}
            onClick={() => setAbaAtiva("documentacao")}
            className={abaAtiva === "documentacao" ? "bg-emerald-600 hover:bg-emerald-700" : "border-emerald-200"}
          >
            <FileText className="h-4 w-4 mr-2" />
            Documentação
          </Button>
        </div>

        {/* Reset PIN */}
        {abaAtiva === "reset-pin" && (
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle className="text-emerald-900">Reset de PIN</CardTitle>
              <CardDescription>
                Busque o usuário pelo apelido e gere um PIN temporário. O usuário precisará definir um novo PIN ao fazer login.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  type="text"
                  value={buscarApelido}
                  onChange={(e) => {
                    setBuscarApelido(e.target.value);
                    setUsuarioEncontrado(null);
                    setResetError("");
                  }}
                  placeholder="Digite o apelido"
                  className="border-emerald-200"
                  disabled={resetLoading}
                />
                <Button
                  onClick={handleBuscarUsuario}
                  disabled={resetLoading || !buscarApelido.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  <Search className="h-4 w-4 mr-2" />
                  Buscar
                </Button>
              </div>

              {usuarioEncontrado && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-4">
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">Usuário Encontrado:</p>
                    <p className="text-sm text-emerald-800">Apelido: {usuarioEncontrado.apelido}</p>
                    <p className="text-sm text-emerald-800">Nome: {usuarioEncontrado.nome_completo}</p>
                    <p className={`text-xs mt-1 ${usuarioEncontrado.ativo ? "text-green-600" : "text-red-600"}`}>
                      Status: {usuarioEncontrado.ativo ? "Ativo" : "Inativo"}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Input
                      type="text"
                      value={novoPinTemp}
                      onChange={(e) => {
                        const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                        setNovoPinTemp(v);
                      }}
                      placeholder="PIN temporário (4 dígitos)"
                      maxLength={4}
                      className="border-emerald-200 w-32"
                      disabled={resetLoading}
                    />
                    <Button
                      variant="outline"
                      onClick={handleGerarPinTemp}
                      disabled={resetLoading}
                      className="border-emerald-200"
                    >
                      Gerar
                    </Button>
                  </div>

                  {resetError && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                      <p className="text-red-800 text-sm">{resetError}</p>
                    </div>
                  )}

                  {resetSuccess && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                      <p className="text-green-800 text-sm">
                        PIN temporário definido! O usuário precisará definir um novo PIN ao fazer login.
                      </p>
                    </div>
                  )}

                  <Button
                    onClick={handleResetarPin}
                    disabled={resetLoading || !novoPinTemp || resetSuccess}
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                  >
                    {resetLoading ? "Resetando..." : "Resetar PIN"}
                  </Button>
                </div>
              )}

              {resetError && !usuarioEncontrado && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                  <p className="text-red-800 text-sm">{resetError}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Permissões de Usuário */}
        {abaAtiva === "permissoes" && (
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle className="text-emerald-900 flex items-center gap-2">
                <Users className="h-5 w-5" />
                Permissões de Acesso às Linhas
              </CardTitle>
              <CardDescription>
                Selecione um usuário e marque as linhas de montagem que ele pode acessar. Usuários só conseguem entrar nas linhas permitidas.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {usuariosLoading ? (
                <p className="text-emerald-600">Carregando usuários...</p>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label className="text-emerald-900">Usuário</Label>
                    <select
                      value={usuarioSelecionado?.id || ""}
                      onChange={(e) => {
                        const id = e.target.value;
                        const u = usuarios.find((x) => x.id === id);
                        setUsuarioSelecionado(u || null);
                      }}
                      className="w-full border border-emerald-200 rounded-lg px-3 py-2 bg-white text-emerald-900 focus:border-emerald-400 focus:ring-1 focus:ring-emerald-200"
                    >
                      <option value="">Selecione um usuário</option>
                      {usuarios.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.apelido} - {u.nome_completo}
                          {!u.ativo ? " (Inativo)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {usuarioSelecionado && (
                    <div className="space-y-4">
                      <div>
                        <Label className="text-emerald-900 block mb-2">Linhas permitidas</Label>
                        <p className="text-xs text-emerald-600 mb-3">
                          Marque as linhas que este usuário pode acessar no login. Se nenhuma for marcada, o usuário não verá nenhuma linha.
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {LINHAS.map((linha) => (
                            <label
                              key={linha.id}
                              className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                                linhasPermitidas.includes(linha.name)
                                  ? "border-emerald-400 bg-emerald-50"
                                  : "border-emerald-200 bg-white hover:bg-emerald-50/50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={linhasPermitidas.includes(linha.name)}
                                onChange={() => toggleLinha(linha.name)}
                                className="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-400"
                              />
                              <img src={linha.image} alt={linha.name} className="w-8 h-8 object-cover rounded" />
                              <span className="text-sm font-medium text-emerald-900">{linha.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      {permissoesError && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2">
                          <XCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                          <p className="text-red-800 text-sm">{permissoesError}</p>
                        </div>
                      )}

                      {permissoesSuccess && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
                          <p className="text-green-800 text-sm">Permissões salvas com sucesso!</p>
                        </div>
                      )}

                      <div className="border-t border-emerald-200 pt-4 mt-4">
                        <Label className="text-emerald-900 block mb-2">Linhas onde pode Refugar</Label>
                        <p className="text-xs text-emerald-600 mb-3">
                          Marque as linhas em que este usuário pode apertar o botão &quot;Refugar&quot; nos registros.
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {LINHAS.map((linha) => (
                            <label
                              key={`refugar-${linha.id}`}
                              className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                                linhasPodeRefugar.includes(linha.name)
                                  ? "border-orange-400 bg-orange-50"
                                  : "border-emerald-200 bg-white hover:bg-orange-50/50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={linhasPodeRefugar.includes(linha.name)}
                                onChange={() => toggleLinhaPodeRefugar(linha.name)}
                                className="rounded border-orange-300 text-orange-600 focus:ring-orange-400"
                              />
                              <img src={linha.image} alt={linha.name} className="w-8 h-8 object-cover rounded" />
                              <span className="text-sm font-medium text-emerald-900">{linha.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <Button
                        onClick={salvarPermissoes}
                        disabled={permissoesSaving}
                        className="bg-emerald-600 hover:bg-emerald-700"
                      >
                        {permissoesSaving ? "Salvando..." : "Salvar Permissões"}
                      </Button>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Documentação do Sistema */}
        {abaAtiva === "documentacao" && (
          <div className="space-y-6">
            <Card className="border-emerald-200">
              <CardHeader>
                <CardTitle className="text-emerald-900 flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  DOCUMENTAÇÃO FUNCIONAL – RELATE
                </CardTitle>
                <CardDescription>
                  Controle de Estragos e Gestão Operacional
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-10">
                {/* 1. Introdução */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-2">1. Introdução</h3>
                  <p className="text-sm text-emerald-800 mb-3">
                    O RELATE é um sistema corporativo de Controle de Estragos desenvolvido para garantir rastreabilidade, padronização e análise estratégica de ocorrências nas linhas de montagem.
                  </p>
                  <p className="text-sm text-emerald-800 font-medium mb-1">Seu objetivo é:</p>
                  <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside">
                    <li>Digitalizar registros operacionais</li>
                    <li>Reduzir perdas por falta de rastreabilidade</li>
                    <li>Fornecer indicadores gerenciais em tempo real</li>
                    <li>Garantir conformidade com LGPD</li>
                    <li>Melhorar a comunicação entre áreas produtivas</li>
                  </ul>
                </section>

                {/* 2. Escopo do Sistema */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-2">2. Escopo do Sistema</h3>
                  <p className="text-sm text-emerald-800 mb-2">O sistema atende as seguintes linhas produtivas:</p>
                  <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside mb-3">
                    <li>16 Litros</li>
                    <li>18 Litros</li>
                    <li>1/4</li>
                    <li>Aerossol</li>
                    <li>Híbrido</li>
                    <li>Galão</li>
                  </ul>
                  <p className="text-sm text-emerald-800 font-medium mb-1">Abrange:</p>
                  <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside">
                    <li>Registro de refugos</li>
                    <li>Registro e resolução de divergências</li>
                    <li>Comunicação interna por linha</li>
                    <li>Geração de relatórios</li>
                    <li>Análise gráfica e exportação de dados</li>
                  </ul>
                </section>

                {/* 3. Governança e Perfis de Acesso */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-2">3. Governança e Perfis de Acesso</h3>
                  <h4 className="text-sm font-medium text-emerald-800 mb-2">Atores do Sistema</h4>
                  <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside mb-3">
                    <li>Operador</li>
                    <li>Moderador</li>
                    <li>Administrador</li>
                    <li>TI</li>
                    <li>Sistema (Infraestrutura)</li>
                  </ul>
                  <p className="text-sm text-emerald-800">
                    <strong>Princípio Aplicado:</strong> Princípio do menor privilégio — cada perfil possui apenas os acessos estritamente necessários.
                  </p>
                </section>

                {/* 4. Casos de Uso Estratégicos */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-4">4. Casos de Uso Estratégicos</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                      <p className="font-medium text-emerald-900 text-sm mb-2">Operador</p>
                      <ul className="text-xs text-emerald-800 space-y-1 list-disc list-inside">
                        <li>Autenticação segura via PIN</li>
                        <li>Registro de refugo</li>
                        <li>Registro de divergência</li>
                        <li>Comunicação operacional</li>
                        <li>Consulta de histórico</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                      <p className="font-medium text-emerald-900 text-sm mb-2">Moderador</p>
                      <ul className="text-xs text-emerald-800 space-y-1 list-disc list-inside">
                        <li>Tratamento e encerramento de divergências</li>
                        <li>Monitoramento de métricas da linha</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                      <p className="font-medium text-emerald-900 text-sm mb-2">Administrador</p>
                      <ul className="text-xs text-emerald-800 space-y-1 list-disc list-inside">
                        <li>Dashboard gerencial consolidado</li>
                        <li>Exportação de dados (Excel)</li>
                        <li>Gestão de relatórios (PDF)</li>
                        <li>Gestão de usuários</li>
                        <li>Monitoramento de indicadores</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                      <p className="font-medium text-emerald-900 text-sm mb-2">TI</p>
                      <ul className="text-xs text-emerald-800 space-y-1 list-disc list-inside">
                        <li>Reset de credenciais</li>
                        <li>Auditoria de acessos</li>
                        <li>Desativação de usuários</li>
                        <li>Governança de segurança</li>
                      </ul>
                    </div>
                  </div>
                </section>

                {/* 5. Fluxos Operacionais Críticos */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-4 flex items-center gap-2">
                    <Workflow className="h-5 w-5" />
                    5. Fluxos Operacionais Críticos
                  </h3>
                  <div className="space-y-4">
                    <div className="rounded-lg border border-emerald-300 bg-emerald-50/70 p-4">
                      <p className="font-semibold text-emerald-900 text-sm mb-3">Registro de Refugo</p>
                      <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside">
                        <li>Autenticação validada via hash Bcrypt</li>
                        <li>Registro salvo na base de dados</li>
                        <li>Atualização automática em dashboard (tempo real)</li>
                        <li>Backup automatizado diário</li>
                      </ul>
                    </div>
                    <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
                      <p className="font-semibold text-red-900 text-sm mb-3">Reset Controlado de PIN</p>
                      <ul className="text-sm text-red-800 space-y-1 list-disc list-inside">
                        <li>Acesso exclusivo da área de TI</li>
                        <li>Geração de PIN temporário</li>
                        <li>Obrigatoriedade de redefinição no primeiro login</li>
                        <li>Registro de auditoria</li>
                      </ul>
                    </div>
                  </div>
                </section>

                {/* 6. Arquitetura Tecnológica */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-4 flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    6. Arquitetura Tecnológica
                  </h3>
                  <p className="text-sm text-emerald-800 mb-3">Arquitetura moderna, baseada em modelo serverless:</p>
                  <div className="rounded-lg border border-emerald-200 bg-white p-4 space-y-4 mb-3">
                    <div className="text-center font-mono text-sm text-emerald-800 space-y-1">
                      <p>Usuários</p>
                      <p>↓</p>
                      <p>Frontend (React – hospedado na Vercel)</p>
                      <p>↓</p>
                      <p>Backend (Supabase)</p>
                      <p>↓</p>
                      <p>Banco de Dados PostgreSQL</p>
                    </div>
                  </div>
                  <p className="text-sm text-emerald-800 font-medium mb-2">Componentes de segurança:</p>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-xs">Autenticação anônima controlada</span>
                    <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-xs">Hash Bcrypt para credenciais</span>
                    <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-xs">Row Level Security (RLS)</span>
                    <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-xs">Realtime</span>
                    <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-xs">Backup automatizado</span>
                  </div>
                </section>

                {/* 7. Segurança da Informação e LGPD */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-4 flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    7. Segurança da Informação e LGPD
                  </h3>
                  <p className="text-sm text-emerald-800 mb-3">
                    O sistema foi projetado sob o conceito de <strong>Privacy by Design</strong>.
                  </p>
                  <p className="text-sm text-emerald-800 font-medium mb-1">Medidas Técnicas Implementadas:</p>
                  <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside mb-4">
                    <li>PIN armazenado apenas em hash irreversível</li>
                    <li>Isolamento de dados via RLS</li>
                    <li>Controle de acesso por função</li>
                    <li>Registro de consentimento</li>
                    <li>Minimização de coleta de dados</li>
                  </ul>
                  <p className="text-sm text-emerald-800 font-medium mb-1">Dados NÃO Coletados:</p>
                  <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside">
                    <li>CPF</li>
                    <li>Email pessoal</li>
                    <li>Telefone</li>
                    <li>Endereço</li>
                  </ul>
                </section>

                {/* 8. Continuidade Operacional */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-2">8. Continuidade Operacional</h3>
                  <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside">
                    <li>Backup automatizado diário</li>
                    <li>Estrutura escalável em nuvem</li>
                    <li>Possibilidade de replicação para múltiplas unidades</li>
                    <li>Separação lógica por unidade</li>
                  </ul>
                </section>

                {/* 9. Estratégia de Escalabilidade Nacional */}
                <section>
                  <h3 className="text-lg font-semibold text-emerald-900 mb-2">9. Estratégia de Escalabilidade Nacional</h3>
                  <p className="text-sm text-emerald-800 mb-2">O modelo atual permite:</p>
                  <ul className="text-sm text-emerald-800 space-y-1 list-disc list-inside mb-3">
                    <li>Expansão para múltiplas fábricas</li>
                    <li>Criação de dashboards específicos por área</li>
                    <li>Segmentação por unidade</li>
                    <li>Consolidação de dados corporativos</li>
                  </ul>
                  <p className="text-sm text-emerald-800">
                    Infraestrutura suporta crescimento horizontal sem necessidade de reescrita do sistema.
                  </p>
                </section>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

export { isTiAuthenticated, setTiAuthenticated };
