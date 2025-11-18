import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "../src/pages/Home";
import Login from "../src/pages/Login";
import RefugoForm from "../src/pages/RefugoForm";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/refugo" element={<RefugoForm />} />
      </Routes>
    </BrowserRouter>
  );
}
