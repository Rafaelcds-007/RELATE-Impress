import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Factory, ArrowRight, Eye, EyeOff, User, Mail, Shield, Sword, Lock, XCircle, Settings, Search, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import bcrypt from "bcryptjs";
import brasilataImage from "../imagem/Brasilata.png";
import brazilataLogo from "../imagem/brazilata.png.png";
import lataHibridoImage from "../imagem/latahibrido.png";
import img16Litros from "../imagem/16litros.png";
import img18Litros from "../imagem/18litros.png";
import img14 from "../imagem/14.png";
import imgAerossol from "../imagem/aerossol.png";
import imgHibrido from "../imagem/hibrido.png";
import imgGalao from "../imagem/galão.png";

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [apelido, setApelido] = useState("");
  const [pin, setPin] = useState("");
  const [selectedLinha, setSelectedLinha] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [adminDialogOpen, setAdminDialogOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [moderadorDialogOpen, setModeradorDialogOpen] = useState(false);
  const [moderadorPassword, setModeradorPassword] = useState("");
  const [moderadorPasswordError, setModeradorPasswordError] = useState(false);
  const [tiDialogOpen, setTiDialogOpen] = useState(false);
  const [tiPassword, setTiPassword] = useState("");
  const [tiPasswordError, setTiPasswordError] = useState(false);
  const [tiResetDialogOpen, setTiResetDialogOpen] = useState(false);
  const [buscarApelido, setBuscarApelido] = useState("");
  const [usuarioEncontrado, setUsuarioEncontrado] = useState(null);
  const [novoPinTemp, setNovoPinTemp] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetSuccess, setResetSuccess] = useState(false);

  const ADMIN_PASSWORD = "admin123"; // Senha padrão - considere usar variável de ambiente em produção
  const MODERADOR_PASSWORD = "moderador123"; // Senha do moderador
  const TI_PASSWORD = "ti123"; // Senha do TI - considere usar variável de ambiente em produção

  const linhas = [
    { id: "16-litros", name: "16 Litros", image: img16Litros, description: "Linha de produção de latas de 16 litros" },
    { id: "18-litros", name: "18 Litros", image: img18Litros, description: "Linha de produção de latas de 18 litros" },
    { id: "1-4", name: "1/4", image: img14, description: "Linha de produção 1/4" },
    { id: "aerossol", name: "Aerossol", image: imgAerossol, description: "Linha de produção de aerossóis" },
    { id: "hibrido", name: "Híbrido", image: imgHibrido, description: "Linha de produção híbrida" },
    { id: "galao", name: "Galão", image: imgGalao, description: "Linha de produção de galões" },
  ];

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    
    if (!apelido.trim()) {
      setLoginError("Por favor, informe seu apelido.");
      return;
    }
    
    if (!pin) {
      setLoginError("Por favor, informe seu PIN.");
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      setLoginError("O PIN deve conter exatamente 4 dígitos numéricos.");
      return;
    }
    
    if (!selectedLinha) {
      setLoginError("Por favor, selecione uma linha de produção.");
      return;
    }

    if (!supabase) {
      setLoginError("Erro: Supabase não configurado. Verifique as variáveis de ambiente.");
      return;
    }

    setLoading(true);

    try {
      // Buscar perfil pelo apelido
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, apelido, pin_hash, nome_completo, role, ativo, pin_reset_required")
        .eq("apelido", apelido.trim())
        .single();

      if (profileError) {
        if (profileError.code === "PGRST116") {
          setLoginError("Apelido não encontrado. Verifique se você já possui cadastro.");
        } else {
          console.error("Erro ao buscar perfil:", profileError);
          setLoginError("Erro ao verificar credenciais. Tente novamente.");
        }
        setLoading(false);
        return;
      }

      if (!profile) {
        setLoginError("Apelido não encontrado. Verifique se você já possui cadastro.");
        setLoading(false);
        return;
      }

      // Verificar se o usuário está ativo
      if (!profile.ativo) {
        setLoginError("Sua conta está desativada. Entre em contato com o administrador.");
        setLoading(false);
        return;
      }

      // ✅ IMPORTANTE: Sempre verificar o PIN primeiro (mesmo se pin_reset_required = true)
      // O usuário precisa usar o PIN temporário para fazer login
      console.log("🔐 Verificando PIN...");
      console.log("PIN digitado:", pin);
      console.log("Hash no banco:", profile.pin_hash?.substring(0, 20) + "...");
      
      const isValidPin = await bcrypt.compare(pin, profile.pin_hash);
      console.log("✅ Resultado da verificação:", isValidPin);

      if (!isValidPin) {
        setLoginError("PIN incorreto. Verifique e tente novamente.");
        setLoading(false);
        return;
      }

      // Se chegou aqui, o PIN está correto
      // Agora verificar se precisa resetar PIN
      console.log("📋 Informações do perfil:", {
        apelido: profile.apelido,
        pin_reset_required: profile.pin_reset_required,
        role: profile.role
      });

      if (profile.pin_reset_required) {
        console.log("🔄 PIN temporário detectado! Redirecionando para reset...");
        // Login bem-sucedido com PIN temporário - salvar informações no localStorage
        localStorage.setItem("userName", profile.apelido);
        localStorage.setItem("userId", profile.id);
        localStorage.setItem("userNomeCompleto", profile.nome_completo);
        localStorage.setItem("userRole", profile.role);
        localStorage.setItem("tempPin", "true"); // Flag para reset de PIN

        // Fazer login anônimo para autenticação no Supabase (para RLS)
        const { error: authError } = await supabase.auth.signInAnonymously();
        
        if (authError) {
          console.warn("Erro ao criar sessão anônima:", authError);
        }

        // Redirecionar para reset de PIN
        navigate("/reset-pin");
        return;
      }

      console.log("✅ Login normal - PIN reset não necessário");

      // Login bem-sucedido - salvar informações no localStorage
      localStorage.setItem("userName", profile.apelido);
      localStorage.setItem("userId", profile.id);
      localStorage.setItem("userNomeCompleto", profile.nome_completo);
      localStorage.setItem("userRole", profile.role);

      // Fazer login anônimo para autenticação no Supabase (para RLS)
      const { error: authError } = await supabase.auth.signInAnonymously();
      
      if (authError) {
        console.warn("Erro ao criar sessão anônima:", authError);
        // Continua mesmo se houver erro na sessão anônima (pode ser que já tenha uma sessão)
      }

      // Redirecionar para a página de refugos
      navigate(`/refugo?linha=${encodeURIComponent(selectedLinha.name)}`);
    } catch (err) {
      console.error("Erro inesperado no login:", err);
      setLoginError(`Erro inesperado: ${err.message}`);
      setLoading(false);
    }
  };

  const handleSelectLinha = (linha) => {
    setSelectedLinha(linha);
  };

  const handleAdminAccess = () => {
    setAdminDialogOpen(true);
    setAdminPassword("");
    setPasswordError(false);
  };

  const handleAdminPasswordSubmit = (e) => {
    e.preventDefault();
    if (adminPassword === ADMIN_PASSWORD) {
      setAdminDialogOpen(false);
      setAdminPassword("");
      setPasswordError(false);
      navigate("/admin");
    } else {
      setPasswordError(true);
    }
  };

  const handleModeradorAccess = () => {
    setModeradorDialogOpen(true);
    setModeradorPassword("");
    setModeradorPasswordError(false);
  };

  const handleModeradorPasswordSubmit = (e) => {
    e.preventDefault();
    if (moderadorPassword === MODERADOR_PASSWORD) {
      setModeradorDialogOpen(false);
      setModeradorPassword("");
      setModeradorPasswordError(false);
      navigate("/moderador");
    } else {
      setModeradorPasswordError(true);
    }
  };

  const handleTiAccess = () => {
    setTiDialogOpen(true);
    setTiPassword("");
    setTiPasswordError(false);
  };

  const handleTiPasswordSubmit = (e) => {
    e.preventDefault();
    if (tiPassword === TI_PASSWORD) {
      setTiDialogOpen(false);
      setTiPassword("");
      setTiPasswordError(false);
      setTiResetDialogOpen(true);
      setBuscarApelido("");
      setUsuarioEncontrado(null);
      setNovoPinTemp("");
      setResetError("");
      setResetSuccess(false);
    } else {
      setTiPasswordError(true);
    }
  };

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
    // Gera PIN temporário de 4 dígitos (entre 1000 e 9999)
    const pinTemp = String(Math.floor(1000 + Math.random() * 9000));
    console.log("🎲 PIN temporário gerado:", pinTemp);
    setNovoPinTemp(pinTemp);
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
      // Garantir que novoPinTemp é uma string de 4 dígitos
      const pinTemporario = String(novoPinTemp).trim();
      if (!/^\d{4}$/.test(pinTemporario)) {
        setResetError("O PIN temporário deve ser exatamente 4 dígitos numéricos.");
        setResetLoading(false);
        return;
      }

      // ✅ IMPORTANTE: Criar hash do PIN temporário ANTES de salvar (igual ao cadastro)
      console.log("🔐 [RESET PIN] Gerando hash para PIN temporário:", pinTemporario);
      console.log("🔐 [RESET PIN] Tipo do PIN:", typeof pinTemporario);
      
      // Usar exatamente a mesma lógica do cadastro
      const pinHash = await bcrypt.hash(pinTemporario, 10);
      
      if (!pinHash || pinHash.length < 50) {
        console.error("❌ [RESET PIN] Hash inválido gerado:", pinHash);
        setResetError("Erro ao gerar hash do PIN. Tente novamente.");
        setResetLoading(false);
        return;
      }
      
      console.log("✅ [RESET PIN] Hash gerado com sucesso!");
      console.log("✅ [RESET PIN] Hash completo:", pinHash);
      console.log("✅ [RESET PIN] Hash começa com $2b$10$:", pinHash.startsWith("$2b$10$"));

      // Verificar se o hash foi gerado corretamente (teste de validação)
      const testCompare = await bcrypt.compare(pinTemporario, pinHash);
      if (!testCompare) {
        console.error("❌ [RESET PIN] Erro: Hash não corresponde ao PIN original!");
        console.error("❌ [RESET PIN] PIN testado:", pinTemporario);
        console.error("❌ [RESET PIN] Hash usado:", pinHash);
        setResetError("Erro ao gerar hash do PIN. Tente novamente.");
        setResetLoading(false);
        return;
      }
      console.log("✅ [RESET PIN] Hash validado com sucesso!");

      // Atualizar PIN e marcar como reset necessário
      console.log("💾 [RESET PIN] Atualizando perfil no banco...");
      console.log("💾 [RESET PIN] ID do usuário:", usuarioEncontrado.id);
      console.log("💾 [RESET PIN] PIN temporário:", pinTemporario);
      console.log("💾 [RESET PIN] PIN Hash:", pinHash);
      
      const { data: updatedData, error: updateError } = await supabase
        .from("profiles")
        .update({
          pin_hash: pinHash,
          pin_reset_required: true,
        })
        .eq("id", usuarioEncontrado.id)
        .select();

      if (updateError) {
        console.error("❌ [RESET PIN] Erro ao resetar PIN:", updateError);
        console.error("❌ [RESET PIN] Detalhes do erro:", {
          message: updateError.message,
          code: updateError.code,
          details: updateError.details,
          hint: updateError.hint
        });
        setResetError(`Erro ao resetar PIN: ${updateError.message}`);
        setResetLoading(false);
        return;
      }

      if (!updatedData || updatedData.length === 0) {
        console.error("❌ [RESET PIN] Nenhum registro foi atualizado!");
        setResetError("Erro: Nenhum registro foi atualizado. Verifique o ID do usuário.");
        setResetLoading(false);
        return;
      }

      console.log("✅ [RESET PIN] PIN temporário salvo com sucesso!");
      console.log("📊 [RESET PIN] Dados atualizados:", updatedData);
      console.log("🔑 [RESET PIN] PIN temporário para o usuário:", pinTemporario);
      console.log("🔑 [RESET PIN] Novo hash no banco:", updatedData[0].pin_hash);
      setResetSuccess(true);
      setResetLoading(false);

      // Limpar campos após 3 segundos
      setTimeout(() => {
        setBuscarApelido("");
        setUsuarioEncontrado(null);
        setNovoPinTemp("");
        setResetSuccess(false);
      }, 3000);
    } catch (err) {
      console.error("❌ Erro inesperado ao resetar PIN:", err);
      setResetError(`Erro inesperado: ${err.message}`);
      setResetLoading(false);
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
          {/* Overlay com gradiente preto suave - transição gradual */}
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
            <Factory className="h-8 w-8" />
            <h1 className="text-2xl font-bold">Controle de Estragos</h1>
          </div>

          {/* Promotional Text */}
          <div className="mb-8">
            <h2 className="text-4xl font-bold mb-4">Muito além de produção de Embalagens </h2>
            <p className="text-lg leading-relaxed">
            Entregamos experiência e inovação a cada contato com o nosso produto 
            </p>
          </div>

          {/* Social Media Icons */}
          <div className="flex space-x-4">
            {/* Social icons can be added here if needed */}
          </div>
        </div>
      </div>

      {/* Right Section - Login Form */}
      <div 
        className="w-full lg:w-[40%] flex items-center justify-center p-8 relative overflow-hidden"
        style={{
          backgroundImage: `url(${lataHibridoImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="w-full max-w-md relative z-10 bg-white/80 backdrop-blur-sm rounded-lg p-4 sm:p-8 shadow-lg">
          {/* Moderador Button - Top Left */}
          <Button
            onClick={handleModeradorAccess}
            variant="outline"
            size="sm"
            className="absolute top-2 left-2 sm:top-4 sm:left-4 border-amber-400 bg-amber-50/80 backdrop-blur-sm text-amber-800 hover:bg-amber-100 hover:border-amber-500 shadow-lg text-[10px] sm:text-xs h-6 sm:h-7 px-1.5 sm:px-2"
          >
            <Sword className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
            <span className="hidden sm:inline">Moderador</span>
            <span className="sm:hidden">Mod</span>
          </Button>

          {/* Admin Button - Top Right */}
          <Button
            onClick={handleAdminAccess}
            variant="outline"
            size="sm"
            className="absolute top-2 right-2 sm:top-4 sm:right-4 border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-400 text-[10px] sm:text-xs h-6 sm:h-7 px-1.5 sm:px-2"
          >
            <Shield className="h-2.5 w-2.5 sm:h-3 sm:w-3 mr-0.5 sm:mr-1" />
            <span className="hidden sm:inline">Painel ADM</span>
            <span className="sm:hidden">ADM</span>
          </Button>

          {/* Logo Brazilata */}
          <div className="flex justify-center mb-4 sm:mb-6 mt-6 sm:mt-8">
            <img 
              src={brazilataLogo} 
              alt="Brazilata Logo" 
              className="h-24 sm:h-32 md:h-40 object-contain"
            />
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4 sm:space-y-6">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-emerald-900 mb-4 sm:mb-8">Login</h2>

            {/* Mensagem de Erro */}
            {loginError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start space-x-2">
                <XCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-800 text-sm">{loginError}</p>
              </div>
            )}

            {/* Apelido */}
            <div className="space-y-2">
              <Label htmlFor="apelido" className="text-emerald-900">Apelido *</Label>
              <div className="relative">
                <Input
                  id="apelido"
                  type="text"
                  value={apelido}
                  onChange={(e) => {
                    setApelido(e.target.value);
                    setLoginError("");
                  }}
                  placeholder="Digite seu apelido"
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                  disabled={loading}
                />
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-400" />
              </div>
            </div>

            {/* PIN */}
            <div className="space-y-2">
              <Label htmlFor="pin" className="text-emerald-900">PIN (4 dígitos) *</Label>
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
                    setLoginError("");
                  }}
                  placeholder="Digite seu PIN"
                  maxLength={4}
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                  disabled={loading}
                />
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-400" />
              </div>
              <p className="text-xs text-emerald-600">
                Informe o PIN de 4 dígitos cadastrado
              </p>
            </div>

            {/* Linha Selection */}
            <div className="space-y-2">
              <Label className="text-emerald-900 text-sm sm:text-base">Selecione a Linha de Produção</Label>
              <div className="grid grid-cols-2 gap-2">
                {linhas.map((linha) => (
                  <button
                    key={linha.id}
                    type="button"
                    onClick={() => handleSelectLinha(linha)}
                    className={`p-2 sm:p-3 rounded-lg border-2 transition-all text-xs sm:text-sm shadow-sm hover:-translate-y-0.5 hover:shadow-md ${
                      selectedLinha?.id === linha.id
                        ? "bg-emerald-100 border-emerald-400 text-emerald-900"
                        : "bg-white border-emerald-100 text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    <div className="mb-1 flex justify-center">
                      <img src={linha.image} alt={linha.name} className="w-10 h-10 sm:w-12 sm:h-12 object-cover rounded" />
                    </div>
                    <div className="font-medium break-words">{linha.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Login Button */}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white font-semibold py-4 sm:py-6 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? "Entrando..." : "Entrar"}
              {!loading && <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />}
            </Button>

            {/* Have Account Link */}
            <p className="text-center text-emerald-700 text-xs sm:text-sm px-2">
              Pronto para registrar estragos? Escolha a linha e clique em Entrar.
            </p>

            {/* Cadastro Link */}
            <div className="pt-2 border-t border-emerald-200">
              <p className="text-center text-emerald-700 text-xs sm:text-sm">
                Não tem uma conta?{" "}
                <Link to="/cadastro" className="font-semibold hover:underline">
                  Cadastre-se
                </Link>
              </p>
            </div>
          </form>

          {/* Botão TI Escondido - Canto Inferior Direito */}
          <Button
            onClick={handleTiAccess}
            variant="ghost"
            size="sm"
            className="absolute bottom-2 right-2 opacity-20 hover:opacity-100 transition-opacity text-xs p-1 h-6 w-6"
            title="TI - Reset de PIN"
          >
            <Settings className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Admin Password Dialog */}
      <Dialog open={adminDialogOpen} onOpenChange={setAdminDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-emerald-900">Acesso ao Painel Administrativo</DialogTitle>
            <DialogDescription>
              Digite a senha para acessar o painel administrativo
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdminPasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="adminPassword" className="text-emerald-900">Senha</Label>
              <Input
                id="adminPassword"
                type="password"
                value={adminPassword}
                onChange={(e) => {
                  setAdminPassword(e.target.value);
                  setPasswordError(false);
                }}
                placeholder="Digite a senha"
                className={`bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 ${
                  passwordError ? "border-red-400 focus:border-red-400 focus:ring-red-200" : ""
                }`}
                autoFocus
              />
              {passwordError && (
                <p className="text-sm text-red-600">Senha incorreta. Tente novamente.</p>
              )}
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAdminDialogOpen(false);
                  setAdminPassword("");
                  setPasswordError(false);
                }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white"
              >
                Acessar
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Moderador Password Dialog */}
      <Dialog open={moderadorDialogOpen} onOpenChange={setModeradorDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-amber-900 flex items-center space-x-2">
              <Sword className="h-5 w-5" />
              <span>Acesso ao Painel do Moderador</span>
            </DialogTitle>
            <DialogDescription>
              Digite a senha do moderador para acessar todas as divergências
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleModeradorPasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="moderadorPassword" className="text-amber-900">Senha do Moderador</Label>
              <Input
                id="moderadorPassword"
                type="password"
                value={moderadorPassword}
                onChange={(e) => {
                  setModeradorPassword(e.target.value);
                  setModeradorPasswordError(false);
                }}
                placeholder="Digite a senha"
                className={`bg-white border-amber-200 text-amber-900 placeholder:text-amber-400 focus:border-amber-400 focus:ring-2 focus:ring-amber-200 ${
                  moderadorPasswordError ? "border-red-400 focus:border-red-400 focus:ring-red-200" : ""
                }`}
                autoFocus
              />
              {moderadorPasswordError && (
                <p className="text-sm text-red-600">Senha incorreta. Tente novamente.</p>
              )}
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setModeradorDialogOpen(false);
                  setModeradorPassword("");
                  setModeradorPasswordError(false);
                }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white"
              >
                Acessar
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* TI Password Dialog */}
      <Dialog open={tiDialogOpen} onOpenChange={setTiDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-emerald-900 flex items-center space-x-2">
              <Settings className="h-5 w-5" />
              <span>Acesso TI - Reset de PIN</span>
            </DialogTitle>
            <DialogDescription>
              Digite a senha do TI para acessar a ferramenta de reset de PIN
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleTiPasswordSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tiPassword" className="text-emerald-900">Senha do TI</Label>
              <Input
                id="tiPassword"
                type="password"
                value={tiPassword}
                onChange={(e) => {
                  setTiPassword(e.target.value);
                  setTiPasswordError(false);
                }}
                placeholder="Digite a senha"
                className={`bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 ${
                  tiPasswordError ? "border-red-400 focus:border-red-400 focus:ring-red-200" : ""
                }`}
                autoFocus
              />
              {tiPasswordError && (
                <p className="text-sm text-red-600">Senha incorreta. Tente novamente.</p>
              )}
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setTiDialogOpen(false);
                  setTiPassword("");
                  setTiPasswordError(false);
                }}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white"
              >
                Acessar
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* TI Reset PIN Dialog */}
      <Dialog open={tiResetDialogOpen} onOpenChange={setTiResetDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-emerald-900 flex items-center space-x-2">
              <Settings className="h-5 w-5" />
              <span>Reset de PIN - Ferramenta TI</span>
            </DialogTitle>
            <DialogDescription>
              Busque o usuário pelo apelido e gere um PIN temporário
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Buscar Usuário */}
            <div className="space-y-2">
              <Label htmlFor="buscarApelido" className="text-emerald-900">Apelido do Usuário</Label>
              <div className="flex space-x-2">
                <Input
                  id="buscarApelido"
                  type="text"
                  value={buscarApelido}
                  onChange={(e) => {
                    setBuscarApelido(e.target.value);
                    setUsuarioEncontrado(null);
                    setResetError("");
                  }}
                  placeholder="Digite o apelido"
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200"
                  disabled={resetLoading}
                />
                <Button
                  type="button"
                  onClick={handleBuscarUsuario}
                  disabled={resetLoading || !buscarApelido.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Search className="h-4 w-4 mr-2" />
                  Buscar
                </Button>
              </div>
            </div>

            {/* Usuário Encontrado */}
            {usuarioEncontrado && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-4">
                <div>
                  <p className="text-sm font-semibold text-emerald-900">Usuário Encontrado:</p>
                  <p className="text-sm text-emerald-800">Apelido: {usuarioEncontrado.apelido}</p>
                  <p className="text-sm text-emerald-800">Nome: {usuarioEncontrado.nome_completo}</p>
                  <p className={`text-xs mt-1 ${usuarioEncontrado.ativo ? 'text-green-600' : 'text-red-600'}`}>
                    Status: {usuarioEncontrado.ativo ? 'Ativo' : 'Inativo'}
                  </p>
                </div>

                {/* PIN Temporário */}
                <div className="space-y-2">
                  <div className="flex space-x-2">
                    <Input
                      type="text"
                      value={novoPinTemp}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '');
                        if (value.length <= 4) {
                          setNovoPinTemp(value);
                        }
                      }}
                      placeholder="PIN temporário (4 dígitos)"
                      maxLength={4}
                      className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200"
                      disabled={resetLoading}
                    />
                    <Button
                      type="button"
                      onClick={handleGerarPinTemp}
                      disabled={resetLoading}
                      variant="outline"
                      className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                    >
                      Gerar
                    </Button>
                  </div>
                  {novoPinTemp && (
                    <p className="text-xs text-emerald-600">
                      PIN temporário gerado: <span className="font-mono font-bold">{novoPinTemp}</span>
                    </p>
                  )}
                </div>

                {/* Mensagens */}
                {resetError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start space-x-2">
                    <XCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-red-800 text-sm">{resetError}</p>
                  </div>
                )}

                {resetSuccess && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-start space-x-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                    <p className="text-green-800 text-sm">
                      PIN temporário definido com sucesso! O usuário precisará definir um novo PIN ao fazer login.
                    </p>
                  </div>
                )}

                {/* Botão Resetar */}
                <Button
                  type="button"
                  onClick={handleResetarPin}
                  disabled={resetLoading || !novoPinTemp || resetSuccess}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {resetLoading ? "Resetando..." : "Resetar PIN"}
                </Button>
              </div>
            )}

            {/* Erro ao buscar */}
            {resetError && !usuarioEncontrado && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start space-x-2">
                <XCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-red-800 text-sm">{resetError}</p>
              </div>
            )}

            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setTiResetDialogOpen(false);
                  setBuscarApelido("");
                  setUsuarioEncontrado(null);
                  setNovoPinTemp("");
                  setResetError("");
                  setResetSuccess(false);
                }}
              >
                Fechar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
