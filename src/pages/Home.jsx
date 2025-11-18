import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Factory, BarChart3, Shield, Zap, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Factory className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">Controle de Estragos</h1>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-5xl font-bold text-foreground mb-6">
            Monitoramento Inteligente de Estragos na Linha de Montagem
          </h2>
          <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
            Sistema completo para monitorar e registrar estragos na linha de montagem, 
            reduzindo desperdício, aumentando eficiência e garantindo a qualidade das latas produzidas.
          </p>
          <Link to="/login">
            <Button size="lg" className="text-lg px-8 py-6">
              Começar Agora
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <Card className="border-2 hover:border-primary transition-colors">
            <CardHeader>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Rastreamento em Tempo Real</CardTitle>
              <CardDescription>
                Identifique rapidamente onde ocorreu o problema na linha de montagem
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Registre estragos instantaneamente com informações detalhadas sobre a etapa, 
                número e observações relevantes.
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary transition-colors">
            <CardHeader>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Relatórios Automáticos</CardTitle>
              <CardDescription>
                Gere relatórios em PDF automaticamente com todos os dados coletados
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Transforme os registros em relatórios profissionais em formato PDF 
                para análise e arquivamento.
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary transition-colors">
            <CardHeader>
              <div className="h-12 w-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <CardTitle>Comunicação Integrada</CardTitle>
              <CardDescription>
                Chat em linha para comunicação rápida entre equipes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Comunique-se diretamente através do chat integrado enquanto preenche 
                o relatório, facilitando a colaboração.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Why Section */}
        <div className="mt-20 bg-card rounded-lg border p-8 md:p-12">
          <h3 className="text-3xl font-bold text-center mb-8">
            Por que este sistema existe?
          </h3>
          <div className="max-w-3xl mx-auto space-y-6 text-muted-foreground">
            <p className="text-lg leading-relaxed">
              <strong className="text-foreground">Monitorar e registrar estragos na linha de montagem</strong> é essencial 
              para reduzir desperdício, aumentar eficiência e garantir a qualidade das latas produzidas.
            </p>
            <p className="text-lg leading-relaxed">
              Este sistema ajuda a identificar rapidamente onde ocorreu o problema e agir de forma eficiente, 
              permitindo que as equipes trabalhem de forma mais coordenada e produtiva.
            </p>
            <p className="text-lg leading-relaxed">
              Com relatórios automáticos e comunicação integrada, você tem todas as ferramentas necessárias 
              para manter a qualidade e otimizar a produção.
            </p>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-16 text-center">
          <Link to="/login">
            <Button size="lg" variant="outline" className="text-lg px-8 py-6">
              Acessar o Sistema
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t mt-16">
        <p className="text-center text-muted-foreground">
          © 2024 Controle de Estragos - Sistema de Monitoramento de Linha de Montagem
        </p>
      </footer>
    </div>
  );
}
