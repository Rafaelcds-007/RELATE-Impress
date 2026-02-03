import { useSearchParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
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
import { Warehouse, Tag, Printer, Loader2, ScanLine, MapPin, ArrowLeft, Trash2, Copy, Package, Box } from "lucide-react";
import JsBarcode from "jsbarcode";
import imgHibrido from "@/imagem/hibrido.png";

export default function AlmoxarifadoPage() {
  const [params] = useSearchParams();
  const linha = decodeURIComponent(params.get("linha") || "Híbrido");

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
      alert("Erro ao cadastrar. Código de barras pode estar duplicado ou a tabela não existe.");
    } finally {
      setAlmoxarifadoSaving(false);
    }
  }

  async function buscarPorBipagem(codigo) {
    if (!codigo?.trim() || !supabase) return;
    setBipagemLoading(true);
    setBipagemResult(undefined);
    try {
      const { data, error } = await supabase
        .from("almoxarifado_labels")
        .select("id, tipo, lote_id, codigo_barras, codigo_item, descricao, saldo_caixa, local_atual, localizacao_rua")
        .eq("codigo_barras", codigo.trim())
        .maybeSingle();
      if (error) throw error;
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
      alert("Quantidade maior que o saldo do lote ou lote não encontrado.");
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
        codigo_item: codBarras,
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
      alert("Erro ao criar etiqueta de caixa.");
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
      alert("Caixa sem lote vinculado.");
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
      alert("Erro ao estornar.");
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
      alert("Erro ao excluir. Verifique as políticas do Supabase.");
    } finally {
      setAlmoxarifadoDeletando(null);
    }
  }

  function gerarZPL(label) {
    const desc = (label.descricao || "").substring(0, 30);
    const saldo = String(label.saldo_caixa ?? 0);
    const codBarras = (label.codigo_barras || label.codigo_item || `L${label.id}`).substring(0, 20);
    const codItem = (label.codigo_item || codBarras).substring(0, 20);
    const localRua = (label.localizacao_rua || "-").substring(0, 25);
    const hora = new Date().toLocaleTimeString("pt-BR", { hour12: false });
    const op = codBarras.replace(/A$/, "") || "0000000";
    return `^XA
^PW812
^LL1218
^LH0,0
^FO30,25^A0N,45,45^FDBRASILATA Label^FS
^FO550,25^A0N,35,35^FDHora: ${hora}^FS
^FO30,95^A0N,55,55^FD${codBarras}^FS
^FO30,165^A0N,38,38^FDItem:${codItem}^FS
^FO30,220^A0N,48,48^FD${desc}^FS
^FO30,285^A0N,42,42^FD${saldo} * 1 = ${saldo}^FS
^FO30,330^A0N,28,28^FDRua: ${localRua}^FS
^FO30,365^BY3^BCN,150,Y,N,N^FD${codBarras}^FS
^FO30,575^A0N,35,35^FD${desc}^FS
^FO30,645^A0N,32,32^FDOP: ${op}^FS
^XZ`;
  }

  function gerarBarcodeDataUrl(codigo) {
    if (!codigo || typeof JsBarcode === "undefined") return "";
    try {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      JsBarcode(svg, String(codigo), { format: "CODE128", width: 2.5, height: 70, displayValue: true });
      const xml = new XMLSerializer().serializeToString(svg);
      return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(xml)));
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
      alert("Pop-up bloqueado. O código ZPL foi copiado. Cole no Bloco de Notas e imprima na Zebra.");
      return;
    }
    const hora = new Date().toLocaleTimeString("pt-BR", { hour12: false });
    const codBarras = label.codigo_barras || label.codigo_item || `L${label.id}`;
    const barcodeDataUrl = gerarBarcodeDataUrl(codBarras);
    printWindow.document.write(`
      <!DOCTYPE html><html><head><title>Etiqueta - ${label.descricao}</title>
        <style>
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          body { margin: 0; padding: 16px; font-family: Arial,sans-serif; background: #fff; }
          .etiqueta { width: 384px; min-height: 576px; padding: 12px 16px; background: #fff; border: 2px solid #000; box-sizing: border-box; }
          .etiqueta * { color: #000 !important; background: transparent !important; }
          .etiqueta { background: #fff !important; }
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
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <strong style="font-size:22px;">BRASILATA Label</strong>
            <span style="font-size:16px;">Hora: ${hora}</span>
          </div>
          <p style="font-size:26px;font-weight:bold;margin:8px 0;">${codBarras}</p>
          <p style="font-size:16px;margin:4px 0;">Item:${label.codigo_item || codBarras}</p>
          <p style="font-size:22px;font-weight:bold;margin:10px 0;">${label.descricao}</p>
          <p style="font-size:20px;margin:8px 0;">${label.saldo_caixa} * 1 = ${label.saldo_caixa}</p>
          <p style="font-size:14px;margin:6px 0;">Rua: ${label.localizacao_rua || "-"}</p>
          <div style="margin:16px 0;text-align:center;min-height:80px;">
            ${barcodeDataUrl ? `<img src="${barcodeDataUrl}" alt="" style="max-width:100%;height:70px;object-fit:contain;" />` : `<span>[Código: ${codBarras}]</span>`}
          </div>
          <p style="font-size:14px;margin:4px 0;">${label.descricao}</p>
          <p style="font-size:13px;margin:0;">OP: ${(codBarras || "").replace(/A$/, "")}</p>
        </div>
        <div class="no-print">
          <p style="font-size:12px;color:#333;margin:8px 0;"><strong>Se Ctrl+P imprimir em branco:</strong> Selecione o código ZPL abaixo (Ctrl+A no bloco), copie (Ctrl+C), abra o Bloco de Notas, cole e imprima na Zebra ZT411.</p>
          <pre id="zpl-code" style="font-size:10px;background:#f5f5f5;padding:12px;overflow:auto;max-height:200px;user-select:all;">${zpl}</pre>
          <button onclick="var pre=document.getElementById('zpl-code'); navigator.clipboard.writeText(pre.innerText); alert('ZPL copiado! Cole no Bloco de Notas e imprima.');" style="padding:8px 16px;margin:8px 0;cursor:pointer;background:#16a34a;color:#fff;border:none;border-radius:6px;">Copiar ZPL</button>
        </div>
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-amber-50">
      <header className="border-b border-emerald-200 bg-white/80 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link
              to={`/refugo?linha=${encodeURIComponent(linha)}`}
              className="flex items-center gap-2 text-emerald-700 hover:text-emerald-900"
            >
              <ArrowLeft className="h-5 w-5" />
              Voltar ao Registro
            </Link>
            <div className="flex items-center gap-3">
              <img src={imgHibrido} alt="Híbrido" className="h-8 w-8 object-cover rounded" />
              <div>
                <h1 className="text-xl font-bold text-emerald-900">Almoxarifado</h1>
                <p className="text-sm text-emerald-700">Linha: {linha}</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-2xl">
        <div className="space-y-6">
          {/* Bipagem */}
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle className="text-emerald-900 flex items-center gap-2">
                <ScanLine className="h-5 w-5 text-emerald-600" />
                Bipagem
              </CardTitle>
              <CardDescription className="text-emerald-700">
                Bipe a etiqueta para ver local, atualizar (almoxarifado ↔ linha) ou estornar sobra de caixa para o lote
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Bipe aqui ou digite o código..."
                  value={bipagemInput}
                  onChange={(e) => setBipagemInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && buscarPorBipagem(bipagemInput)}
                  className="border-emerald-200 flex-1"
                  autoComplete="off"
                />
                <Button
                  onClick={() => buscarPorBipagem(bipagemInput)}
                  disabled={bipagemLoading || !bipagemInput?.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {bipagemLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />}
                </Button>
              </div>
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
                <p className="text-xs text-emerald-600">Posicione o cursor no campo e bipe a etiqueta.</p>
              )}
            </CardContent>
          </Card>

          {/* Lotes e Caixas */}
          <Card className="border-emerald-200">
            <CardHeader>
              <CardTitle className="text-emerald-900 flex items-center gap-2">
                <Package className="h-5 w-5 text-emerald-600" />
                Lotes e Caixas
              </CardTitle>
              <CardDescription className="text-emerald-700">
                Cadastre lotes, ramifique em etiquetas de caixa e estorne sobras pelo bipagem
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm font-medium text-emerald-900">Cadastrar Lote</p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="label-codigo" className="text-emerald-900">Código de Barras (opcional)</Label>
                  <Input
                    id="label-codigo"
                    placeholder="Ex: HB5RZJI1A (auto se vazio)"
                    value={almoxarifadoForm.codigo_barras}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, codigo_barras: e.target.value }))}
                    className="border-emerald-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label-item" className="text-emerald-900">Código Item (opcional)</Label>
                  <Input
                    id="label-item"
                    placeholder="Ex: HB5RZJI1A"
                    value={almoxarifadoForm.codigo_item}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, codigo_item: e.target.value }))}
                    className="border-emerald-200"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="label-descricao" className="text-emerald-900">Descrição (Rótulo) *</Label>
                  <Input
                    id="label-descricao"
                    placeholder="Ex: ANEL LT 001"
                    value={almoxarifadoForm.descricao}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, descricao: e.target.value }))}
                    className="border-emerald-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="label-saldo" className="text-emerald-900">Saldo Total do Lote *</Label>
                  <Input
                    id="label-saldo"
                    type="number"
                    min="0"
                    placeholder="Ex: 50000"
                    value={almoxarifadoForm.saldo_caixa}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, saldo_caixa: e.target.value }))}
                    className="border-emerald-200"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="label-rua" className="text-emerald-900">Localização Rua (opcional)</Label>
                  <Input
                    id="label-rua"
                    placeholder="Ex: Rua A, Corredor 3"
                    value={almoxarifadoForm.localizacao_rua}
                    onChange={(e) => setAlmoxarifadoForm((f) => ({ ...f, localizacao_rua: e.target.value }))}
                    className="border-emerald-200"
                  />
                  <p className="text-xs text-emerald-600">Identifique em qual rua/corredor o item está no almoxarifado</p>
                </div>
              </div>
              <Button
                onClick={cadastrarLabelAlmoxarifado}
                disabled={almoxarifadoSaving || !almoxarifadoForm.descricao?.trim() || almoxarifadoForm.saldo_caixa === ""}
                className="bg-gradient-to-r from-emerald-600 to-amber-500 hover:from-emerald-700 hover:to-amber-600 text-white"
              >
                {almoxarifadoSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Package className="h-4 w-4 mr-2" />}
                Cadastrar Lote
              </Button>
              <p className="text-xs text-emerald-600">Depois use &quot;Ramificar&quot; no lote para criar etiquetas de caixa com parte do saldo.</p>

              <Separator className="bg-emerald-200" />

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

              <div>
                <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
                  <div className="flex gap-2">
                    <Button variant={abaAtiva === "lotes" ? "default" : "outline"} size="sm" onClick={() => setAbaAtiva("lotes")} className={abaAtiva === "lotes" ? "bg-emerald-600" : ""}>Lotes</Button>
                    <Button variant={abaAtiva === "caixas" ? "default" : "outline"} size="sm" onClick={() => setAbaAtiva("caixas")} className={abaAtiva === "caixas" ? "bg-emerald-600" : ""}>Caixas</Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="ordem-labels" className="text-xs text-emerald-700">Ordenar:</Label>
                    <Select value={ordemAlfabeticaLabels ? "alfa" : "data"} onValueChange={(v) => setOrdemAlfabeticaLabels(v === "alfa")}>
                      <SelectTrigger id="ordem-labels" className="h-8 w-[100px] text-xs border-emerald-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="alfa">Alfabética</SelectItem>
                        <SelectItem value="data">Data</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="ordem-labels" className="text-xs text-emerald-700">Ordenar:</Label>
                    <Select value={ordemAlfabeticaLabels ? "alfa" : "data"} onValueChange={(v) => setOrdemAlfabeticaLabels(v === "alfa")}>
                      <SelectTrigger id="ordem-labels" className="h-8 w-[120px] text-xs border-emerald-200">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="alfa">Alfabética</SelectItem>
                        <SelectItem value="data">Data</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {almoxarifadoLabelsLoading ? (
                  <div className="flex items-center gap-2 text-emerald-700 py-4">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Carregando...
                  </div>
                ) : (() => {
                  const filtrados = almoxarifadoLabels.filter((lb) => (lb.tipo || "lote") === (abaAtiva === "lotes" ? "lote" : "caixa"));
                  const ordenados = [...filtrados].sort((a, b) =>
                    ordemAlfabeticaLabels
                      ? (a.descricao || "").localeCompare(b.descricao || "", "pt-BR")
                      : new Date(b.created_at || 0) - new Date(a.created_at || 0)
                  );
                  if (ordenados.length === 0) return <p className="text-sm text-emerald-600 py-4">{abaAtiva === "lotes" ? "Nenhum lote cadastrado." : "Nenhuma caixa. Use Ramificar em um lote."}</p>;
                  return (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {ordenados.map((lb) => {
                        const isLote = (lb.tipo || "lote") === "lote";
                        return (
                          <div key={lb.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-emerald-200 bg-emerald-50/50">
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-emerald-900 truncate flex items-center gap-1">
                                {isLote ? <Package className="h-4 w-4 text-emerald-600" /> : <Box className="h-4 w-4 text-amber-600" />}
                                {lb.descricao}
                              </p>
                              <p className="text-sm text-emerald-700">Saldo: <span className="font-semibold">{lb.saldo_caixa}</span> • {lb.local_atual === "almoxarifado" ? "Almoxarifado" : "Linha"}{lb.localizacao_rua ? ` • Rua: ${lb.localizacao_rua}` : ""}</p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {isLote && lb.saldo_caixa > 0 && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-amber-400 text-amber-700"
                                  onClick={() => { setRamificarLote(lb); setRamificarQtd(""); }}
                                  title="Criar etiqueta de caixa"
                                >
                                  Ramificar
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                                onClick={() => imprimirEtiqueta(lb)}
                                disabled={almoxarifadoPrinting === lb.id}
                              >
                                {almoxarifadoPrinting === lb.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Printer className="h-4 w-4 mr-1" /> Imprimir</>}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-amber-300 text-amber-700 hover:bg-amber-50"
                                onClick={() => {
                                  const zpl = gerarZPL(lb);
                                  navigator.clipboard?.writeText(zpl);
                                  alert("ZPL copiado! Cole no Bloco de Notas e imprima na Zebra.");
                                }}
                                title="Copiar ZPL"
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-red-200 text-red-600 hover:bg-red-50"
                                onClick={() => deletarLabelAlmoxarifado(lb.id)}
                                disabled={almoxarifadoDeletando === lb.id}
                                title="Excluir"
                              >
                                {almoxarifadoDeletando === lb.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                <strong>Se Ctrl+P imprimir em branco:</strong> use o botão de copiar (ícone) ao lado de Imprimir para copiar o ZPL, cole no Bloco de Notas e imprima na Zebra ZT411.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
