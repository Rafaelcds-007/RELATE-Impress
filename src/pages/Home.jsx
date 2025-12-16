import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Factory, BarChart3, Shield, Zap, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-emerald-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Factory className="h-8 w-8 text-emerald-600" />
            <h1 className="text-2xl font-bold text-emerald-900">Controle de Estragos</h1>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-5xl font-bold text-emerald-900 mb-6">
            Monitoramento Inteligente de Estragos na Linha de Montagem
          </h2>
          <p className="text-xl text-emerald-700 mb-8 leading-relaxed">
            Sistema completo para monitorar e registrar estragos na linha de montagem, 
            reduzindo desperdício, aumentando eficiência e garantindo a qualidade das latas produzidas.
          </p>
          <Link to="/login">
            <Button size="lg" className="text-lg px-8 py-6 bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5">
              Começar Agora
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <Card className="border-2 border-emerald-200 hover:border-emerald-400 transition-colors bg-white">
            <CardHeader>
              <div className="h-12 w-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-emerald-600" />
              </div>
              <CardTitle className="text-emerald-900">Rastreamento em Tempo Real</CardTitle>
              <CardDescription className="text-emerald-700">
                Identifique rapidamente onde ocorreu o problema na linha de montagem
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-emerald-700">
                Registre estragos instantaneamente com informações detalhadas sobre a etapa, 
                número e observações relevantes.
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 border-emerald-200 hover:border-emerald-400 transition-colors bg-white">
            <CardHeader>
              <div className="h-12 w-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-emerald-600" />
              </div>
              <CardTitle className="text-emerald-900">Relatórios Automáticos</CardTitle>
              <CardDescription className="text-emerald-700">
                Gere relatórios em PDF automaticamente com todos os dados coletados
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-emerald-700">
                Transforme os registros em relatórios profissionais em formato PDF 
                para análise e arquivamento.
              </p>
            </CardContent>
          </Card>

          <Card className="border-2 border-emerald-200 hover:border-emerald-400 transition-colors bg-white">
            <CardHeader>
              <div className="h-12 w-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-4">
                <Zap className="h-6 w-6 text-emerald-600" />
              </div>
              <CardTitle className="text-emerald-900">Comunicação Integrada</CardTitle>
              <CardDescription className="text-emerald-700">
                Chat em linha para comunicação rápida entre equipes
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-emerald-700">
                Comunique-se diretamente através do chat integrado enquanto preenche 
                o relatório, facilitando a colaboração
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Why Section */}
        <div className="mt-20 bg-white rounded-lg border border-emerald-200 p-8 md:p-12">
          <h3 className="text-3xl font-bold text-center mb-8 text-emerald-900">
            Por que este sistema existe?
          </h3>
          <div className="max-w-3xl mx-auto space-y-6 text-emerald-700">
            <p className="text-lg leading-relaxed">
              <strong className="text-emerald-900">Monitorar e registrar estragos na linha de montagem</strong> é essencial 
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
            <Button size="lg" variant="outline" className="text-lg px-8 py-6 border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-400">
              Acessar o Sistema
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t border-emerald-200 mt-16">
        <p className="text-center text-emerald-700">
          © 2024 Controle de Estragos - Sistema de Monitoramento de Linha de Montagem
        </p>
      </footer>
    </div>
  );
}
