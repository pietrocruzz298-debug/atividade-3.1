import { useState, useEffect, FormEvent } from 'react';
import { X, Save, Plus } from 'lucide-react';
import { Cobrança, StatusCobrança } from '../types';

interface CobrançaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (cobrança: Omit<Cobrança, 'id' | 'created_at'> & { id?: string }) => void;
  cobrançaParaEditar?: Cobrança | null;
  defaultStatus?: StatusCobrança;
}

export default function CobrançaFormModal({
  isOpen,
  onClose,
  onSave,
  cobrançaParaEditar,
  defaultStatus = 'Não iniciado',
}: CobrançaFormModalProps) {
  const [cliente, setCliente] = useState('');
  const [valorStr, setValorStr] = useState('');
  const [vencimento, setVencimento] = useState('');
  const [descricao, setDescricao] = useState('');
  const [status, setStatus] = useState<StatusCobrança>('Não iniciado');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Carrega os dados se for edição
  useEffect(() => {
    if (cobrançaParaEditar) {
      setCliente(cobrançaParaEditar.cliente);
      setValorStr(cobrançaParaEditar.valor.toString());
      setVencimento(cobrançaParaEditar.vencimento);
      setDescricao(cobrançaParaEditar.descricao || '');
      setStatus(cobrançaParaEditar.status);
    } else {
      // Reseta para nova cobrança
      setCliente('');
      setValorStr('');
      const hoje = new Date().toISOString().split('T')[0];
      setVencimento(hoje);
      setDescricao('');
      setStatus(defaultStatus);
    }
    setErrors({});
  }, [cobrançaParaEditar, isOpen, defaultStatus]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!cliente.trim()) {
      newErrors.cliente = 'O nome do cliente é obrigatório.';
    }

    const valor = parseFloat(valorStr);
    if (!valorStr || isNaN(valor) || valor <= 0) {
      newErrors.valor = 'Informe um valor válido e maior que zero (ex: 1500.50).';
    }

    if (!vencimento) {
      newErrors.vencimento = 'A data de vencimento é obrigatória.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave({
      id: cobrançaParaEditar?.id,
      cliente: cliente.trim(),
      valor,
      vencimento,
      descricao: descricao.trim(),
      status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
        <div className="relative transform overflow-hidden rounded-2xl bg-white text-left shadow-2xl transition-all sm:my-8 sm:w-full sm:max-w-lg border border-slate-100">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50">
            <h3 className="text-base font-semibold leading-6 text-slate-800 flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-600" />
              {cobrançaParaEditar ? 'Editar Cobrança' : 'Nova Cobrança'}
            </h3>
            <button
              onClick={onClose}
              className="rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors focus:outline-none"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="bg-white px-6 py-6 space-y-4">
              
              {/* Cliente */}
              <div>
                <label htmlFor="cliente" className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Cliente <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="cliente"
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  placeholder="Nome completo do sacado / cliente"
                  className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-800 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                    errors.cliente ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-indigo-500'
                  }`}
                />
                {errors.cliente && (
                  <p className="mt-1 text-xs text-red-500">{errors.cliente}</p>
                )}
              </div>

              {/* Grid Valor e Vencimento */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Valor */}
                <div>
                  <label htmlFor="valor" className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                    Valor (R$) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-sm text-slate-400 font-medium">
                      R$
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      id="valor"
                      value={valorStr}
                      onChange={(e) => setValorStr(e.target.value)}
                      placeholder="1500,00"
                      className={`w-full rounded-lg border pl-9 pr-3 py-2 text-sm text-slate-800 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                        errors.valor ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-indigo-500'
                      }`}
                    />
                  </div>
                  {errors.valor && (
                    <p className="mt-1 text-xs text-red-500">{errors.valor}</p>
                  )}
                </div>

                {/* Vencimento */}
                <div>
                  <label htmlFor="vencimento" className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                    Data de Vencimento <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    id="vencimento"
                    value={vencimento}
                    onChange={(e) => setVencimento(e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-800 placeholder-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      errors.vencimento ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-indigo-500'
                    }`}
                  />
                  {errors.vencimento && (
                    <p className="mt-1 text-xs text-red-500">{errors.vencimento}</p>
                  )}
                </div>
              </div>

              {/* Status */}
              <div>
                <label htmlFor="status" className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Status Inicial
                </label>
                <select
                  id="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as StatusCobrança)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 bg-white transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="Não iniciado">Não iniciado</option>
                  <option value="Em Andamento">Em Andamento</option>
                  <option value="Finalizado">Finalizado</option>
                </select>
              </div>

              {/* Descrição */}
              <div>
                <label htmlFor="descricao" className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Descrição (Opcional)
                </label>
                <textarea
                  id="descricao"
                  rows={3}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Observações do faturamento, link da fatura, notas sobre o cliente..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
                />
              </div>

            </div>

            {/* Footer */}
            <div className="bg-slate-50 px-6 py-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto inline-flex justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 transition-colors focus:outline-none"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex justify-center items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 transition-colors focus:outline-none active:scale-98"
              >
                <Save className="h-4 w-4" />
                {cobrançaParaEditar ? 'Salvar Alterações' : 'Criar Cobrança'}
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
}
