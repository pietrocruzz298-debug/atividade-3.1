/**
 * Formata um valor numérico para a moeda brasileira (BRL).
 */
export function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(valor);
}

/**
 * Formata uma string de data YYYY-MM-DD para DD/MM/YYYY.
 */
export function formatarData(dataStr: string): string {
  if (!dataStr) return '';
  const partes = dataStr.split('-');
  if (partes.length !== 3) return dataStr;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

/**
 * Verifica se uma data de vencimento (YYYY-MM-DD) já passou da data de hoje.
 */
export function estaVencido(dataVencimentoStr: string): boolean {
  if (!dataVencimentoStr) return false;
  
  // Pegamos apenas a parte da data de hoje no formato local (ou UTC comparável)
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  
  const [ano, mes, dia] = dataVencimentoStr.split('-').map(Number);
  const vencimento = new Date(ano, mes - 1, dia);
  vencimento.setHours(0, 0, 0, 0);
  
  return vencimento < hoje;
}

/**
 * Copia texto para a área de transferência do usuário de forma segura.
 */
export async function copiarParaAreaDeTransferencia(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch (err) {
    console.error('Falha ao copiar texto:', err);
    return false;
  }
}
