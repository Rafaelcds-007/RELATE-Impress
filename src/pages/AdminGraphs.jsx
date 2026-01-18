import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { ArrowLeft, TrendingUp, Calendar, Filter, Factory } from "lucide-react";
import brazilataBackImage from "../imagem/Brazilata.back.png";

// Lista de linhas de montagem
const LINHAS_MONTAGEM = [
  { id: "todas", name: "Todas as Linhas" },
  { id: "16 Litros", name: "16 Litros" },
  { id: "18 Litros", name: "18 Litros" },
  { id: "1/4", name: "1/4" },
  { id: "Aerossol", name: "Aerossol" },
  { id: "Híbrido", name: "Híbrido" },
  { id: "Galão", name: "Galão" },
];

export default function AdminGraphs() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterMode, setFilterMode] = useState("all"); // "all", "refugos", "divergencias"
  const [linhaFiltro, setLinhaFiltro] = useState("todas"); // Filtro por linha de montagem
  
  // Dados brutos (sem filtro de linha)
  const [rawDivergencias, setRawDivergencias] = useState([]);
  const [rawRegistros, setRawRegistros] = useState([]);
  const [rawDivergenciasResolvidas, setRawDivergenciasResolvidas] = useState([]);
  
  // Dados processados para os gráficos
  const [divergenciasData, setDivergenciasData] = useState([]);
  const [refugosData, setRefugosData] = useState([]);
  const [divergenciasCorrigidasData, setDivergenciasCorrigidasData] = useState([]);

  // Carregar dados dos backups (dados brutos)
  useEffect(() => {
    async function loadBackupData() {
      if (!supabase) {
        setError("Supabase não configurado");
        setLoading(false);
        return;
      }

      try {
        // Verifica autenticação
        let { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          const { error: authError } = await supabase.auth.signInAnonymously();
          if (authError) {
            setError("Erro ao autenticar: " + authError.message);
            setLoading(false);
            return;
          }
          const { data: { session: newSession } } = await supabase.auth.getSession();
          if (!newSession) {
            setError("Erro ao obter sessão após autenticação");
            setLoading(false);
            return;
          }
          session = newSession;
        }

        // Buscar divergências pendentes dos backups
        const { data: divergenciasBackup, error: divError } = await supabase
          .from("divergencias_backup")
          .select("*")
          .eq("status", "pendente")
          .order("created_at", { ascending: true });

        if (divError) {
          console.error("Erro ao carregar divergências:", divError);
        } else if (divergenciasBackup) {
          setRawDivergencias(divergenciasBackup);
        }

        // Buscar refugos dos backups (tabela registros_backup)
        const { data: registrosBackup, error: registrosError } = await supabase
          .from("registros_backup")
          .select("*")
          .order("created_at", { ascending: true });

        if (registrosError) {
          console.error("Erro ao carregar registros (refugos):", registrosError);
        } else if (registrosBackup) {
          setRawRegistros(registrosBackup);
        }

        // Buscar divergências corrigidas (resolvidas) dos backups
        const { data: divergenciasResolvidas, error: resolvidasError } = await supabase
          .from("divergencias_backup")
          .select("*")
          .eq("status", "resolvido")
          .order("created_at", { ascending: true });

        if (resolvidasError) {
          console.error("Erro ao carregar divergências resolvidas:", resolvidasError);
        } else if (divergenciasResolvidas) {
          setRawDivergenciasResolvidas(divergenciasResolvidas);
        }
      } catch (err) {
        console.error("Erro ao carregar dados:", err);
        setError("Erro ao carregar dados: " + err.message);
      } finally {
        setLoading(false);
      }
    }

    loadBackupData();
  }, []);

  // Processar dados quando o filtro de linha mudar
  useEffect(() => {
    // Função para filtrar dados por linha
    const filtrarPorLinha = (dados) => {
      if (linhaFiltro === "todas") return dados;
      return dados.filter((item) => item.linha === linhaFiltro);
    };

    // Processar divergências pendentes
    const divergenciasFiltradas = filtrarPorLinha(rawDivergencias);
    const groupedDivergencias = groupByDate(divergenciasFiltradas, "created_at");
    setDivergenciasData(formatChartData(groupedDivergencias));

    // Processar refugos (soma da coluna numero)
    const registrosFiltrados = filtrarPorLinha(rawRegistros);
    const groupedRefugos = sumByDate(registrosFiltrados, "created_at", "numero");
    setRefugosData(formatChartData(groupedRefugos));

    // Processar divergências corrigidas
    const resolvidasFiltradas = filtrarPorLinha(rawDivergenciasResolvidas);
    const groupedResolvidas = groupByDate(resolvidasFiltradas, "created_at");
    setDivergenciasCorrigidasData(formatChartData(groupedResolvidas));
  }, [linhaFiltro, rawDivergencias, rawRegistros, rawDivergenciasResolvidas]);

  // Função para agrupar dados por data (conta registros)
  function groupByDate(data, dateField) {
    const grouped = {};
    
    data.forEach((item) => {
      const dateValue = item[dateField] || item.created_at || item.data;
      if (!dateValue) return;

      // Garantir que a data seja parseada corretamente
      // Se for string ISO (formato do Supabase), new Date() já funciona corretamente
      const date = new Date(dateValue);
      
      // Verificar se a data é válida
      if (isNaN(date.getTime())) {
        console.warn("Data inválida encontrada:", dateValue);
        return;
      }

      // Formatar como dd/mm/yyyy
      const dia = String(date.getDate()).padStart(2, "0");
      const mes = String(date.getMonth() + 1).padStart(2, "0");
      const ano = date.getFullYear();
      const dateKey = `${dia}/${mes}/${ano}`;

      if (!grouped[dateKey]) {
        grouped[dateKey] = 0;
      }
      grouped[dateKey]++;
    });

    return grouped;
  }

  // Função para somar valores de uma coluna por data
  function sumByDate(data, dateField, sumField) {
    const grouped = {};
    
    data.forEach((item) => {
      const dateValue = item[dateField] || item.created_at || item.data;
      if (!dateValue) return;

      // Garantir que a data seja parseada corretamente
      const date = new Date(dateValue);
      
      // Verificar se a data é válida
      if (isNaN(date.getTime())) {
        console.warn("Data inválida encontrada:", dateValue);
        return;
      }

      // Formatar como dd/mm/yyyy
      const dia = String(date.getDate()).padStart(2, "0");
      const mes = String(date.getMonth() + 1).padStart(2, "0");
      const ano = date.getFullYear();
      const dateKey = `${dia}/${mes}/${ano}`;

      // Obter o valor da coluna a ser somada (convertido para número)
      const value = parseFloat(item[sumField]) || 0;

      if (!grouped[dateKey]) {
        grouped[dateKey] = 0;
      }
      grouped[dateKey] += value;
    });

    return grouped;
  }

  // Função para formatar dados para o gráfico
  function formatChartData(groupedData) {
    return Object.entries(groupedData)
      .map(([date, count]) => ({
        data: date,
        quantidade: count,
      }))
      .sort((a, b) => {
        // Ordenar por data
        const dateA = new Date(a.data.split("/").reverse().join("-"));
        const dateB = new Date(b.data.split("/").reverse().join("-"));
        return dateA - dateB;
      });
  }

  // Combinar todos os dados em um único dataset para comparação
  const combinedData = (() => {
    const allDates = new Set([
      ...divergenciasData.map((d) => d.data),
      ...refugosData.map((d) => d.data),
      ...divergenciasCorrigidasData.map((d) => d.data),
    ]);

    return Array.from(allDates)
      .sort((a, b) => {
        const dateA = new Date(a.split("/").reverse().join("-"));
        const dateB = new Date(b.split("/").reverse().join("-"));
        return dateA - dateB;
      })
      .map((date) => ({
        data: date,
        divergencias:
          divergenciasData.find((d) => d.data === date)?.quantidade || 0,
        refugos: refugosData.find((d) => d.data === date)?.quantidade || 0,
        divergenciasCorrigidas:
          divergenciasCorrigidasData.find((d) => d.data === date)?.quantidade ||
          0,
      }));
  })();

  if (loading) {
    return (
      <div
        className="min-h-screen relative flex items-center justify-center"
        style={{
          backgroundImage: `url(${brazilataBackImage})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundAttachment: "fixed",
        }}
      >
        <div className="absolute inset-0 bg-black/20 backdrop-blur-md"></div>
        <div className="relative z-10 text-center">
          <div className="text-white text-xl drop-shadow-lg">
            Carregando dados dos gráficos...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen relative overflow-x-hidden"
      style={{
        backgroundImage: `url(${brazilataBackImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      {/* Overlay com blur radial */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backdropFilter: "blur(15px)",
          WebkitBackdropFilter: "blur(15px)",
          maskImage:
            "radial-gradient(ellipse 90% 90% at center, transparent 40%, black 85%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 90% 90% at center, transparent 40%, black 85%)",
        }}
      ></div>

      {/* Conteúdo */}
      <div className="relative z-10 container mx-auto px-3 sm:px-4 py-4 sm:py-8 max-w-full">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="flex items-center space-x-2 sm:space-x-4 flex-1 min-w-0">
            <Button
              variant="outline"
              onClick={() => navigate("/admin")}
              className="border-white/30 bg-white/80 backdrop-blur-sm text-emerald-700 hover:bg-white/90 text-sm sm:text-base flex-shrink-0"
            >
              <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Voltar</span>
            </Button>
            <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
              <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-emerald-400 flex-shrink-0" />
              <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white drop-shadow-lg truncate min-w-0">
                Visualização de Gráficos
              </h1>
            </div>
          </div>
          
          {/* Filtros */}
          <div className="flex flex-col sm:flex-row items-center justify-center w-full sm:w-auto gap-3">
            {/* Filtro por Linha de Montagem */}
            <div className="flex items-center gap-2">
              <Factory className="h-4 w-4 text-amber-400 flex-shrink-0" />
              <Select value={linhaFiltro} onValueChange={setLinhaFiltro}>
                <SelectTrigger className="w-[180px] bg-black/60 backdrop-blur-sm border-amber-400/50 text-amber-100 h-9">
                  <SelectValue placeholder="Selecione a linha" />
                </SelectTrigger>
                <SelectContent className="bg-gray-900 border-amber-400/50">
                  {LINHAS_MONTAGEM.map((linha) => (
                    <SelectItem
                      key={linha.id}
                      value={linha.id}
                      className="text-amber-100 focus:bg-amber-500/20 focus:text-amber-50"
                    >
                      {linha.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Filtro por Tipo de Dado */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-emerald-400 flex-shrink-0" />
              <div className="flex items-center gap-1 bg-black/60 backdrop-blur-sm border border-emerald-400/50 rounded-lg p-1">
                <Button
                  variant={filterMode === "all" ? "default" : "ghost"}
                  onClick={() => setFilterMode("all")}
                  className={`text-xs sm:text-sm h-7 px-2 ${
                    filterMode === "all"
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "text-emerald-200 hover:bg-emerald-500/20"
                  }`}
                >
                  Todos
                </Button>
                <Button
                  variant={filterMode === "refugos" ? "default" : "ghost"}
                  onClick={() => setFilterMode("refugos")}
                  className={`text-xs sm:text-sm h-7 px-2 ${
                    filterMode === "refugos"
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "text-blue-200 hover:bg-blue-500/20"
                  }`}
                >
                  Refugos
                </Button>
                <Button
                  variant={filterMode === "divergencias" ? "default" : "ghost"}
                  onClick={() => setFilterMode("divergencias")}
                  className={`text-xs sm:text-sm h-7 px-2 ${
                    filterMode === "divergencias"
                      ? "bg-red-600 text-white hover:bg-red-700"
                      : "text-red-200 hover:bg-red-500/20"
                  }`}
                >
                  Divergências
                </Button>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <Card className="mb-6 bg-red-500/20 backdrop-blur-sm border-red-400/50">
            <CardContent className="pt-6">
              <p className="text-red-300">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Gráfico Comparativo - Todos os dados juntos */}
        <Card className="mb-6 bg-black/90 backdrop-blur-sm border-emerald-400/50">
          <CardHeader>
            <CardTitle className="text-emerald-300 text-lg sm:text-xl flex items-center">
              <Calendar className="h-5 w-5 mr-2" />
              Visão Geral Comparativa
              {linhaFiltro !== "todas" && (
                <span className="ml-2 text-amber-400 text-sm font-normal">
                  - {LINHAS_MONTAGEM.find(l => l.id === linhaFiltro)?.name}
                </span>
              )}
            </CardTitle>
            <CardDescription className="text-emerald-200">
              Comparação entre divergências, refugos e divergências corrigidas
              ao longo do tempo
              {linhaFiltro === "todas" ? " (todas as linhas)" : ""}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {combinedData.length === 0 ? (
              <div className="text-center py-12 text-emerald-200">
                <p className="text-lg font-medium">Nenhum dado disponível</p>
                <p className="text-sm mt-2">
                  Os dados de backup ainda não foram carregados
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={combinedData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis
                    dataKey="data"
                    stroke="#9ca3af"
                    style={{ fontSize: "12px" }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis stroke="#9ca3af" style={{ fontSize: "12px" }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1f2937",
                      border: "1px solid #374151",
                      borderRadius: "8px",
                      color: "#fff",
                    }}
                  />
                  <Legend
                    wrapperStyle={{ color: "#9ca3af" }}
                    iconType="line"
                  />
                  {(filterMode === "all" || filterMode === "divergencias") && (
                    <Line
                      type="monotone"
                      dataKey="divergencias"
                      stroke="#ef4444"
                      strokeWidth={3}
                      name="Divergências Pendentes"
                      dot={{ fill: "#ef4444", r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                  {(filterMode === "all" || filterMode === "refugos") && (
                    <Line
                      type="monotone"
                      dataKey="refugos"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      name="Refugos"
                      dot={{ fill: "#3b82f6", r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                  {(filterMode === "all" || filterMode === "divergencias") && (
                    <Line
                      type="monotone"
                      dataKey="divergenciasCorrigidas"
                      stroke="#10b981"
                      strokeWidth={3}
                      name="Divergências Corrigidas"
                      dot={{ fill: "#10b981", r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Grid de Gráficos Individuais */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Gráfico de Divergências Pendentes */}
          <Card className="bg-black/90 backdrop-blur-sm border-red-400/50">
            <CardHeader>
              <CardTitle className="text-red-300 text-base sm:text-lg">
                Divergências Pendentes
              </CardTitle>
              <CardDescription className="text-red-200 text-xs sm:text-sm">
                Evolução ao longo do tempo
              </CardDescription>
            </CardHeader>
            <CardContent>
              {divergenciasData.length === 0 ? (
                <div className="text-center py-8 text-red-200 text-sm">
                  Nenhum dado disponível
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={divergenciasData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="data"
                      stroke="#9ca3af"
                      style={{ fontSize: "10px" }}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis stroke="#9ca3af" style={{ fontSize: "10px" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        borderRadius: "8px",
                        color: "#fff",
                      }}
                    />
                    <Bar
                      dataKey="quantidade"
                      fill="#ef4444"
                      name="Divergências"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Gráfico de Refugos */}
          <Card className="bg-black/90 backdrop-blur-sm border-blue-400/50">
            <CardHeader>
              <CardTitle className="text-blue-300 text-base sm:text-lg">
                Refugos
              </CardTitle>
              <CardDescription className="text-blue-200 text-xs sm:text-sm">
                Evolução ao longo do tempo
              </CardDescription>
            </CardHeader>
            <CardContent>
              {refugosData.length === 0 ? (
                <div className="text-center py-8 text-blue-200 text-sm">
                  Nenhum dado disponível
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={refugosData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="data"
                      stroke="#9ca3af"
                      style={{ fontSize: "10px" }}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis stroke="#9ca3af" style={{ fontSize: "10px" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        borderRadius: "8px",
                        color: "#fff",
                      }}
                    />
                    <Bar
                      dataKey="quantidade"
                      fill="#3b82f6"
                      name="Refugos"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Gráfico de Divergências Corrigidas */}
          <Card className="bg-black/90 backdrop-blur-sm border-green-400/50">
            <CardHeader>
              <CardTitle className="text-green-300 text-base sm:text-lg">
                Divergências Corrigidas
              </CardTitle>
              <CardDescription className="text-green-200 text-xs sm:text-sm">
                Evolução ao longo do tempo
              </CardDescription>
            </CardHeader>
            <CardContent>
              {divergenciasCorrigidasData.length === 0 ? (
                <div className="text-center py-8 text-green-200 text-sm">
                  Nenhum dado disponível
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={divergenciasCorrigidasData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                    <XAxis
                      dataKey="data"
                      stroke="#9ca3af"
                      style={{ fontSize: "10px" }}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis stroke="#9ca3af" style={{ fontSize: "10px" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        borderRadius: "8px",
                        color: "#fff",
                      }}
                    />
                    <Bar
                      dataKey="quantidade"
                      fill="#10b981"
                      name="Divergências Corrigidas"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
