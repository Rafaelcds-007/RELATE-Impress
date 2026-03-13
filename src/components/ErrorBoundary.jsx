import { Component } from "react";
import { Button } from "@/components/ui/button";

export class ErrorBoundary extends Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
          <div className="max-w-lg w-full bg-white rounded-lg shadow-lg p-6 border border-red-200">
            <h1 className="text-xl font-bold text-red-700 mb-2">Erro ao carregar a página</h1>
            <pre className="text-sm text-red-600 bg-red-50 p-4 rounded overflow-auto max-h-48 mb-4">
              {this.state.error.message}
            </pre>
            <Button
              onClick={() => window.location.href = "/login"}
              className="w-full"
            >
              Voltar ao Login
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
