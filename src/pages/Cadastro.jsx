import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ArrowLeft, User, UserCircle, Lock, CheckCircle2, XCircle, FileText, Check } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import bcrypt from "bcryptjs";
import brasilataImage from "../imagem/Brasilata.png";
import brazilataLogo from "../imagem/brazilata.png.png";
import lataHibridoImage from "../imagem/latahibrido.png";

export default function Cadastro() {
  const navigate = useNavigate();
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [apelido, setApelido] = useState("");
  const [pin, setPin] = useState("");
  const [confirmarPin, setConfirmarPin] = useState("");
  const [aceitoTermos, setAceitoTermos] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [termosDialogOpen, setTermosDialogOpen] = useState(false);

  // Validações
  const validarPin = (pin) => {
    return /^\d{4}$/.test(pin);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    // Validações
    if (!nomeCompleto.trim()) {
      setError("Por favor, informe o nome completo.");
      return;
    }

    // Validar se é nome completo (pelo menos 2 palavras)
    const nomeCompletoTrimmed = nomeCompleto.trim();
    const palavrasNoNome = nomeCompletoTrimmed.split(/\s+/).filter(palavra => palavra.length > 0);
    if (palavrasNoNome.length < 2) {
      setError("Por favor, informe seu nome completo (nome e sobrenome).");
      return;
    }

    if (!apelido.trim()) {
      setError("Por favor, informe o apelido.");
      return;
    }

    if (!pin) {
      setError("Por favor, informe o PIN.");
      return;
    }

    if (!validarPin(pin)) {
      setError("O PIN deve conter exatamente 4 dígitos numéricos.");
      return;
    }

    if (pin !== confirmarPin) {
      setError("Os PINs não coincidem.");
      return;
    }

    if (!aceitoTermos) {
      setError("Você deve aceitar os Termos de Uso e Política de Privacidade para continuar.");
      return;
    }

    if (!supabase) {
      setError("Erro: Supabase não configurado. Verifique as variáveis de ambiente.");
      return;
    }

    setLoading(true);

    try {
      // PASSO 1: Verificar se o apelido já existe
      const { data: existingProfile, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("apelido", apelido.trim())
        .single();

      if (checkError && checkError.code !== "PGRST116") {
        // PGRST116 = nenhum resultado encontrado (isso é esperado)
        console.error("Erro ao verificar apelido:", checkError);
        setError("Erro ao verificar apelido. Tente novamente.");
        setLoading(false);
        return;
      }

      if (existingProfile) {
        setError("Este apelido já está em uso. Escolha outro.");
        setLoading(false);
        return;
      }

      // PASSO 2: Criar hash do PIN
      const pinHash = await bcrypt.hash(pin, 10);

      // PASSO 3: Autenticação anônima no Supabase
      const { data: authData, error: authError } = await supabase.auth.signInAnonymously();

      if (authError) {
        console.error("Erro ao criar autenticação anônima:", authError);
        setError(`Erro ao criar conta: ${authError.message}`);
        setLoading(false);
        return;
      }

      if (!authData.user) {
        setError("Erro: Não foi possível criar a sessão de autenticação.");
        setLoading(false);
        return;
      }

      const userId = authData.user.id;

      // PASSO 4: Criar perfil na tabela profiles
      const { error: profileError } = await supabase
        .from("profiles")
        .insert({
          id: userId,
          nome_completo: nomeCompleto.trim(),
          apelido: apelido.trim(),
          pin_hash: pinHash,
          role: "operador", // Role padrão
          ativo: true,
        });

      if (profileError) {
        console.error("Erro ao criar perfil:", profileError);
        // Limpar sessão em caso de erro
        await supabase.auth.signOut();
        setError(`Erro ao criar perfil: ${profileError.message}`);
        setLoading(false);
        return;
      }

      // PASSO 5: Salvar consentimento na tabela consentimentos
      const { error: consentError } = await supabase
        .from("consentimentos")
        .insert({
          user_id: userId,
          versao: "1.0",
          aceitou: true,
        });

      if (consentError) {
        console.error("Erro ao salvar consentimento:", consentError);
        // Não interrompe o cadastro, apenas loga o erro
      }

      // Sucesso
      setSuccess(true);
      setNomeCompleto("");
      setApelido("");
      setPin("");
      setConfirmarPin("");
      setAceitoTermos(false);

      // Fazer logout da sessão anônima (o usuário fará login normalmente depois)
      await supabase.auth.signOut();

      // Redirecionar após 2 segundos
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err) {
      console.error("Erro inesperado:", err);
      setError(`Erro inesperado: ${err.message}`);
      // Limpar sessão em caso de erro
      await supabase.auth.signOut();
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-emerald-50 via-white to-amber-50">
      {/* Left Section - Promotional/Background */}
      <div className="hidden lg:flex lg:w-[60%] relative overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${brasilataImage})` }}
        >
          {/* Overlay com gradiente preto suave */}
          <div 
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(to right, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.35) 50%, rgba(0,0,0,0.5) 80%, rgba(0,0,0,0.7) 95%, rgba(0,0,0,0.85) 100%)',
              backdropFilter: 'blur(1px)',
              WebkitBackdropFilter: 'blur(8px)',
            }}
          />
        </div>
        
        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between p-8 text-white drop-shadow-lg">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <UserCircle className="h-8 w-8" />
            <h1 className="text-2xl font-bold">Cadastro de Usuário</h1>
          </div>

          {/* Promotional Text */}
          <div className="mb-8">
            <h2 className="text-4xl font-bold mb-4">Crie sua conta</h2>
            <p className="text-lg leading-relaxed">
              Cadastre-se para começar a registrar estragos e gerenciar a produção
            </p>
          </div>
        </div>
      </div>

      {/* Right Section - Cadastro Form */}
      <div 
        className="w-full lg:w-[40%] flex items-center justify-center p-8 relative overflow-hidden"
        style={{
          backgroundImage: `url(${lataHibridoImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="w-full max-w-md relative z-10 bg-white/80 backdrop-blur-sm rounded-lg p-4 sm:p-8 shadow-lg max-h-[90vh] overflow-y-auto">
          {/* Back Button */}
          <Link to="/login">
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-2 left-2 sm:top-4 sm:left-4 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>

          {/* Logo Brazilata */}
          <div className="flex justify-center mb-4 sm:mb-6 mt-6 sm:mt-8">
            <img 
              src={brazilataLogo} 
              alt="Brazilata Logo" 
              className="h-24 sm:h-32 md:h-40 object-contain"
            />
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-emerald-900 mb-4 sm:mb-8 text-center">
              Cadastro
            </h2>

            {/* Mensagem de Sucesso */}
            {success && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center space-x-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <p className="text-emerald-800 text-sm">
                  Cadastro realizado com sucesso! Redirecionando para o login...
                </p>
              </div>
            )}

            {/* Mensagem de Erro */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-2">
                <XCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-800 text-sm">{error}</p>
              </div>
            )}

            {/* Nome Completo */}
            <div className="space-y-2">
              <Label htmlFor="nomeCompleto" className="text-emerald-900">
                Nome Completo * <span className="text-xs text-emerald-600">(nome e sobrenome)</span>
              </Label>
              <div className="relative">
                <Input
                  id="nomeCompleto"
                  type="text"
                  value={nomeCompleto}
                  onChange={(e) => setNomeCompleto(e.target.value)}
                  placeholder="Digite seu nome completo (nome e sobrenome)"
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                  disabled={loading || success}
                />
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-400" />
              </div>
              <p className="text-xs text-emerald-600">
                Informe seu nome completo com pelo menos nome e sobrenome
              </p>
            </div>

            {/* Apelido */}
            <div className="space-y-2">
              <Label htmlFor="apelido" className="text-emerald-900">
                Apelido * <span className="text-xs text-emerald-600">(aparecerá no relatório)</span>
              </Label>
              <div className="relative">
                <Input
                  id="apelido"
                  type="text"
                  value={apelido}
                  onChange={(e) => setApelido(e.target.value)}
                  placeholder="Digite seu apelido"
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                  disabled={loading || success}
                />
                <UserCircle className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-400" />
              </div>
            </div>

            {/* PIN */}
            <div className="space-y-2">
              <Label htmlFor="pin" className="text-emerald-900">
                PIN (4 dígitos) *
              </Label>
              <div className="relative">
                <Input
                  id="pin"
                  type="password"
                  value={pin}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, ''); // Apenas números
                    if (value.length <= 4) {
                      setPin(value);
                    }
                  }}
                  placeholder="Digite 4 dígitos"
                  maxLength={4}
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                  disabled={loading || success}
                />
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-400" />
              </div>
              <p className="text-xs text-emerald-600">
                O PIN deve conter exatamente 4 dígitos numéricos
              </p>
            </div>

            {/* Confirmar PIN */}
            <div className="space-y-2">
              <Label htmlFor="confirmarPin" className="text-emerald-900">
                Confirmar PIN *
              </Label>
              <div className="relative">
                <Input
                  id="confirmarPin"
                  type="password"
                  value={confirmarPin}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, ''); // Apenas números
                    if (value.length <= 4) {
                      setConfirmarPin(value);
                    }
                  }}
                  placeholder="Confirme os 4 dígitos"
                  maxLength={4}
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                  disabled={loading || success}
                />
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-400" />
              </div>
            </div>

            {/* Checkbox Termos de Uso */}
            <div className="space-y-2">
              <div className="flex items-start space-x-3">
                <input
                  type="checkbox"
                  id="aceitoTermos"
                  checked={aceitoTermos}
                  onChange={(e) => setAceitoTermos(e.target.checked)}
                  className="mt-1 h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-emerald-300 rounded cursor-pointer"
                  disabled={loading || success}
                />
                <div className="flex-1">
                  <Label htmlFor="aceitoTermos" className="text-sm text-emerald-900 cursor-pointer">
                    Li e concordo com os{" "}
                    <Dialog open={termosDialogOpen} onOpenChange={setTermosDialogOpen}>
                      <DialogTrigger asChild>
                        <button
                          type="button"
                          className="font-semibold text-emerald-700 hover:text-emerald-900 hover:underline inline-flex items-center"
                          onClick={(e) => {
                            e.preventDefault();
                            setTermosDialogOpen(true);
                          }}
                        >
                          Termos de Uso e Política de Privacidade
                          <FileText className="ml-1 h-3 w-3" />
                        </button>
                      </DialogTrigger>
                      <DialogContent className="max-w-3xl max-h-[90vh]">
                        <DialogHeader>
                          <DialogTitle className="text-2xl text-emerald-900">
                            Termos de Uso e Política de Privacidade
                          </DialogTitle>
                          <DialogDescription>
                            Sistema de Controle de Estragos
                          </DialogDescription>
                          <p className="text-xs text-muted-foreground mt-2">
                            Última atualização: 2026
                          </p>
                        </DialogHeader>
                        <ScrollArea className="h-[60vh] pr-4">
                          <div className="space-y-4 text-sm text-gray-700">
                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">1. OBJETIVO DO SISTEMA</h3>
                              <p>
                                Este sistema tem como finalidade registrar, acompanhar e analisar estragos, refugos e divergências ocorridos no processo produtivo, com foco em controle operacional, melhoria contínua, rastreabilidade e qualidade.
                              </p>
                              <p className="mt-2">
                                O uso do sistema é exclusivamente interno, destinado a colaboradores autorizados.
                              </p>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">2. DADOS COLETADOS</h3>
                              <p>No momento do cadastro, são coletados apenas os seguintes dados pessoais:</p>
                              <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
                                <li>Nome completo</li>
                                <li>Apelido (utilizado para identificação interna nos registros)</li>
                                <li>Senha numérica (PIN de 4 dígitos)</li>
                              </ul>
                              <p className="mt-2 font-semibold">
                                ⚠️ Importante:
                              </p>
                              <p className="mt-1">
                                A senha (PIN) não é armazenada em texto puro, sendo protegida por mecanismos de segurança (hash), não podendo ser visualizada ou recuperada por administradores.
                              </p>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">3. FINALIDADE DO USO DOS DADOS</h3>
                              <p>Os dados coletados serão utilizados exclusivamente para:</p>
                              <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
                                <li>Identificação do responsável por registros no sistema</li>
                                <li>Controle de qualidade e produção</li>
                                <li>Auditorias internas</li>
                                <li>Análise de indicadores e relatórios operacionais</li>
                              </ul>
                              <p className="mt-2 font-semibold">
                                ❌ Os dados NÃO serão utilizados para:
                              </p>
                              <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
                                <li>Fins comerciais externos</li>
                                <li>Marketing</li>
                                <li>Compartilhamento com terceiros não autorizados</li>
                              </ul>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">4. VISIBILIDADE DOS DADOS</h3>
                              <ul className="list-disc list-inside ml-2 space-y-1">
                                <li>O apelido será exibido nos registros operacionais</li>
                                <li>O nome completo é de uso administrativo restrito</li>
                                <li>Os dados são acessados apenas por usuários autorizados conforme o nível de permissão</li>
                              </ul>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">5. SEGURANÇA DA INFORMAÇÃO</h3>
                              <p>O sistema adota medidas técnicas e organizacionais para proteger os dados, incluindo:</p>
                              <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
                                <li>Controle de acesso por autenticação</li>
                                <li>Políticas de segurança no banco de dados</li>
                                <li>Restrição de acesso conforme função do usuário</li>
                                <li>Registro de operações para rastreabilidade</li>
                              </ul>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">6. RETENÇÃO E HISTÓRICO</h3>
                              <p>Os registros realizados no sistema fazem parte do histórico operacional da empresa.</p>
                              <p className="mt-2">
                                Em caso de desligamento ou solicitação do titular:
                              </p>
                              <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
                                <li>Os dados pessoais poderão ser anonimizados</li>
                                <li>Os registros históricos serão mantidos sem identificação pessoal, garantindo integridade dos relatórios</li>
                              </ul>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">7. DIREITOS DO USUÁRIO (LGPD)</h3>
                              <p>Nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), o usuário pode solicitar:</p>
                              <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
                                <li>Confirmação da existência de tratamento de dados</li>
                                <li>Correção de dados incompletos ou incorretos</li>
                                <li>Anonimização ou exclusão de dados pessoais, quando aplicável</li>
                              </ul>
                              <p className="mt-2">
                                As solicitações devem ser feitas ao responsável interno designado pela empresa.
                              </p>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">8. RESPONSABILIDADES DO USUÁRIO</h3>
                              <p>Ao utilizar o sistema, o usuário se compromete a:</p>
                              <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
                                <li>Informar dados verdadeiros no cadastro</li>
                                <li>Não compartilhar seu PIN com terceiros</li>
                                <li>Utilizar o sistema exclusivamente para fins profissionais</li>
                                <li>Não realizar registros falsos ou indevidos</li>
                              </ul>
                              <p className="mt-2">
                                O uso inadequado poderá resultar em medidas administrativas internas.
                              </p>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">9. ACEITE DOS TERMOS</h3>
                              <p>Ao marcar a opção "Li e concordo com os Termos de Uso e Política de Privacidade", o usuário declara que:</p>
                              <ul className="list-disc list-inside ml-2 mt-2 space-y-1">
                                <li>Leu e compreendeu este documento</li>
                                <li>Autoriza o uso de seus dados conforme descrito</li>
                                <li>Concorda com as regras de utilização do sistema</li>
                              </ul>
                            </section>

                            <section>
                              <h3 className="font-bold text-base text-emerald-900 mb-2">10. DISPOSIÇÕES FINAIS</h3>
                              <p>
                                Este termo pode ser atualizado a qualquer momento para adequação legal ou operacional.
                                Em caso de alteração relevante, uma nova versão poderá ser apresentada ao usuário.
                              </p>
                            </section>

                            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mt-4">
                              <p className="font-semibold text-emerald-900 mb-2">
                                ✅ Declaração de Consentimento
                              </p>
                              <p className="text-sm">
                                Declaro que li e concordo com os Termos de Uso e Política de Privacidade, autorizando o uso dos meus dados pessoais para fins operacionais internos, conforme descrito acima.
                              </p>
                            </div>
                          </div>
                        </ScrollArea>
                        <div className="flex justify-end mt-4">
                          <Button
                            type="button"
                            onClick={() => setTermosDialogOpen(false)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            Fechar
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </Label>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white font-semibold py-4 sm:py-6 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || success || !aceitoTermos}
            >
              {loading ? "Cadastrando..." : success ? "Cadastrado!" : "Criar Cadastro"}
            </Button>

            {/* Login Link */}
            <p className="text-center text-emerald-700 text-xs sm:text-sm px-2">
              Já tem uma conta?{" "}
              <Link to="/login" className="font-semibold hover:underline">
                Faça login
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
