import { Calendar, Trash2, Edit, ChevronLeft, ChevronRight, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { Cobrança, StatusCobrança } from '../types';
import { formatarMoeda, formatarData, estaVencido } from '../utils';

interface CobrançaCardProps {
  key?: string;
  cobrança: Cobrança;
  onEdit: (cobrança: Cobrança) => void;
  onDelete: (id: string) => void | Promise<void>;
  onMove: (id: string, novoStatus: StatusCobrança) => void | Promise<void>;
}

export default function CobrançaCard({
  cobrança,
  onEdit,
  onDelete,
  onMove,
}: CobrançaCardProps) {
  const isOverdue = estaVencido(cobrança.vencimento) && cobrança.status !== 'Finalizado';

  // Configurações visuais específicas de cada status de coluna
  const statusConfig = {
    'Não iniciado': {
      bg: 'border-l-indigo-500',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-100',
      icon: <Clock className="h-3.5 w-3.5 text-indigo-500" />
    },
    'Em Andamento': {
      bg: 'border-l-amber-500',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-100',
      icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
    },
    'Finalizado': {
      bg: 'border-l-emerald-500',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
    },
  };

  const currentConfig = statusConfig[cobrança.status];

  // Identifica status anterior/posterior para botões rápidos de movimentação
  const statusOrdem: StatusCobrança[] = ['Não iniciado', 'Em Andamento', 'Finalizado'];
  const indiceAtual = statusOrdem.indexOf(cobrança.status);
  
  const statusAnterior = indiceAtual > 0 ? statusOrdem[indiceAtual - 1] : null;
  const statusProximo = indiceAtual < statusOrdem.length - 1 ? statusOrdem[indiceAtual + 1] : null;

  return (
    <div className={`p-4 bg-white rounded-xl shadow-xs border border-slate-150 border-l-4 ${currentConfig.bg} hover:shadow-md transition-all duration-200 group flex flex-col justify-between`}>
      <div>
        {/* Cabeçalho do Card */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <span className="font-semibold text-slate-800 tracking-tight leading-snug break-words flex-1 pr-1">
            {cobrança.cliente}
          </span>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(cobrança)}
              title="Editar cobrança"
              className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
            >
              <Edit className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => onDelete(cobrança.id)}
              title="Excluir cobrança"
              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Descrição curta */}
        {cobrança.descricao && (
          <p className="text-xs text-slate-500 mb-3 line-clamp-2 break-words leading-relaxed">
            {cobrança.descricao}
          </p>
        )}

        {/* Informações Financeiras */}
        <div className="text-sm font-bold text-slate-950 mb-3 flex items-baseline gap-1">
          {formatarMoeda(cobrança.valor)}
        </div>
      </div>

      {/* Meta e Ações */}
      <div className="mt-auto pt-3 border-t border-slate-100 flex flex-col gap-2.5">
        
        {/* Data de Vencimento com alerta se vencido */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span className={isOverdue ? "text-red-600 font-semibold" : "text-slate-500"}>
              Venc: {formatarData(cobrança.vencimento)}
            </span>
          </div>

          {isOverdue && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-red-105 text-red-700 animate-pulse border border-red-200">
              Vencida
            </span>
          )}
        </div>

        {/* Botões rápidos para Mover na Esteira */}
        <div className="flex items-center justify-between gap-1 mt-1 bg-slate-50/70 p-1 rounded-lg">
          {statusAnterior ? (
            <button
              onClick={() => onMove(cobrança.id, statusAnterior)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-indigo-600 hover:bg-white rounded-md border border-transparent hover:border-slate-200 transition-all focus:outline-none"
              title={`Mover para ${statusAnterior}`}
            >
              <ChevronLeft className="h-3 w-3" />
              Retornar
            </button>
          ) : (
            <div className="flex-1 py-1" /> // Espaçador caso não tenha anterior
          )}

          <div className="text-[10px] text-slate-400 font-medium select-none px-1">
            •
          </div>

          {statusProximo ? (
            <button
              onClick={() => onMove(cobrança.id, statusProximo)}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:text-indigo-600 hover:bg-white rounded-md border border-transparent hover:border-slate-200 transition-all focus:outline-none"
              title={`Mover para ${statusProximo}`}
            >
              Avançar
              <ChevronRight className="h-3 w-3" />
            </button>
          ) : (
            <div className="flex-1 py-1" /> // Espaçador caso não tenha posterior
          )}
        </div>

      </div>
    </div>
  );
}
