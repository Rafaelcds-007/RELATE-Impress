/**
 * Agrupa por data (YYYY-MM-DD no fuso local) e linha.
 * Retorna Map de "data|linha" -> array de registros ordenados por created_at desc (mais novo primeiro).
 */
function agruparPorDataELinha(registros) {
  const grupos = new Map();
  for (const r of registros) {
    const d = new Date(r.created_at);
    const dataKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const chave = `${dataKey}|${r.linha}`;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(r);
  }
  return grupos;
}

/**
 * Remove PDFs duplicados: mesma data + mesma linha.
 * Mantém apenas o mais recente, apaga os demais (não vai para backup).
 */
export async function removerPDFsDuplicadosAntigos(supabase, linha, PDF_BUCKET = "relatorios-pdf") {
  if (!supabase) return;

  const { data: todos, error: fetchError } = await supabase
    .from("relatorios")
    .select("id, caminho, created_at, linha")
    .eq("linha", linha)
    .or("backup.is.null,backup.eq.false")
    .order("created_at", { ascending: false });

  if (fetchError || !todos || todos.length <= 1) return;

  const grupos = agruparPorDataELinha(todos);

  for (const [, regs] of grupos) {
    if (regs.length <= 1) continue;
    regs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    for (let i = 1; i < regs.length; i++) {
      const r = regs[i];
      await supabase.from("relatorios").delete().eq("id", r.id);
      await supabase.storage.from(PDF_BUCKET).remove([r.caminho]);
    }
  }
}

/**
 * Move PDFs de meses anteriores para backup.
 * Roda quando é dia 2 ou posterior: move para backup PDFs que não são do mês atual.
 */
export async function removerPDFsMesesAnteriores(supabase, PDF_BUCKET = "relatorios-pdf") {
  if (!supabase) return;

  const hoje = new Date();
  if (hoje.getDate() < 2) return;

  const mesAtual = hoje.getMonth();
  const anoAtual = hoje.getFullYear();

  const { data: todos, error: fetchError } = await supabase
    .from("relatorios")
    .select("id, caminho, created_at")
    .or("backup.is.null,backup.eq.false")
    .order("created_at", { ascending: false });

  if (fetchError || !todos || todos.length === 0) return;

  const paraBackup = todos.filter((r) => {
    const d = new Date(r.created_at);
    const ano = d.getFullYear();
    const mes = d.getMonth();
    return ano < anoAtual || (ano === anoAtual && mes < mesAtual);
  });

  for (const r of paraBackup) {
    await supabase.from("relatorios").update({ backup: true }).eq("id", r.id);
  }
}

/**
 * Remove PDFs duplicados para TODAS as linhas.
 * Mantém apenas o mais recente (mesmo dia/mês/ano), apaga os demais.
 */
export async function removerPDFsDuplicadosTodasLinhas(supabase, PDF_BUCKET = "relatorios-pdf") {
  if (!supabase) return;

  const { data: todos, error: fetchError } = await supabase
    .from("relatorios")
    .select("id, caminho, created_at, linha")
    .or("backup.is.null,backup.eq.false")
    .order("created_at", { ascending: false });

  if (fetchError || !todos || todos.length <= 1) return;

  const grupos = agruparPorDataELinha(todos);

  for (const [, regs] of grupos) {
    if (regs.length <= 1) continue;
    regs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    for (let i = 1; i < regs.length; i++) {
      const r = regs[i];
      await supabase.from("relatorios").delete().eq("id", r.id);
      await supabase.storage.from(PDF_BUCKET).remove([r.caminho]);
    }
  }
}
