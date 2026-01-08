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
import { Factory, ArrowRight, Eye, EyeOff, User, Mail, Shield, Sword } from "lucide-react";
import { useState } from "react";
import brasilataImage from "../imagem/Brasilata.png";
import brazilataLogo from "../imagem/brazilata.png.png";
import lataHibridoImage from "../imagem/latahibrido.png";

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [operador, setOperador] = useState("");
  const [selectedLinha, setSelectedLinha] = useState(null);
  const [adminDialogOpen, setAdminDialogOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [moderadorDialogOpen, setModeradorDialogOpen] = useState(false);
  const [moderadorPassword, setModeradorPassword] = useState("");
  const [moderadorPasswordError, setModeradorPasswordError] = useState(false);

  const ADMIN_PASSWORD = "admin123"; // Senha padrão - considere usar variável de ambiente em produção
  const MODERADOR_PASSWORD = "moderador123"; // Senha do moderador

  const linhas = [
    { id: "16-litros", name: "16 Litros", icon: "📦", description: "Linha de produção de latas de 16 litros" },
    { id: "18-litros", name: "18 Litros", icon: "📦", description: "Linha de produção de latas de 18 litros" },
    { id: "1-4", name: "1/4", icon: "📦", description: "Linha de produção 1/4" },
    { id: "aerossol", name: "Aerossol", icon: "💨", description: "Linha de produção de aerossóis" },
    { id: "hibrido", name: "Híbrido", icon: "⚡", description: "Linha de produção híbrida" },
    { id: "galao", name: "Galão", icon: "🛢", description: "Linha de produção de galões" },
  ];

  const handleLogin = (e) => {
    e.preventDefault();
    
    if (!operador.trim()) {
      alert("Por favor, informe o nome do operador.");
      return;
    }
    if (!selectedLinha) {
      alert("Por favor, selecione uma linha de produção.");
      return;
    }

    const nome = operador.trim() || "Operador";
    localStorage.setItem("userName", nome);
    navigate(`/refugo?linha=${encodeURIComponent(selectedLinha.name)}`);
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
            <h2 className="text-4xl font-bold mb-4">Muito alem de produção de Embalagens </h2>
            <p className="text-lg leading-relaxed">
            entregamos experiencia e inovação a cadad contato com o nosso produto  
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

            {/* Nome do Operador */}
            <div className="space-y-2">
              <Label htmlFor="operador" className="text-emerald-900">Nome do Operador</Label>
              <div className="relative">
                <Input
                  id="operador"
                  type="text"
                  value={operador}
                  onChange={(e) => setOperador(e.target.value)}
                  placeholder="Digite seu nome"
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                />
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-400" />
              </div>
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
                    <div className="text-base sm:text-lg mb-1">{linha.icon}</div>
                    <div className="font-medium break-words">{linha.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Login Button */}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white font-semibold py-4 sm:py-6 text-base sm:text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              Entrar
              <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
            </Button>

            {/* Have Account Link */}
            <p className="text-center text-emerald-700 text-xs sm:text-sm px-2">
              Pronto para registrar estragos? Escolha a linha e clique em Entrar.
            </p>
          </form>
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
    </div>
  );
}
