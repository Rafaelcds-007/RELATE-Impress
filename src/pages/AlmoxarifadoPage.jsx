import { useSearchParams, Link } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Warehouse, Printer, Loader2, ScanLine, MapPin, ArrowLeft, Trash2, Copy, Package, Box, Search, BarChart3, Clock, Plus, Pencil, Filter, Camera, Tag } from "lucide-react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import imgHibrido from "@/imagem/hibrido.png";
import { useAlert } from "@/contexts/AlertContext";

function isMobileDevice() {
  if (typeof window === "undefined") return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    || window.innerWidth < 768
    || ("ontouchstart" in window);
}

export default function AlmoxarifadoPage() {
  const [params] = useSearchParams();
  const linha = decodeURIComponent(params.get("linha") || "Híbrido");
  const { showAlert } = useAlert();

  const [almoxarifadoLabels, setAlmoxarifadoLabels] = useState([]);
  const [almoxarifadoLabelsLoading, setAlmoxarifadoLabelsLoading] = useState(false);
  const [almoxarifadoForm, setAlmoxarifadoForm] = useState({ codigo_barras: "", codigo_item: "", descricao: "", saldo_caixa: "", localizacao_rua: "" });
  const [almoxarifadoSaving, setAlmoxarifadoSaving] = useState(false);
  const [almoxarifadoPrinting, setAlmoxarifadoPrinting] = useState(null);
  const [bipagemInput, setBipagemInput] = useState("");
  const [bipagemResult, setBipagemResult] = useState(undefined);
  const [bipagemLoading, setBipagemLoading] = useState(false);
  const [bipagemUpdating, setBipagemUpdating] = useState(false);
  const [ordemAlfabeticaLabels, setOrdemAlfabeticaLabels] = useState(true);
  const [almoxarifadoDeletando, setAlmoxarifadoDeletando] = useState(null);
  const [ramificarLote, setRamificarLote] = useState(null);
  const [ramificarQtd, setRamificarQtd] = useState("");
  const [ramificarSaving, setRamificarSaving] = useState(false);
  const [estornoQtd, setEstornoQtd] = useState("");
  const [estornando, setEstornando] = useState(false);
  const [abaAtiva, setAbaAtiva] = useState("lotes");
  const [buscaLista, setBuscaLista] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState("buscar");
  const [scannerError, setScannerError] = useState(null);
  const [scannerLoading, setScannerLoading] = useState(false);
  const [scannerRetry, setScannerRetry] = useState(0);
  const cadastrarCardRef = useRef(null);
  const labelCodigoRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
  const [bipagemChoiceOpen, setBipagemChoiceOpen] = useState(false);
  const scannerRef = useRef(null);
  const bipagemInputRef = useRef(null);
  const [rotulos, setRotulos] = useState([]);
  const [rotulosLoading, setRotulosLoading] = useState(false);
  const [rotulosDialogOpen, setRotulosDialogOpen] = useState(false);
  const [novoRotuloCodigo, setNovoRotuloCodigo] = useState("");
  const [novoRotuloDescricao, setNovoRotuloDescricao] = useState("");
  const [rotuloSaving, setRotuloSaving] = useState(false);
  const [rotuloDeletando, setRotuloDeletando] = useState(null);

  useEffect(() => {
    setIsMobile(isMobileDevice());
  }, []);

  useEffect(() => {
    if (!scannerOpen) return;
    setScannerError(null);
    setScannerLoading(true);
    const elementId = "bipagem-scanner";
    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      const el = document.getElementById(elementId);
      if (!el) {
        setScannerError("Elemento do scanner não encontrado. Tente novamente.");
        setScannerLoading(false);
        return;
      }
      const html5QrCode = new Html5Qrcode(elementId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.DATA_MATRIX],
        verbose: false,
      });
      scannerRef.current = html5QrCode;
      const config = {
        fps: 10,
        qrbox: { width: 220, height: 220 },
        aspectRatio: 1.0,
        disableFlip: false,
      };
      html5QrCode
        .start(
          { facingMode: "environment" },
          config,
          (decodedText) => {
            html5QrCode.stop().catch(() => {});
            scannerRef.current = null;
            setScannerOpen(false);
            if (scannerMode === "cadastrar") {
              preencherFormularioDoDataMatrix(decodedText);
            } else {
              const codigoBusca = parseDataMatrixParaBusca(decodedText);
              buscarPorBipagem(codigoBusca || decodedText);
            }
          },
          () => {}
        )
        .then(() => {
          if (!cancelled) setScannerLoading(false);
        })
        .catch((err) => {
          if (cancelled) return;
          console.error("Erro ao iniciar câmera:", err);
          const msg = err?.message || "";
          let userMsg = "Não foi possível acessar a câmera.";
          if (/permission|denied|not allowed|NotAllowedError/i.test(msg)) {
            userMsg = "Permissão da câmera negada. Toque em \"Tentar novamente\" e permita o acesso quando o navegador solicitar.";
          } else if (/not found|NotFoundError/i.test(msg)) {
            userMsg = "Câmera não encontrada.";
          } else if (msg) {
            userMsg = msg;
          }
          setScannerError(userMsg);
          setScannerLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current.clear().catch(() => {});
      }
      setScannerLoading(false);
    };
  }, [scannerOpen, scannerRetry, scannerMode]);

  function handleBipagemInputClick() {
    if (isMobile) {
      setBipagemChoiceOpen(true);
    }
  }

  function openScanner() {
    setBipagemChoiceOpen(false);
    if (isMobile) {
      setScannerMode("buscar");
      setScannerOpen(true);
    } else {
      bipagemInputRef.current?.focus();
    }
  }

  function openScannerForCadastrar() {
    if (isMobile) {
      setScannerMode("cadastrar");
      setScannerOpen(true);
    } else {
      cadastrarCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => labelCodigoRef.current?.focus(), 300);
    }
  }

  function parseDataMatrixParaBusca(decodedText) {
    const raw = (decodedText || "").trim();
    if (raw.includes("|")) {
      const parts = raw.split("|").map((p) => p.trim()).filter(Boolean);
      return parts[0] || null;
    }
    const { lote, item } = parseDataMatrixCampos(decodedText);
    return lote || item || null;
  }

  function parseDataMatrixCampos(decodedText) {
    const raw = (decodedText || "").trim();
    if (raw.includes("|")) {
      const parts = raw.split("|").map((p) => p.trim()).filter(Boolean);
      return {
        lote: parts[1] || "",
        item: parts[0] || "",
        saldo: parts[3] || "",
      };
    }
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const linha1 = (lines[0] || "").split(/\s+/).filter(Boolean);
    const lote = linha1[0] || "";
    const item = linha1[1] || linha1[0] || "";
    let saldoStr = (lines[1] || "").replace(/\s/g, "");
    if (!saldoStr && linha1[2]) saldoStr = String(linha1[2]).replace(/\s/g, "");
    if (!saldoStr && linha1.length >= 3) saldoStr = linha1.slice(2).join("").replace(/\D/g, "");
    if (!saldoStr) {
      const soDigitos = raw.replace(/\D/g, "");
      if (soDigitos.length >= 10) saldoStr = soDigitos.slice(-10);
    }
    const saldoNum = parseInt(saldoStr, 10);
    const saldo = isNaN(saldoNum) ? "" : String(Math.round(saldoNum / 10000));
    return { lote, item, saldo };
  }

  async function cadastrarRotulo() {
    const cod = novoRotuloCodigo?.trim().toUpperCase();
    const desc = novoRotuloDescricao?.trim();
    if (!cod || !desc || !supabase) return;
    setRotuloSaving(true);
    try {
      const { error } = await supabase.from("almoxarifado_rotulos").upsert(
        { codigo: cod, descricao: desc },
        { onConflict: "codigo" }
      );
      if (error) throw error;
      setNovoRotuloCodigo("");
      setNovoRotuloDescricao("");
      const { data } = await supabase.from("almoxarifado_rotulos").select("id, codigo, descricao").order("codigo");
      setRotulos(data || []);
    } catch (err) {
      console.error("Erro ao cadastrar rótulo:", err);
      showAlert("Erro ao cadastrar. Verifique se o código já existe.");
    } finally {
      setRotuloSaving(false);
    }
  }

  async function deletarRotulo(id) {
    if (!supabase || !window.confirm("Excluir este rótulo?")) return;
    setRotuloDeletando(id);
    try {
      const { error } = await supabase.from("almoxarifado_rotulos").delete().eq("id", id);
      if (error) throw error;
      setRotulos((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error("Erro ao deletar rótulo:", err);
    } finally {
      setRotuloDeletando(null);
    }
  }

  function preencherFormularioDoDataMatrix(decodedText) {
    const { lote, item, saldo } = parseDataMatrixCampos(decodedText);
    if (lote || item || saldo) {
      const descricao = item ? getDescricaoByItem(item) : "";
      setAlmoxarifadoForm((f) => ({
        ...f,
        codigo_barras: lote || f.codigo_barras,
        codigo_item: item || f.codigo_item,
        descricao: descricao || item || f.descricao,
        saldo_caixa: saldo || f.saldo_caixa,
      }));
    }
    cadastrarCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    function handlePrintZpl(e) {
      if (e.data?.type === "PRINT_ZPL" && e.data?.zpl) {
        const zpl = e.data.zpl;
        if (typeof window.ZebraBrowserPrint !== "undefined") {
          window.ZebraBrowserPrint.getDefaultDevice("printer", (device) => {
            if (device) {
              device.send(zpl, () => {
                if (e.source) e.source.postMessage({ type: "PRINT_OK" }, "*");
              }, (err) => {
                console.error("Erro Zebra:", err);
                if (e.source) e.source.postMessage({ type: "PRINT_FAIL" }, "*");
              });
            } else {
              if (e.source) e.source.postMessage({ type: "PRINT_FAIL" }, "*");
            }
          });
        } else {
          if (e.source) e.source.postMessage({ type: "PRINT_FAIL" }, "*");
        }
      }
    }
    window.addEventListener("message", handlePrintZpl);
    return () => window.removeEventListener("message", handlePrintZpl);
  }, []);

  useEffect(() => {
    if (!supabase || linha !== "Híbrido") return;
    async function loadRotulos() {
      setRotulosLoading(true);
      try {
        const { data, error } = await supabase
          .from("almoxarifado_rotulos")
          .select("id, codigo, descricao")
          .order("codigo");
        if (error) throw error;
        setRotulos(data || []);
      } catch (err) {
        console.error("Erro ao carregar rótulos:", err);
        setRotulos([]);
      } finally {
        setRotulosLoading(false);
      }
    }
    loadRotulos();
  }, [supabase, linha]);

  function extrairCodigoRotulo(item) {
    if (!item || item.length < 7) return item;
    return item.substring(3, 7);
  }

  function getDescricaoByItem(item) {
    const codigo = extrairCodigoRotulo(item);
    const r = rotulos.find((x) => x.codigo?.toUpperCase() === codigo?.toUpperCase());
    return r?.descricao || "";
  }

  useEffect(() => {
    const item = almoxarifadoForm.codigo_item?.trim();
    if (!item) return;
    const desc = getDescricaoByItem(item);
    if (desc) {
      setAlmoxarifadoForm((f) => ({ ...f, descricao: desc }));
    }
  }, [almoxarifadoForm.codigo_item, rotulos]);

  useEffect(() => {
    if (!supabase || linha !== "Híbrido") return;
    async function loadLabels() {
      setAlmoxarifadoLabelsLoading(true);
      try {
        const { data, error } = await supabase
          .from("almoxarifado_labels")
          .select("id, tipo, lote_id, codigo_barras, codigo_item, descricao, saldo_caixa, local_atual, localizacao_rua, created_at")
          .eq("linha", linha)
          .order("created_at", { ascending: false });
        if (error) throw error;
        setAlmoxarifadoLabels(data || []);
      } catch (err) {
        console.error("Erro ao carregar labels:", err);
        setAlmoxarifadoLabels([]);
      } finally {
        setAlmoxarifadoLabelsLoading(false);
      }
    }
    loadLabels();
  }, [supabase, linha]);

  function gerarCodigoBarras() {
    const t = Date.now().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const r = Math.random().toString(36).substring(2, 6).toUpperCase();
    return "HB" + `${t}${r}`.substring(0, 7) + "A";
  }

  async function cadastrarLabelAlmoxarifado() {
    const desc = almoxarifadoForm.descricao?.trim();
    const saldo = parseInt(almoxarifadoForm.saldo_caixa, 10);
    const codBarras = almoxarifadoForm.codigo_barras?.trim() || gerarCodigoBarras();
    const codItem = almoxarifadoForm.codigo_item?.trim() || codBarras;
    const localizacaoRua = almoxarifadoForm.localizacao_rua?.trim() || "";
    if (!desc || isNaN(saldo) || saldo < 0) return;
    if (!supabase) return;
    setAlmoxarifadoSaving(true);
    try {
      const { error } = await supabase.from("almoxarifado_labels").insert({
        linha: "Híbrido",
        tipo: "lote",
        codigo_barras: codBarras,
        codigo_item: codItem,
        descricao: desc,
        saldo_caixa: saldo,
        local_atual: "almoxarifado",
        localizacao_rua: localizacaoRua,
      });
      if (error) throw error;
      setAlmoxarifadoForm({ codigo_barras: "", codigo_item: "", descricao: "", saldo_caixa: "", localizacao_rua: "" });
      const { data } = await supabase
        .from("almoxarifado_labels")
        .select("id, tipo, lote_id, codigo_barras, codigo_item, descricao, saldo_caixa, local_atual, localizacao_rua, created_at")
        .eq("linha", "Híbrido")
        .order("created_at", { ascending: false });
      setAlmoxarifadoLabels(data || []);
    } catch (err) {
      console.error("Erro ao cadastrar label:", err);
      showAlert("Erro ao cadastrar. Código de barras pode estar duplicado ou a tabela não existe.");
    } finally {
      setAlmoxarifadoSaving(false);
    }
  }

  async function buscarPorBipagem(codigo) {
    if (!codigo?.trim() || !supabase) return;
    setBipagemLoading(true);
    setBipagemResult(undefined);
    const cod = codigo.trim();
    try {
      let { data, error } = await supabase
        .from("almoxarifado_labels")
        .select("id, tipo, lote_id, codigo_barras, codigo_item, descricao, saldo_caixa, local_atual, localizacao_rua")
        .eq("codigo_barras", cod)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        const res = await supabase
          .from("almoxarifado_labels")
          .select("id, tipo, lote_id, codigo_barras, codigo_item, descricao, saldo_caixa, local_atual, localizacao_rua")
          .eq("codigo_item", cod)
          .limit(1);
        if (!res.error && res.data?.length) data = res.data[0];
      }
      setBipagemResult(data ?? null);
      setBipagemInput("");
      setEstornoQtd("");
    } catch (err) {
      console.error("Erro ao buscar bipagem:", err);
      setBipagemResult(null);
    } finally {
      setBipagemLoading(false);
    }
  }

  async function atualizarLocalLabel(labelId, novoLocal) {
    if (!supabase) return;
    setBipagemUpdating(true);
    try {
      const { error } = await supabase
        .from("almoxarifado_labels")
        .update({ local_atual: novoLocal })
        .eq("id", labelId);
      if (error) throw error;
      setBipagemResult((r) => (r && r.id === labelId ? { ...r, local_atual: novoLocal } : r));
      const { data } = await supabase
        .from("almoxarifado_labels")
        .select("id, tipo, lote_id, codigo_barras, codigo_item, descricao, saldo_caixa, local_atual, localizacao_rua, created_at")
        .eq("linha", "Híbrido")
        .order("created_at", { ascending: false });
      setAlmoxarifadoLabels(data || []);
    } catch (err) {
      console.error("Erro ao atualizar local:", err);
    } finally {
      setBipagemUpdating(false);
    }
  }

  async function criarCaixaFromLote(loteId, quantidade) {
    const qtd = parseInt(quantidade, 10);
    if (!loteId || isNaN(qtd) || qtd <= 0 || !supabase) return;
    const lote = almoxarifadoLabels.find((l) => l.id === loteId && (l.tipo === "lote" || !l.tipo));
    if (!lote || lote.saldo_caixa < qtd) {
      showAlert("Quantidade maior que o saldo do lote ou lote não encontrado.");
      return;
    }
    setRamificarSaving(true);
    try {
      const codBarras = gerarCodigoBarras();
      const novaCaixa = {
        linha: "Híbrido",
        tipo: "caixa",
        lote_id: loteId,
        codigo_barras: codBarras,
        codigo_item: lote.codigo_item || lote.codigo_barras || codBarras,
        descricao: lote.descricao,
        saldo_caixa: qtd,
        local_atual: "almoxarifado",
        localizacao_rua: lote.localizacao_rua || "",
      };
      const { data: inserted, error: errInsert } = await supabase.from("almoxarifado_labels").insert(novaCaixa).select("id").single();
      if (errInsert) throw errInsert;
      const { error: errUpdate } = await supabase
        .from("almoxarifado_labels")
        .update({ saldo_caixa: lote.saldo_caixa - qtd })
        .eq("id", loteId);
      if (errUpdate) throw errUpdate;
      setRamificarLote(null);
      setRamificarQtd("");
      const { data } = await supabase
        .from("almoxarifado_labels")
        .select("id, tipo, lote_id, codigo_barras, codigo_item, descricao, saldo_caixa, local_atual, localizacao_rua, created_at")
        .eq("linha", "Híbrido")
        .order("created_at", { ascending: false });
      setAlmoxarifadoLabels(data || []);
      const caixaCriada = data?.find((d) => d.id === inserted?.id) || { ...novaCaixa, id: inserted?.id };
      if (caixaCriada) imprimirEtiqueta(caixaCriada);
    } catch (err) {
      console.error("Erro ao ramificar:", err);
      showAlert("Erro ao criar etiqueta de caixa.");
    } finally {
      setRamificarSaving(false);
    }
  }

  async function estornarCaixa(caixaId, quantidadeDevolver) {
    const qtd = parseInt(quantidadeDevolver, 10);
    if (!caixaId || isNaN(qtd) || qtd < 0 || !supabase) return;
    const caixa = bipagemResult;
    if (!caixa || caixa.id !== caixaId || caixa.tipo !== "caixa") return;
    const loteId = caixa.lote_id;
    if (!loteId) {
      showAlert("Caixa sem lote vinculado.");
      return;
    }
    setEstornando(true);
    try {
      const lote = almoxarifadoLabels.find((l) => l.id === loteId);
      const { error: errUpdate } = await supabase
        .from("almoxarifado_labels")
        .update({ saldo_caixa: (lote?.saldo_caixa || 0) + qtd })
        .eq("id", loteId);
      if (errUpdate) throw errUpdate;
      const { error: errDel } = await supabase.from("almoxarifado_labels").delete().eq("id", caixaId);
      if (errDel) throw errDel;
      setBipagemResult(undefined);
      setEstornoQtd("");
      const { data } = await supabase
        .from("almoxarifado_labels")
        .select("id, tipo, lote_id, codigo_barras, codigo_item, descricao, saldo_caixa, local_atual, localizacao_rua, created_at")
        .eq("linha", "Híbrido")
        .order("created_at", { ascending: false });
      setAlmoxarifadoLabels(data || []);
    } catch (err) {
      console.error("Erro ao estornar:", err);
      showAlert("Erro ao estornar.");
    } finally {
      setEstornando(false);
    }
  }

  async function deletarLabelAlmoxarifado(labelId) {
    if (!supabase || !window.confirm("Excluir este label?")) return;
    setAlmoxarifadoDeletando(labelId);
    try {
      const { error } = await supabase.from("almoxarifado_labels").delete().eq("id", labelId);
      if (error) throw error;
      setAlmoxarifadoLabels((prev) => prev.filter((lb) => lb.id !== labelId));
      if (bipagemResult?.id === labelId) setBipagemResult(undefined);
    } catch (err) {
      console.error("Erro ao deletar label:", err);
      showAlert("Erro ao excluir. Verifique as políticas do Supabase.");
    } finally {
      setAlmoxarifadoDeletando(null);
    }
  }

  function gerarZPL(label) {
    const desc = (label.descricao || "").trim();
    const saldo = String(label.saldo_caixa ?? 0);
    const displayItem = (label.codigo_item || label.codigo_barras || `L${label.id}`).substring(0, 30);
    const lote = label.tipo === "caixa" && label.lote_id ? String(label.lote_id) : (label.codigo_barras || String(label.id)).substring(0, 20);
    const codItemDataMatrix = label.tipo === "caixa" ? (label.codigo_barras || displayItem) : displayItem;
    const deposito = (label.localizacao_rua || "EPM").substring(0, 25);
    const now = new Date();
    const data = now.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
    const hora = now.toLocaleTimeString("pt-BR", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const descCurta = desc.substring(0, 18);
    const qrData = `${codItemDataMatrix}|${lote}|${descCurta}|${saldo}`;
    return `^XA
^PW812
^LL1218
^LH0,0
^FO30,20^A0N,40,40^FDControle de Materiais^FS
^FO550,20^A0N,28,28^FDDATA:${data}^FS
^FO550,50^A0N,28,28^FDHORA:${hora}^FS
^FO30,80^GB752,48,48^FS
^FO35,88^A0N,36,36^FR^FDITEM: ${displayItem}^FS
^FO30,140^A0N,36,36^FDLOTE:${lote}^FS
^FO30,185^GB752,2,2^FS
^FO166,200^BXN,18,120,,,,@^FD${qrData}^FS
^FO30,600^GB752,2,2^FS
^FO30,615^A0N,28,28^FDDESCRICAO:^FS
^FO30,645^A0N,32,32^FD${desc}^FS
^FO30,710^GB752,2,2^FS
^FO30,725^A0N,28,28^FDDEPOSITO: ${deposito}^FS
^FO500,725^A0N,28,28^FDQtde: ${saldo},00 F^FS
^XZ`;
  }

  function gerarDataMatrixUrl(data) {
    if (!data) return "";
    try {
      return "https://barcode.orcascan.com/?type=datamatrix&data=" + encodeURIComponent(String(data));
    } catch {
      return "";
    }
  }

  function imprimirEtiqueta(label) {
    setAlmoxarifadoPrinting(label.id);
    const zpl = gerarZPL(label);
    if (typeof window !== "undefined" && window.ZebraBrowserPrint) {
      window.ZebraBrowserPrint.getDefaultDevice("printer", (device) => {
        if (device) {
          device.send(zpl, () => setAlmoxarifadoPrinting(null), (err) => {
            console.error("Erro Zebra:", err);
            setAlmoxarifadoPrinting(null);
            abrirJanelaImpressao(zpl, label);
          });
        } else {
          setAlmoxarifadoPrinting(null);
          abrirJanelaImpressao(zpl, label);
        }
      });
    } else {
      abrirJanelaImpressao(zpl, label);
      setAlmoxarifadoPrinting(null);
    }
  }

  function abrirJanelaImpressao(zpl, label) {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      navigator.clipboard?.writeText(zpl);
      showAlert("Pop-up bloqueado. O código ZPL foi copiado. Cole no Bloco de Notas e imprima na Zebra.");
      return;
    }
    const now = new Date();
    const data = now.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
    const hora = now.toLocaleTimeString("pt-BR", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const displayItem = label.codigo_item || label.codigo_barras || `L${label.id}`;
    const lote = label.tipo === "caixa" && label.lote_id ? String(label.lote_id) : (label.codigo_barras || String(label.id));
    const deposito = label.localizacao_rua || "EPM";
    const codItemDataMatrix = label.tipo === "caixa" ? (label.codigo_barras || displayItem) : displayItem;
    const qrData = `${codItemDataMatrix}|${lote}|${label.descricao}|${label.saldo_caixa}`;
    const dmUrl = gerarDataMatrixUrl(qrData);
    const zplEsc = (zpl || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    printWindow.document.write(`
      <!DOCTYPE html><html><head><title>Etiqueta - ${(label.descricao || "").substring(0, 30)}</title>
        <style>
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { margin: 0; padding: 16px; font-family: Arial,sans-serif; background: #fff; }
          .etiqueta { width: 384px; min-height: 576px; padding: 12px 16px; background: #fff; border: 2px solid #000; box-sizing: border-box; }
          .etiqueta * { color: #000 !important; }
          .etiqueta { background: #fff !important; }
          .etiqueta .item-bar, .etiqueta .item-bar * { background: #000 !important; color: #fff !important; }
          .no-print { margin-top: 16px; }
          @media print {
            body { padding: 0; margin: 0; }
            .etiqueta { border: none; }
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        <div class="etiqueta">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;">
            <strong style="font-size:22px;">Controle de Materiais</strong>
            <div style="text-align:right;font-size:14px;">
              <div>DATA:${data}</div>
              <div>HORA:${hora}</div>
            </div>
          </div>
          <div class="item-bar" style="padding:10px 12px;margin-bottom:8px;">
            <strong style="font-size:18px;">ITEM: ${displayItem}</strong>
          </div>
          <p style="font-size:18px;font-weight:bold;margin:8px 0;">LOTE: ${lote}</p>
          <hr style="border:none;border-top:2px solid #000;margin:8px 0;" />
          <div style="margin:16px 0;text-align:center;min-height:320px;display:flex;align-items:center;justify-content:center;">
            ${dmUrl ? `<img id="dm-img" src="${dmUrl}" alt="Data Matrix" style="width:320px;height:320px;max-width:100%;" />` : `<span>[Data Matrix: ${qrData}]</span>`}
          </div>
          <hr style="border:none;border-top:2px solid #000;margin:12px 0;" />
          <p style="font-size:14px;margin:4px 0;">DESCRICAO:</p>
          <p style="font-size:18px;font-weight:bold;margin:8px 0;">${label.descricao || ""}</p>
          <hr style="border:none;border-top:2px solid #000;margin:12px 0;" />
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
            <strong>DEPOSITO: ${deposito}</strong>
            <span>Qtde: ${label.saldo_caixa ?? 0},00 F</span>
          </div>
        </div>
        <div class="no-print">
          <p style="font-size:12px;color:#333;margin:8px 0;">Use o botão <strong>Imprimir</strong> para enviar o ZPL direto para a Zebra (sem copiar/colar).</p>
          <div style="display:flex;gap:8px;margin:8px 0;">
            <button id="btn-imprimir" style="padding:10px 20px;cursor:pointer;background:#16a34a;color:#fff;border:none;border-radius:6px;font-weight:bold;" disabled>Carregando...</button>
            <button onclick="var pre=document.getElementById('zpl-code'); navigator.clipboard.writeText(pre.innerText); alert('ZPL copiado!');" style="padding:10px 20px;cursor:pointer;background:#64748b;color:#fff;border:none;border-radius:6px;">Copiar ZPL</button>
          </div>
          <pre id="zpl-code" style="font-size:10px;background:#f5f5f5;padding:12px;overflow:auto;max-height:180px;user-select:all;">${zplEsc}</pre>
        </div>
        <script>
          (function(){
            var zpl = ${JSON.stringify(zpl)};
            var btn = document.getElementById('btn-imprimir');
            var contentReady = false;
            function setReady(){
              if (contentReady) return;
              contentReady = true;
              btn.disabled = false;
              btn.textContent = 'Imprimir';
            }
            function doPrint(){
              var img = document.getElementById('dm-img');
              if (img && !img.complete) {
                var printed = false;
                function execPrint(){ if (!printed){ printed=true; window.print(); } }
                img.onload = execPrint;
                img.onerror = execPrint;
                setTimeout(execPrint, 5000);
              } else {
                window.print();
              }
            }
            function tryPrint(){
              if (window.opener) {
                window.opener.postMessage({ type: 'PRINT_ZPL', zpl: zpl }, '*');
                btn.textContent = 'Enviando...';
                btn.disabled = true;
              } else {
                doPrint();
              }
            }
            window.addEventListener('message', function(e){
              if (e.data && (e.data.type === 'PRINT_OK' || e.data.type === 'PRINT_FAIL')) {
                btn.disabled = false;
                btn.textContent = e.data.type === 'PRINT_OK' ? 'Impresso!' : 'Imprimir';
                if (e.data.type === 'PRINT_FAIL') {
                  doPrint();
                }
              }
            });
            btn.onclick = tryPrint;
            window.addEventListener('load', function(){
              var img = document.getElementById('dm-img');
              if (img) {
                if (img.complete) setReady();
                else { img.onload = setReady; img.onerror = setReady; setTimeout(setReady, 5000); }
              } else setReady();
            });
          })();
        </script>
      </body></html>
    `);
    printWindow.document.close();
    printWindow.focus();
  }

  if (linha !== "Híbrido") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-amber-50 p-6">
        <p className="text-emerald-800">Almoxarifado disponível apenas para a linha Híbrido.</p>
        <Link to={`/refugo?linha=${encodeURIComponent(linha)}`} className="text-emerald-600 hover:underline mt-4 inline-block">
          Voltar
        </Link>
      </div>
    );
  }

  const lotes = almoxarifadoLabels.filter((lb) => (lb.tipo || "lote") === "lote");
  const caixas = almoxarifadoLabels.filter((lb) => (lb.tipo || "lote") === "caixa");
  const saldoTotal = almoxarifadoLabels.reduce((s, l) => s + (l.saldo_caixa || 0), 0);
  const ultimaMov = almoxarifadoLabels[0]?.created_at
    ? new Date(almoxarifadoLabels[0].created_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "-";

  const getStatusTag = (saldo) => {
    if (!saldo || saldo <= 0) return { label: "Esgotado", className: "bg-red-100 text-red-800 border-red-200" };
    if (saldo < 50) return { label: "Baixo Estoque", className: "bg-amber-100 text-amber-800 border-amber-200" };
    return { label: "Ativo", className: "bg-emerald-100 text-emerald-800 border-emerald-200" };
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gradient-to-br from-emerald-50 to-amber-50 overflow-x-hidden">
      {/* Sidebar Esquerda - Resumo do Estoque */}
      <aside className="w-full lg:w-64 shrink-0 bg-emerald-800 text-white flex flex-col">
        <div className="p-4 border-b border-emerald-700">
          <Link to={`/refugo?linha=${encodeURIComponent(linha)}`} className="flex items-center gap-2 text-emerald-200 hover:text-white text-sm mb-2">
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Link>
          <div className="flex items-center gap-2 mt-2">
            <Warehouse className="h-8 w-8 text-amber-400" />
            <div>
              <h1 className="text-lg font-bold">Almoxarifado</h1>
              <p className="text-xs text-emerald-300">Gestão de Estoque</p>
            </div>
          </div>
        </div>
        <div className="p-4 flex-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 mb-4">Resumo do Estoque</h2>
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 lg:space-y-0">
            <div className="bg-emerald-900/50 rounded-lg p-3 border border-emerald-700">
              <Package className="h-5 w-5 text-amber-400 mb-1" />
              <div className="text-2xl font-bold">{lotes.length}</div>
              <div className="text-xs text-emerald-300">Total de Lotes</div>
            </div>
            <div className="bg-emerald-900/50 rounded-lg p-3 border border-emerald-700">
              <Box className="h-5 w-5 text-amber-400 mb-1" />
              <div className="text-2xl font-bold">{caixas.length}</div>
              <div className="text-xs text-emerald-300">Total de Caixas</div>
            </div>
            <div className="bg-emerald-900/50 rounded-lg p-3 border border-emerald-700">
              <BarChart3 className="h-5 w-5 text-amber-400 mb-1" />
              <div className="text-2xl font-bold">{saldoTotal.toLocaleString("pt-BR")}</div>
              <div className="text-xs text-emerald-300">Saldo em Estoque (un.)</div>
            </div>
            <div className="bg-emerald-900/50 rounded-lg p-3 border border-emerald-700">
              <Clock className="h-5 w-5 text-amber-400 mb-1" />
              <div className="text-sm font-semibold">{ultimaMov}</div>
              <div className="text-xs text-emerald-300">Última Movimentação</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Conteúdo Principal - Direita */}
      <main className="flex-1 min-w-0 overflow-auto p-4 sm:p-6">
        <div className="max-w-4xl mx-auto space-y-6 w-full">
          {/* Bipagem de Código */}
          <Card className="border-emerald-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-emerald-900 flex items-center gap-2">
                <ScanLine className="h-5 w-5 text-emerald-600" />
                Bipagem de Código
              </CardTitle>
              <CardDescription className="text-emerald-700">
                Escaneie o Data Matrix ou digite o código
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 min-w-0">
                  <Input
                    ref={bipagemInputRef}
                    placeholder="Código (Data Matrix ou digite)..."
                    value={bipagemInput}
                    onChange={(e) => setBipagemInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && buscarPorBipagem(bipagemInput)}
                    onClick={handleBipagemInputClick}
                    className="border-emerald-300 flex-1 min-w-0 focus:border-emerald-500 focus:ring-emerald-200 pr-12"
                    autoComplete="off"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-10 border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                    onClick={openScanner}
                    title="Ler Data Matrix pela câmera"
                  >
                    <Camera className="h-5 w-5" />
                  </Button>
                </div>
                <Button
                  onClick={() => buscarPorBipagem(bipagemInput)}
                  disabled={bipagemLoading || !bipagemInput?.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 shrink-0"
                >
                  {bipagemLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Search className="h-4 w-4 mr-1" /> Buscar</>}
                </Button>
              </div>
              <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                {isMobile ? (
                  <><Camera className="h-3.5 w-3.5" /> Toque no campo ou no ícone da câmera para ler Data Matrix pelo celular</>
                ) : (
                  <><ScanLine className="h-3.5 w-3.5" /> Posicione o cursor no campo e escaneie com a maquininha de bipagem</>
                )}
              </p>
              {bipagemResult === null && !bipagemLoading && (
                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">Código não encontrado.</p>
              )}
              {bipagemResult && (
                <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-emerald-600" />
                    <span className="font-semibold text-emerald-900">
                      Local atual: {bipagemResult.local_atual === "almoxarifado" ? "Almoxarifado" : bipagemResult.local_atual === "linha" ? "Linha" : bipagemResult.local_atual}
                    </span>
                  </div>
                  <p className="text-sm text-emerald-800"><strong>{bipagemResult.descricao}</strong> • Saldo: {bipagemResult.saldo_caixa}</p>
                  <p className="text-xs text-emerald-600">Item: {bipagemResult.codigo_item || bipagemResult.codigo_barras}</p>
                  {bipagemResult.localizacao_rua && <p className="text-xs text-emerald-600">Rua: {bipagemResult.localizacao_rua}</p>}
                  {bipagemResult.tipo === "caixa" ? (
                    <div className="space-y-2 border-t border-emerald-300 pt-3 mt-2">
                      <p className="text-sm font-medium text-emerald-900">Estornar sobra para o lote</p>
                      <p className="text-xs text-emerald-600">Informe a quantidade que sobrou na caixa após o uso e clique em Estornar para devolver ao lote.</p>
                      <div className="flex gap-2 items-center flex-wrap">
                        <Input
                          type="number"
                          min="0"
                          placeholder="Qtd. atual na caixa"
                          value={estornoQtd}
                          onChange={(e) => setEstornoQtd(e.target.value)}
                          className="w-32 border-emerald-200"
                        />
                        <Button
                          size="sm"
                          className="bg-amber-600 hover:bg-amber-700"
                          onClick={() => estornarCaixa(bipagemResult.id, estornoQtd)}
                          disabled={estornando || estornoQtd === "" || parseInt(estornoQtd, 10) < 0}
                        >
                          {estornando ? <Loader2 className="h-4 w-4 animate-spin" /> : "Estornar"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2 flex-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-emerald-400"
                        onClick={() => atualizarLocalLabel(bipagemResult.id, "almoxarifado")}
                        disabled={bipagemUpdating || bipagemResult.local_atual === "almoxarifado"}
                      >
                        Marcar: Almoxarifado
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-amber-400"
                        onClick={() => atualizarLocalLabel(bipagemResult.id, "linha")}
                        disabled={bipagemUpdating || bipagemResult.local_atual === "linha"}
                      >
                        Marcar: Na linha
                      </Button>
                    </div>
                  )}
                </div>
              )}
              {bipagemResult === undefined && !bipagemLoading && (
                <p className="text-xs text-emerald-600">
                  {isMobile ? "Toque no campo ou no ícone da câmera para ler pelo celular." : "Posicione o cursor no campo e escaneie com a maquininha de bipagem."}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Cadastrar Novo Lote */}
          <Card ref={cadastrarCardRef} className="border-emerald-200 shadow-sm">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <CardTitle className="text-emerald-900 flex items-center gap-2">
                    <Plus className="h-5 w-5 text-emerald-600" />
                    Cadastrar Novo Lote
                  </CardTitle>
                  <CardDescription className="text-emerald-700">
                    Adicione um novo lote ao estoque
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={openScannerForCadastrar}
                    className="border-emerald-400 text-emerald-700 hover:bg-emerald-50 shrink-0"
                  >
                    {isMobile ? <Camera className="h-4 w-4 mr-2" /> : <ScanLine className="h-4 w-4 mr-2" />}
                    Ler Data Matrix e preencher
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRotulosDialogOpen(true)}
                    className="border-amber-400 text-amber-700 hover:bg-amber-50 shrink-0"
                  >
                    <Tag className="h-4 w-4 mr-2" />
                    Cadastrar Rótulos
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="label-codigo" className="text-emerald-900 text-sm">Cód. Barras *</Label>
                  <Input
                    ref={labelCodigoRef}
                    id="label-codigo"
                    placeholder="000000000000"
                    value={almoxarifadoForm.codigo_barras}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, codigo_barras: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && e.target.value?.trim()) {
                        e.preventDefault();
                        preencherFormularioDoDataMatrix(e.target.value);
                      }
                    }}
                    className="border-emerald-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label-item" className="text-emerald-900 text-sm">Cód. Item *</Label>
                  <Input
                    id="label-item"
                    placeholder="ITEM-001"
                    value={almoxarifadoForm.codigo_item}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, codigo_item: e.target.value }))}
                    className="border-emerald-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label-descricao" className="text-emerald-900 text-sm">Descrição</Label>
                  <Input
                    id="label-descricao"
                    placeholder="Descrição do item"
                    value={almoxarifadoForm.descricao}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, descricao: e.target.value }))}
                    className="border-emerald-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label-saldo" className="text-emerald-900 text-sm"># Saldo *</Label>
                  <Input
                    id="label-saldo"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={almoxarifadoForm.saldo_caixa}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, saldo_caixa: e.target.value }))}
                    className="border-emerald-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label-rua" className="text-emerald-900 text-sm">Localização</Label>
                  <Input
                    id="label-rua"
                    placeholder="A1-1"
                    value={almoxarifadoForm.localizacao_rua}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, localizacao_rua: e.target.value }))}
                    className="border-emerald-200"
                  />
                </div>
              </div>
              <div className="flex justify-end mt-4">
                <Button
                  onClick={cadastrarLabelAlmoxarifado}
                  disabled={almoxarifadoSaving || !almoxarifadoForm.descricao?.trim() || almoxarifadoForm.saldo_caixa === ""}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {almoxarifadoSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
                  Cadastrar Lote
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Lotes e Caixas */}
          <Card className="border-emerald-200 shadow-sm">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setAbaAtiva("lotes")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      abaAtiva === "lotes"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    <Package className="h-4 w-4" />
                    Lotes {lotes.length}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbaAtiva("caixas")}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      abaAtiva === "caixas"
                        ? "bg-emerald-600 text-white"
                        : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    }`}
                  >
                    <Box className="h-4 w-4" />
                    Caixas {caixas.length}
                  </button>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 min-w-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                    <Input
                      placeholder="Buscar..."
                      value={buscaLista}
                      onChange={(e) => setBuscaLista(e.target.value)}
                      className="pl-9 border-emerald-200 h-9 w-full"
                    />
                  </div>
                  <Button variant="outline" size="sm" className="border-emerald-200 h-9" title="Filtrar">
                    <Filter className="h-4 w-4" />
                  </Button>
                  <Select value={ordemAlfabeticaLabels ? "alfa" : "data"} onValueChange={(v) => setOrdemAlfabeticaLabels(v === "alfa")}>
                    <SelectTrigger className="h-9 w-[110px] text-xs border-emerald-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="alfa">Alfabética</SelectItem>
                      <SelectItem value="data">Data</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {ramificarLote && (
                <div className="rounded-lg border-2 border-amber-300 bg-amber-50 p-4 space-y-2">
                  <p className="font-medium text-emerald-900">Ramificar: {ramificarLote.descricao} (saldo: {ramificarLote.saldo_caixa})</p>
                  <p className="text-xs text-emerald-700">Quantidade para a etiqueta de caixa (subtrai do lote):</p>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="1"
                      max={ramificarLote.saldo_caixa}
                      placeholder="Ex: 1000"
                      value={ramificarQtd}
                      onChange={(e) => setRamificarQtd(e.target.value)}
                      className="w-32"
                    />
                    <Button size="sm" onClick={() => criarCaixaFromLote(ramificarLote.id, ramificarQtd)} disabled={ramificarSaving || !ramificarQtd || parseInt(ramificarQtd, 10) > ramificarLote.saldo_caixa}>
                      {ramificarSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Criar e Imprimir"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => { setRamificarLote(null); setRamificarQtd(""); }}>Cancelar</Button>
                  </div>
                </div>
              )}

              {almoxarifadoLabelsLoading ? (
                <div className="flex items-center gap-2 text-emerald-700 py-8">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Carregando...
                </div>
              ) : (() => {
                const filtrados = almoxarifadoLabels.filter((lb) => (lb.tipo || "lote") === (abaAtiva === "lotes" ? "lote" : "caixa"));
                const busca = buscaLista?.trim().toLowerCase();
                const filtradosBusca = busca
                  ? filtrados.filter((lb) =>
                      (lb.descricao || "").toLowerCase().includes(busca) ||
                      (lb.codigo_item || "").toLowerCase().includes(busca) ||
                      (lb.codigo_barras || "").toLowerCase().includes(busca) ||
                      (lb.localizacao_rua || "").toLowerCase().includes(busca)
                    )
                  : filtrados;
                const ordenados = [...filtradosBusca].sort((a, b) =>
                  ordemAlfabeticaLabels
                    ? (a.descricao || "").localeCompare(b.descricao || "", "pt-BR")
                    : new Date(b.created_at || 0) - new Date(a.created_at || 0)
                );
                if (ordenados.length === 0) return <p className="text-sm text-emerald-600 py-8">{abaAtiva === "lotes" ? "Nenhum lote cadastrado." : "Nenhuma caixa. Use Ramificar em um lote."}</p>;
                return (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {ordenados.map((lb) => {
                      const isLote = (lb.tipo || "lote") === "lote";
                      const saldo = lb.saldo_caixa ?? 0;
                      const status = getStatusTag(saldo);
                      const ident = lb.codigo_item || lb.codigo_barras || `LT-${String(lb.id).padStart(3, "0")}`;
                      return (
                        <div key={lb.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50/50 transition-colors">
                          <div className="min-w-0 flex-1 flex items-center gap-3">
                            <div className="shrink-0 w-8 h-8 rounded bg-emerald-100 flex items-center justify-center">
                              {isLote ? <Package className="h-4 w-4 text-emerald-600" /> : <Box className="h-4 w-4 text-amber-600" />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-emerald-900">{ident}</span>
                                <span className={`text-xs px-2 py-0.5 rounded border ${status.className}`}>{status.label}</span>
                              </div>
                              <p className="text-sm text-emerald-700 truncate">{lb.descricao || "-"}</p>
                            </div>
                          </div>
                          <div className="shrink-0 flex items-center gap-2 sm:gap-4 flex-wrap">
                            <div className="text-right">
                              <p className="text-sm font-semibold text-emerald-900">Saldo: {saldo}</p>
                              <p className="text-xs text-emerald-600">Local: {lb.localizacao_rua || "-"}</p>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-100"
                                onClick={() => imprimirEtiqueta(lb)}
                                disabled={almoxarifadoPrinting === lb.id}
                                title="Imprimir etiqueta"
                              >
                                {almoxarifadoPrinting === lb.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 text-amber-600 hover:bg-amber-100"
                                onClick={() => {
                                  const zpl = gerarZPL(lb);
                                  navigator.clipboard?.writeText(zpl);
                                  showAlert("ZPL copiado!");
                                }}
                                title="Copiar ZPL"
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                              {isLote && saldo > 0 && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-100"
                                  onClick={() => { setRamificarLote(lb); setRamificarQtd(""); }}
                                  title="Ramificar"
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 text-red-600 hover:bg-red-50"
                                onClick={() => deletarLabelAlmoxarifado(lb.id)}
                                disabled={almoxarifadoDeletando === lb.id}
                                title="Excluir"
                              >
                                {almoxarifadoDeletando === lb.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                Use o ícone de impressão para enviar o ZPL à Zebra. Ramifique lotes para criar etiquetas de caixa.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Dialog: Cadastrar Rótulos (código -> descrição) */}
      <Dialog open={rotulosDialogOpen} onOpenChange={setRotulosDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-emerald-900 flex items-center gap-2">
              <Tag className="h-5 w-5 text-emerald-600" />
              Cadastrar Rótulos / Descrições
            </DialogTitle>
            <DialogDescription className="text-emerald-700">
              Cadastre o código do rótulo (ex: E092, C976) e a descrição. Quando o item aparecer no cadastro, a descrição será preenchida automaticamente.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-emerald-900 text-sm">Código (ex: E092)</Label>
                <Input
                  placeholder="E092"
                  value={novoRotuloCodigo}
                  onChange={(e) => setNovoRotuloCodigo(e.target.value.toUpperCase())}
                  className="border-emerald-200"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-emerald-900 text-sm">Descrição</Label>
                <Input
                  placeholder="Nome do produto"
                  value={novoRotuloDescricao}
                  onChange={(e) => setNovoRotuloDescricao(e.target.value)}
                  className="border-emerald-200"
                />
              </div>
            </div>
            <Button
              onClick={cadastrarRotulo}
              disabled={rotuloSaving || !novoRotuloCodigo?.trim() || !novoRotuloDescricao?.trim()}
              className="bg-emerald-600 hover:bg-emerald-700 w-full"
            >
              {rotuloSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              Adicionar Rótulo
            </Button>
            <div className="border-t border-emerald-200 pt-3">
              <p className="text-xs font-medium text-emerald-800 mb-2">Rótulos cadastrados ({rotulos.length})</p>
              {rotulosLoading ? (
                <p className="text-sm text-emerald-600">Carregando...</p>
              ) : rotulos.length === 0 ? (
                <p className="text-sm text-emerald-600">Nenhum rótulo cadastrado.</p>
              ) : (
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {rotulos.map((r) => (
                    <div key={r.id} className="flex items-center justify-between gap-2 py-1.5 px-2 rounded bg-emerald-50 border border-emerald-200">
                      <div>
                        <span className="font-mono font-semibold text-emerald-900">{r.codigo}</span>
                        <span className="text-emerald-700 ml-2">{r.descricao}</span>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-red-600 hover:bg-red-50"
                        onClick={() => deletarRotulo(r.id)}
                        disabled={rotuloDeletando === r.id}
                      >
                        {rotuloDeletando === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Escolha no mobile (Digitar ou Bipar pela câmera) */}
      <Dialog open={bipagemChoiceOpen} onOpenChange={setBipagemChoiceOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-emerald-900">Como inserir o código?</DialogTitle>
            <DialogDescription className="text-emerald-700">
              Escolha como deseja informar o código
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 pt-2">
            <Button
              onClick={openScanner}
              className="bg-emerald-600 hover:bg-emerald-700 w-full justify-center"
            >
              <Camera className="h-5 w-5 mr-2" />
              Ler e buscar no estoque
            </Button>
            <Button
              onClick={openScannerForCadastrar}
              variant="outline"
              className="border-emerald-400 w-full justify-center"
            >
              <Camera className="h-5 w-5 mr-2" />
              Ler e cadastrar novo lote
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setBipagemChoiceOpen(false);
                bipagemInputRef.current?.focus();
              }}
              className="border-emerald-300 w-full justify-center"
            >
              Digitar manualmente
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog: Scanner de câmera */}
      <Dialog open={scannerOpen} onOpenChange={(open) => { if (!open) { setScannerOpen(false); setScannerError(null); setScannerRetry(0); } }}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden bg-black">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="text-white">
              {scannerMode === "cadastrar" ? "Ler Data Matrix para cadastrar" : "Ler Data Matrix"}
            </DialogTitle>
            <DialogDescription className="text-emerald-200">
              {scannerLoading ? "Solicitando permissão da câmera..." : scannerError ? "Corrija o problema abaixo" : scannerMode === "cadastrar" ? "Escaneie para preencher os campos do lote" : "Aponte a câmera para o Data Matrix"}
            </DialogDescription>
          </DialogHeader>
          <div className="p-4">
            {!scannerError && (
              <div className="relative w-full min-h-[300px] rounded-lg overflow-hidden bg-black">
                <div id="bipagem-scanner" className="w-full h-[300px] min-h-[300px]" />
                {scannerLoading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/90 text-white z-10">
                    <Loader2 className="h-12 w-12 animate-spin text-emerald-400" />
                    <p className="text-center text-sm">Aguardando permissão da câmera...</p>
                    <p className="text-center text-xs text-emerald-200 max-w-[260px]">
                      Se aparecer um pop-up, toque em <strong>Permitir</strong> para usar a câmera.
                    </p>
                  </div>
                )}
              </div>
            )}
            {scannerError && !scannerLoading && (
              <div className="mt-4 space-y-3 rounded-lg bg-red-950/50 border border-red-800 p-4">
                <p className="text-red-200 text-sm">{scannerError}</p>
                <p className="text-xs text-red-300">
                  Dica: Se bloqueou antes, vá em Configurações do navegador → Site → relate2-mu.vercel.app → Câmera → Permitir
                </p>
                <Button
                  onClick={() => { setScannerError(null); setScannerRetry((r) => r + 1); }}
                  className="bg-emerald-600 hover:bg-emerald-700 w-full"
                >
                  Tentar novamente
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
