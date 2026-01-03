import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Database, Search } from "lucide-react";
import brazilataBackImage from "../imagem/Brazilata.back.png";

const TABELAS = [
  { label: "Registros", value: "registros_backup" },
  { label: "Estragos", value: "estragos_backup" },
  { label: "Divergências", value: "divergencias_backup" },
  { label: "Mensagens", value: "messages_backup" },
];

export default function AdminBackups() {
  const navigate = useNavigate();
  const [tabela, setTabela] = useState("registros_backup");
  const [data, setData] = useState(""); // Armazena no formato YYYY-MM-DD para a API
  const [dataDisplay, setDataDisplay] = useState(""); // Armazena no formato dd/mm/aaaa para exibição
  const [dados, setDados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  // Função para converter dd/mm/aaaa para YYYY-MM-DD
  const converterDataParaAPI = (dataBr) => {
    if (!dataBr) return "";
    // Remove tudo que não é número
    const apenasNumeros = dataBr.replace(/\D/g, "");
    
    // Se não tem 8 dígitos, retorna vazio
    if (apenasNumeros.length !== 8) return "";
    
    // Formata: dd/mm/aaaa -> aaaa-mm-dd
    const dia = apenasNumeros.substring(0, 2);
    const mes = apenasNumeros.substring(2, 4);
    const ano = apenasNumeros.substring(4, 8);
    
    // Validação básica
    const diaNum = parseInt(dia, 10);
    const mesNum = parseInt(mes, 10);
    const anoNum = parseInt(ano, 10);
    
    if (diaNum < 1 || diaNum > 31 || mesNum < 1 || mesNum > 12 || anoNum < 1900 || anoNum > 2100) {
      return "";
    }
    
    return `${ano}-${mes}-${dia}`;
  };

  // Função para formatar input como dd/mm/aaaa
  const formatarDataInput = (valor) => {
    // Remove tudo que não é número
    const apenasNumeros = valor.replace(/\D/g, "");
    
    // Aplica máscara
    if (apenasNumeros.length === 0) return "";
    if (apenasNumeros.length <= 2) return apenasNumeros;
    if (apenasNumeros.length <= 4) {
      return `${apenasNumeros.substring(0, 2)}/${apenasNumeros.substring(2)}`;
    }
    return `${apenasNumeros.substring(0, 2)}/${apenasNumeros.substring(2, 4)}/${apenasNumeros.substring(4, 8)}`;
  };

  // Handler para mudança no input de data
  const handleDataChange = (e) => {
    const valor = e.target.value;
    const formatado = formatarDataInput(valor);
    setDataDisplay(formatado);
    
    // Converte para YYYY-MM-DD se estiver completo
    if (formatado.length === 10) {
      const dataAPI = converterDataParaAPI(formatado);
      setData(dataAPI);
      if (!dataAPI && formatado.length === 10) {
        setError("Data inválida. Use o formato dd/mm/aaaa");
      } else if (error && error.includes("Data inválida")) {
        setError("");
      }
    } else {
      setData("");
      if (error && error.includes("Data inválida")) {
        setError("");
      }
    }
  };

  async function carregar() {
    if (!supabase) {
      setError("Supabase não configurado");
      return;
    }

    setLoading(true);
    setError("");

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
        // Busca a sessão novamente após autenticação
        const { data: { session: newSession } } = await supabase.auth.getSession();
        if (!newSession) {
          setError("Erro ao obter sessão após autenticação");
          setLoading(false);
          return;
        }
        session = newSession;
      }

      // DEBUG: Log dos valores antes do fetch
      console.log("Tabela enviada:", tabela);
      console.log("Data enviada:", data || "(nenhuma)");

      // Monta URL da Edge Function
      const url =
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/listar-backups` +
        `?tabela=${tabela}` +
        (data && data.trim() !== "" ? `&data=${data}` : "");

      // Fetch correto com Edge Function (GET)
      const res = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Erro na requisição: ${res.status} - ${errorText}`);
      }

      const json = await res.json();
      setDados(Array.isArray(json) ? json : []);
    } catch (err) {
      console.error("Erro ao carregar backups:", err);
      setError("Erro ao carregar dados: " + err.message);
      setDados([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregar();
  }, [tabela]);

  // Obter cabeçalhos da tabela
  const headers = dados.length > 0 ? Object.keys(dados[0]) : [];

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
      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={() => navigate("/admin")}
              className="border-white/30 bg-white/80 backdrop-blur-sm text-emerald-700 hover:bg-white/90"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
            <div className="flex items-center space-x-3">
              <Database className="h-8 w-8 text-purple-400" />
              <h1 className="text-4xl font-bold text-white drop-shadow-lg">
                Visualizar Backups
              </h1>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <Card className="mb-6 bg-black/90 backdrop-blur-sm border-purple-400/50">
          <CardHeader>
            <CardTitle className="text-purple-300">Filtros</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="tabela" className="text-purple-200 mb-2 block">
                  Tabela:
                </Label>
                <Select value={tabela} onValueChange={setTabela}>
                  <SelectTrigger
                    id="tabela"
                    className="bg-white/90 border-purple-300"
                  >
                    <SelectValue placeholder="Selecione uma tabela" />
                  </SelectTrigger>
                  <SelectContent>
                    {TABELAS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="data" className="text-purple-200 mb-2 block">
                  Filtrar por Data (opcional):
                  <span className="text-xs text-purple-400 ml-1">(dd/mm/aaaa)</span>
                </Label>
                <Input
                  id="data"
                  type="text"
                  value={dataDisplay}
                  onChange={handleDataChange}
                  placeholder="dd/mm/aaaa"
                  maxLength={10}
                  className="bg-white/90 border-purple-300"
                />
              </div>

              <div className="flex items-end">
                <Button
                  onClick={carregar}
                  disabled={loading}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Search className="h-4 w-4 mr-2" />
                  {loading ? "Buscando..." : "Buscar"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Mensagens de erro/sucesso */}
        {error && (
          <Card className="mb-6 bg-red-500/20 backdrop-blur-sm border-red-400/50">
            <CardContent className="pt-6">
              <p className="text-red-300">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Tabela de dados */}
        <Card className="bg-black/90 backdrop-blur-sm border-purple-400/50">
          <CardHeader>
            <CardTitle className="text-purple-300">
              Dados ({dados.length} registros)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <p className="text-purple-200">Carregando dados...</p>
              </div>
            ) : dados.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-purple-200">
                  Nenhum registro encontrado nesta tabela de backup
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-purple-400/30">
                      {headers.map((header) => (
                        <th
                          key={header}
                          className="px-4 py-3 text-left text-sm font-semibold text-purple-300 bg-purple-900/30"
                        >
                          {header.replace(/_/g, " ").replace(/\b\w/g, (l) =>
                            l.toUpperCase()
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {dados.map((item, index) => (
                      <tr
                        key={item.id || index}
                        className="border-b border-purple-400/20 hover:bg-purple-900/20 transition-colors"
                      >
                        {headers.map((header) => {
                          const value = item[header];
                          let displayValue = value;

                          // Formatação especial para datas
                          if (
                            header.includes("created_at") ||
                            header.includes("data") ||
                            header.includes("date")
                          ) {
                            displayValue = formatDate(value);
                          } else if (value === null || value === undefined) {
                            displayValue = "-";
                          } else if (typeof value === "object") {
                            displayValue = JSON.stringify(value);
                          } else {
                            displayValue = String(value);
                          }

                          return (
                            <td
                              key={header}
                              className="px-4 py-3 text-sm text-purple-200"
                            >
                              {displayValue}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

