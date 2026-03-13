import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AlertProvider } from "../src/contexts/AlertContext";
import { ErrorBoundary } from "../src/components/ErrorBoundary";
import Login from "../src/pages/Login";
import Cadastro from "../src/pages/Cadastro";
import ResetPin from "../src/pages/ResetPin";
import RefugoForm from "../src/pages/RefugoForm";
import AlmoxarifadoPage from "../src/pages/AlmoxarifadoPage";
import AdminPanel from "../src/pages/AdminPanel";
import AdminBackups from "../src/pages/AdminBackups";
import AdminGraphs from "../src/pages/AdminGraphs";
import ModeradorPanel from "../src/pages/ModeradorPanel";
import TiPanel from "../src/pages/TiPanel";

export default function App() {
  return (
    <AlertProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/reset-pin" element={<ResetPin />} />
        <Route path="/refugo" element={<RefugoForm />} />
        <Route path="/almoxarifado" element={<AlmoxarifadoPage />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/admin/backups" element={<AdminBackups />} />
        <Route path="/admin/graphs" element={<AdminGraphs />} />
        <Route path="/moderador" element={<ErrorBoundary><ModeradorPanel /></ErrorBoundary>} />
        <Route path="/ti" element={<TiPanel />} />
      </Routes>
    </BrowserRouter>
    </AlertProvider>
  );
}
