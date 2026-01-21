import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import bcrypt from "bcryptjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, CheckCircle2, XCircle, ArrowLeft } from "lucide-react";
import brazilataLogo from "../imagem/brazilata.png.png";

export default function ResetPin() {
  const navigate = useNavigate();
  const [pin, setPin] = useState("");
  const [confirmarPin, setConfirmarPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [userInfo, setUserInfo] = useState(null);

  useEffect(() => {
    // Verificar se o usuário veio do login com PIN temporário
    const userId = localStorage.getItem("userId");
    const userName = localStorage.getItem("userName");
    const tempPin = localStorage.getItem("tempPin");

    if (!userId || !tempPin) {
      // Redirecionar para login se não veio do fluxo correto
      navigate("/login");
      return;
    }

    setUserInfo({ id: userId, apelido: userName });
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    // Validações
    if (!pin) {
      setError("Por favor, informe o novo PIN.");
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      setError("O PIN deve conter exatamente 4 dígitos numéricos.");
      return;
    }

    if (pin !== confirmarPin) {
      setError("Os PINs não coincidem.");
      return;
    }

    if (!supabase || !userInfo) {
      setError("Erro: Dados não encontrados. Tente fazer login novamente.");
      return;
    }

    setLoading(true);

    try {
      // Criar hash do novo PIN
      const pinHash = await bcrypt.hash(pin, 10);

      // Atualizar PIN e remover flag de reset necessário
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          pin_hash: pinHash,
          pin_reset_required: false,
        })
        .eq("id", userInfo.id);

      if (updateError) {
        console.error("Erro ao atualizar PIN:", updateError);
        setError(`Erro ao definir novo PIN: ${updateError.message}`);
        setLoading(false);
        return;
      }

      // Limpar flag temporária
      localStorage.removeItem("tempPin");

      setSuccess(true);
      setPin("");
      setConfirmarPin("");

      // Redirecionar para login após 2 segundos
      setTimeout(() => {
        localStorage.removeItem("userId");
        localStorage.removeItem("userName");
        localStorage.removeItem("userNomeCompleto");
        localStorage.removeItem("userRole");
        navigate("/login");
      }, 2000);
    } catch (err) {
      console.error("Erro inesperado:", err);
      setError(`Erro inesperado: ${err.message}`);
      setLoading(false);
    }
  };

  if (!userInfo) {
    return null; // Aguardando verificação
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <img 
              src={brazilataLogo} 
              alt="Brazilata Logo" 
              className="h-24 object-contain"
            />
          </div>
          <CardTitle className="text-2xl text-emerald-900">Redefinir PIN</CardTitle>
          <p className="text-sm text-gray-600 mt-2">
            Olá, <span className="font-semibold">{userInfo.apelido}</span>! Defina um novo PIN de 4 dígitos.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Mensagem de Sucesso */}
            {success && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center space-x-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <p className="text-emerald-800 text-sm">
                  PIN redefinido com sucesso! Redirecionando para o login...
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

            {/* Novo PIN */}
            <div className="space-y-2">
              <Label htmlFor="pin" className="text-emerald-900">
                Novo PIN (4 dígitos) *
              </Label>
              <div className="relative">
                <Input
                  id="pin"
                  type="password"
                  value={pin}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    if (value.length <= 4) {
                      setPin(value);
                    }
                    setError("");
                  }}
                  placeholder="Digite 4 dígitos"
                  maxLength={4}
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                  disabled={loading || success}
                  autoFocus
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
                Confirmar Novo PIN *
              </Label>
              <div className="relative">
                <Input
                  id="confirmarPin"
                  type="password"
                  value={confirmarPin}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    if (value.length <= 4) {
                      setConfirmarPin(value);
                    }
                    setError("");
                  }}
                  placeholder="Confirme os 4 dígitos"
                  maxLength={4}
                  className="bg-white border-emerald-200 text-emerald-900 placeholder:text-emerald-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-200 pl-10"
                  disabled={loading || success}
                />
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-emerald-400" />
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white font-semibold py-6 text-base shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || success}
            >
              {loading ? "Salvando..." : success ? "PIN Redefinido!" : "Definir Novo PIN"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
