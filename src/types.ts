export type StatusCobrança = 'Não iniciado' | 'Em Andamento' | 'Finalizado';

export interface Cobrança {
  id: string;
  cliente: string;
  valor: number;
  vencimento: string; // formato YYYY-MM-DD
  descricao: string;
  status: StatusCobrança;
  created_at: string;
}
