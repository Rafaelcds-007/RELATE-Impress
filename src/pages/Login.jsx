import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Factory, ArrowLeft } from "lucide-react";
import { useState } from "react";

export default function Login() {
  const navigate = useNavigate();
  const [selectedLinha, setSelectedLinha] = useState(null);

  const linhas = [
    { id: "16-litros", name: "16 Litros", icon: "📦", description: "Linha de produção de latas de 16 litros" },
    { id: "18-litros", name: "18 Litros", icon: "📦", description: "Linha de produção de latas de 18 litros" },
    { id: "1-4", name: "1/4", icon: "📦", description: "Linha de produção 1/4" },
    { id: "aerossol", name: "Aerossol", icon: "💨", description: "Linha de produção de aerossóis" },
    { id: "hibrido", name: "Híbrido", icon: "⚡", description: "Linha de produção híbrida" },
  ];

  const handleSelectLinha = (linha) => {
    setSelectedLinha(linha);
    navigate(`/refugo?linha=${encodeURIComponent(linha.name)}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-5 w-5" />
            <span>Voltar</span>
          </Link>
          <div className="flex items-center space-x-2">
            <Factory className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Seleção de Linha</h1>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <section className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-foreground mb-4">
            Escolha a Linha de Montagem
          </h2>
          <p className="text-lg text-muted-foreground">
            Selecione a linha de montagem que deseja monitorar
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {linhas.map((linha) => (
            <Card
              key={linha.id}
              className="cursor-pointer transition-all hover:shadow-lg hover:border-primary border-2"
              onClick={() => handleSelectLinha(linha)}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="text-4xl mb-2">{linha.icon}</div>
                  <CardTitle className="text-2xl">{linha.name}</CardTitle>
                </div>
                <CardDescription className="text-base">
                  {linha.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full" 
                  variant={selectedLinha?.id === linha.id ? "default" : "outline"}
                >
                  Acessar {linha.name}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Info Box */}
        <Card className="mt-8 bg-muted/50">
          <CardHeader>
            <CardTitle className="text-lg">💡 Informação</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Cada linha de montagem possui seu próprio ambiente de registro. 
              Selecione a linha correspondente para iniciar o monitoramento de estragos.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

