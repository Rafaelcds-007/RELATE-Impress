import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "../src/pages/Login";
import RefugoForm from "../src/pages/RefugoForm";
import AdminPanel from "../src/pages/AdminPanel";
import AdminBackups from "../src/pages/AdminBackups";
import AdminGraphs from "../src/pages/AdminGraphs";
import ModeradorPanel from "../src/pages/ModeradorPanel";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/refugo" element={<RefugoForm />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="/admin/backups" element={<AdminBackups />} />
        <Route path="/admin/graphs" element={<AdminGraphs />} />
        <Route path="/moderador" element={<ModeradorPanel />} />
      </Routes>
    </BrowserRouter>
  );
}
