import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Factory, ArrowRight, Eye, EyeOff, User, Mail } from "lucide-react";
import { useState } from "react";
import brasilataImage from "../imagem/Brasilata.jpeg";

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [operador, setOperador] = useState("");
  const [selectedLinha, setSelectedLinha] = useState(null);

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

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-emerald-50 via-white to-amber-50">
      {/* Left Section - Promotional/Background */}
      <div className="hidden lg:flex lg:w-[60%] relative overflow-hidden">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${brasilataImage})` }}
        >
          {/* Overlay with subtle green to yellow gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-green-700/45 via-green-500/35 to-yellow-500/35" />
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
            <h2 className="text-4xl font-bold mb-4">Não tem uma conta?</h2>
            <p className="text-lg leading-relaxed">
              Registre-se para acessar todos os recursos do nosso serviço. Gerencie seu negócio em um só lugar. É gratuito!
            </p>
          </div>

          {/* Social Media Icons */}
          <div className="flex space-x-4">
            {/* Social icons can be added here if needed */}
          </div>
        </div>
      </div>

      {/* Right Section - Login Form */}
      <div className="w-full lg:w-[40%] flex items-center justify-center p-8 bg-gradient-to-br from-white via-emerald-50 to-amber-50 relative overflow-hidden">
        {/* Subtle background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500 via-emerald-400 to-amber-400" />
        </div>
        
        <div className="w-full max-w-md relative z-10">
          <form onSubmit={handleLogin} className="space-y-6">
            <h2 className="text-4xl font-bold text-emerald-900 mb-8">Login</h2>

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
              <Label className="text-emerald-900">Selecione a Linha de Produção</Label>
              <div className="grid grid-cols-2 gap-2">
                {linhas.map((linha) => (
                  <button
                    key={linha.id}
                    type="button"
                    onClick={() => handleSelectLinha(linha)}
                    className={`p-3 rounded-lg border-2 transition-all text-sm shadow-sm hover:-translate-y-0.5 hover:shadow-md ${
                      selectedLinha?.id === linha.id
                        ? "bg-emerald-100 border-emerald-400 text-emerald-900"
                        : "bg-white border-emerald-100 text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    <div className="text-lg mb-1">{linha.icon}</div>
                    <div className="font-medium">{linha.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Login Button */}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white font-semibold py-6 text-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              Entrar
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>

            {/* Have Account Link */}
            <p className="text-center text-emerald-700 text-sm">
              Pronto para registrar estragos? Escolha a linha e clique em Entrar.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
