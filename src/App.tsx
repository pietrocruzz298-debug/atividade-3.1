import { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Coins, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw,
  Info,
  Database,
  ArrowUpDown
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import { Cobrança, StatusCobrança } from './types';
import { formatarMoeda } from './utils';
import SupabaseSetupInfo from './components/SupabaseSetupInfo';
import CobrançaFormModal from './components/CobrançaFormModal';
import CobrançaCard from './components/CobrançaCard';

export default function App() {
  // Estados de dados
  const [cobrancas, setCobrancas] = useState<Cobrança[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estados de erro/status do Supabase
  const [hasTableError, setHasTableError] = useState(false);
  const [supabaseErrorMessage, setSupabaseErrorMessage] = useState('');
  
  // Estados de filtros/ordenização
  const [busca, setBusca] = useState('');
  const [ordenarPor, setOrdenarPor] = useState<'vencimento' | 'cliente' | 'valor'>('vencimento');
  const [ordemCrescente, setOrdemCrescente] = useState(true);

  // Estados dos modais de formulário
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cobrançaParaEditar, setCobrançaParaEditar] = useState<Cobrança | null>(null);
  const [colunaParaNovaCobrança, setColunaParaNovaCobrança] = useState<StatusCobrança>('Não iniciado');

  // Mensagens informativas/toasts temporários
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Monitorar alterações e salvar no localStorage como redundância/testabilidade local
  const salvarNoLocalStorage = (itens: Cobrança[]) => {
    localStorage.setItem('cobrancas_kanban', JSON.stringify(itens));
  };

  const mostrarToast = (texto: string, tipo: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text: texto, type: tipo });
    setTimeout(() => setToastMessage(null), 4000);
  };

  /**
   * Tenta carregar as cobranças do Supabase ou cai de volta para o LocalStorage
   */
  const carregarDados = async (exibirMensagemFeedback = false) => {
    setLoading(true);
    let dadosCarregados: Cobrança[] = [];
    let erroDetectado = false;

    if (isSupabaseConfigured && supabase) {
      try {
        // Primeiro fazemos um teste rápido para checar se a tabela existe
        const { error: testError } = await supabase.from('cobrancas').select('id').limit(1);
        
        if (testError) {
          // Erro de tabela inexistente no Postgres é frequentemente 42P01
          if (testError.code === '42P01' || testError.message.includes('relation "cobrancas" does not exist')) {
            setHasTableError(true);
            setSupabaseErrorMessage('A tabela "cobrancas" não existe no seu projeto Supabase.');
            erroDetectado = true;
          } else {
            setHasTableError(true);
            setSupabaseErrorMessage(testError.message);
            erroDetectado = true;
          }
        } else {
          // Se o teste passou, busca as cobranças reais
          const { data, error } = await supabase
            .from('cobrancas')
            .select('*')
            .order('created_at', { ascending: false });

          if (error) {
            throw error;
          }

          dadosCarregados = data || [];
          setHasTableError(false);
          setSupabaseErrorMessage('');
        }
      } catch (err: any) {
        console.error('Erro ao conectar ao Supabase:', err);
        setHasTableError(true);
        setSupabaseErrorMessage(err.message || 'Erro inesperado.');
        erroDetectado = true;
      }
    }

    // Se as credenciais do Supabase não estão configuradas, ou ocorreu um erro de conexão/tabela
    if (!isSupabaseConfigured || erroDetectado) {
      const localData = localStorage.getItem('cobrancas_kanban');
      if (localData) {
        try {
          dadosCarregados = JSON.parse(localData);
        } catch (e) {
          console.error('Erro ao decodificar dados locais:', e);
          dadosCarregados = [];
        }
      } else {
        // Começa vazio respeitando "não crie informações modelo"
        dadosCarregados = [];
      }
    }

    setCobrancas(dadosCarregados);
    setLoading(false);

    if (exibirMensagemFeedback) {
      if (isSupabaseConfigured && !erroDetectado) {
        mostrarToast('Dados recarregados do Supabase!', 'success');
      } else {
        mostrarToast('Carregado no modo Local offline.', 'info');
      }
    }
  };

  // Carrega os dados na inicialização
  useEffect(() => {
    carregarDados();
  }, []);

  /**
   * Salva ou atualiza uma cobrança
   */
  const handleSalvarCobrança = async (dados: Omit<Cobrança, 'id' | 'created_at'> & { id?: string }) => {
    let novasCobranças = [...cobrancas];
    const isEdicao = !!dados.id;

    if (isEdicao) {
      // Editar item
      const idAlvo = dados.id!;
      const itemExistente = cobrancas.find(c => c.id === idAlvo);
      if (!itemExistente) return;

      const itemAtualizado: Cobrança = {
        ...itemExistente,
        cliente: dados.cliente,
        valor: dados.valor,
        vencimento: dados.vencimento,
        descricao: dados.descricao,
        status: dados.status,
      };

      // Tenta persistir no Supabase se configurado e funcional
      if (isSupabaseConfigured && supabase && !hasTableError) {
        try {
          const { error } = await supabase
            .from('cobrancas')
            .update({
              cliente: itemAtualizado.cliente,
              valor: itemAtualizado.valor,
              vencimento: itemAtualizado.vencimento,
              descricao: itemAtualizado.descricao,
              status: itemAtualizado.status,
            })
            .eq('id', idAlvo);

          if (error) throw error;
          mostrarToast('Cobrança atualizada no Supabase!');
        } catch (err: any) {
          console.error('Erro ao atualizar no Supabase, caindo de volta para o Local:', err);
          mostrarToast('Salvo localmente (erro de sincronização na nuvem).', 'error');
        }
      } else {
        mostrarToast('Cobrança atualizada localmente.');
      }

      novasCobranças = novasCobranças.map(c => c.id === idAlvo ? itemAtualizado : c);

    } else {
      // Criar novo item
      const novoItem: Cobrança = {
        id: crypto.randomUUID(), // Oferece UUID seguro e estável
        cliente: dados.cliente,
        valor: dados.valor,
        vencimento: dados.vencimento,
        descricao: dados.descricao,
        status: dados.status,
        created_at: new Date().toISOString(),
      };

      // Tenta persistir no Supabase se configurado e funcional
      if (isSupabaseConfigured && supabase && !hasTableError) {
        try {
          const { error } = await supabase
            .from('cobrancas')
            .insert([
              {
                id: novoItem.id,
                cliente: novoItem.cliente,
                valor: novoItem.valor,
                vencimento: novoItem.vencimento,
                descricao: novoItem.descricao,
                status: novoItem.status,
                created_at: novoItem.created_at,
              }
            ]);

          if (error) throw error;
          mostrarToast('Nova cobrança adicionada ao Supabase!');
        } catch (err: any) {
          console.error('Erro ao inserir no Supabase, armazenando apenas localmente:', err);
          mostrarToast('Criado localmente (erro ao salvar na nuvem).', 'error');
        }
      } else {
        mostrarToast('Cobrança criada localmente com sucesso!');
      }

      novasCobranças = [novoItem, ...novasCobranças];
    }

    setCobrancas(novasCobranças);
    salvarNoLocalStorage(novasCobranças);
  };

  /**
   * Move uma cobrança para um novo status na esteira
   */
  const handleMoverCobrança = async (id: string, novoStatus: StatusCobrança) => {
    let novasCobranças = [...cobrancas];
    const itemExistente = novasCobranças.find(c => c.id === id);
    if (!itemExistente) return;

    const itemAtualizado = { ...itemExistente, status: novoStatus };
    novasCobranças = novasCobranças.map(c => c.id === id ? itemAtualizado : c);
    
    setCobrancas(novasCobranças);
    salvarNoLocalStorage(novasCobranças);

    // Persistir no Supabase
    if (isSupabaseConfigured && supabase && !hasTableError) {
      try {
        const { error } = await supabase
          .from('cobrancas')
          .update({ status: novoStatus })
          .eq('id', id);

        if (error) throw error;
        mostrarToast(`Movido para "${novoStatus}"`);
      } catch (err) {
        console.error('Erro ao mover no Supabase:', err);
        mostrarToast('Status alterado localmente (erro ao sincronizar na nuvem)', 'info');
      }
    } else {
      mostrarToast(`Movido para "${novoStatus}"`);
    }
  };

  /**
   * Exclui uma cobrança
   */
  const handleExcluirCobrança = async (id: string) => {
    if (!window.confirm('Tem certeza de que deseja excluir esta cobrança?')) {
      return;
    }

    const novasCobranças = cobrancas.filter(c => c.id !== id);
    setCobrancas(novasCobranças);
    salvarNoLocalStorage(novasCobranças);

    // Deleta no Supabase
    if (isSupabaseConfigured && supabase && !hasTableError) {
      try {
        const { error } = await supabase
          .from('cobrancas')
          .delete()
          .eq('id', id);

        if (error) throw error;
        mostrarToast('Cobrança excluída da nuvem.');
      } catch (err) {
        console.error('Erro ao excluir do Supabase:', err);
        mostrarToast('Excluído do armazenamento local.', 'info');
      }
    } else {
      mostrarToast('Cobrança excluída do armazenamento local.');
    }
  };

  // Abre formulário para nova cobrança
  const abrirNovaCobrança = (status: StatusCobrança = 'Não iniciado') => {
    setCobrançaParaEditar(null);
    setColunaParaNovaCobrança(status);
    setIsModalOpen(true);
  };

  // Abre formulário para edição de cobrança existente
  const abrirEditarCobrança = (cobrança: Cobrança) => {
    setCobrançaParaEditar(cobrança);
    setIsModalOpen(true);
  };

  // Cálculos de Totais Gerais e Financeiros por status
  const somarPorStatus = (status: StatusCobrança) => {
    return cobrancas
      .filter(c => c.status === status)
      .reduce((acc, c) => acc + c.valor, 0);
  };

  const totalGeral = cobrancas.reduce((acc, c) => acc + c.valor, 0);
  const totalNaoIniciado = somarPorStatus('Não iniciado');
  const totalEmAndamento = somarPorStatus('Em Andamento');
  const totalFinalizado = somarPorStatus('Finalizado');

  // Filtra e ordena as cobranças para cada coluna
  const processarCobrançasColuna = (status: StatusCobrança) => {
    return cobrancas
      .filter(item => item.status === status)
      .filter(item => {
        if (!busca.trim()) return true;
        const termo = busca.toLowerCase();
        return (
          item.cliente.toLowerCase().includes(termo) ||
          (item.descricao && item.descricao.toLowerCase().includes(termo))
        );
      })
      .sort((a, b) => {
        let comparacao = 0;
        if (ordenarPor === 'cliente') {
          comparacao = a.cliente.localeCompare(b.cliente);
        } else if (ordenarPor === 'valor') {
          comparacao = a.valor - b.valor;
        } else {
          // Vencimento (data)
          comparacao = a.vencimento.localeCompare(b.vencimento);
        }
        return ordemCrescente ? comparacao : -comparacao;
      });
  };

  const itensNaoIniciado = processarCobrançasColuna('Não iniciado');
  const itensEmAndamento = processarCobrançasColuna('Em Andamento');
  const itensFinalizado = processarCobrançasColuna('Finalizado');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-12 antialiased">
      
      {/* Toast flutuante */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 animate-fade-in">
          <div className={`px-4 py-3 rounded-lg shadow-lg text-white text-xs font-semibold flex items-center gap-2 border ${
            toastMessage.type === 'success' 
              ? 'bg-emerald-600 border-emerald-500' 
              : toastMessage.type === 'error'
              ? 'bg-red-600 border-red-500'
              : 'bg-indigo-600 border-indigo-500'
          }`}>
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Header da Página */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          
          {/* Logo e Titulação */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-black shadow-xs shadow-indigo-600/30">
              $BC
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-tight">
                Sistema de Cobranças
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Quadro de faturamento interativo & Kanban de recebimentos
              </p>
            </div>
          </div>

          {/* Ações Rápidas de topo */}
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => carregarDados(true)}
              title="Recarregar dados"
              disabled={loading}
              className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/10 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => abrirNovaCobrança('Não iniciado')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/30 shadow-xs shadow-indigo-600/20 active:scale-98"
            >
              <Plus className="h-4 w-4" />
              Adicionar Cobrança
            </button>
          </div>

        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* Banner de instrução e conexão com Supabase */}
        <SupabaseSetupInfo 
          isConfigured={isSupabaseConfigured} 
          hasConnectionError={hasTableError}
          errorMessage={supabaseErrorMessage}
        />

        {/* Dashboard de KPIs (Soma dos Valores) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          
          {/* Total Geral de todas as cobranças */}
          <div className="bg-white rounded-xl shadow-2xs border border-slate-150 p-4 relative overflow-hidden">
            <div className="absolute right-3 top-3 p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Coins className="h-4 w-4" />
            </div>
            <p className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Volume Total
            </p>
            <p className="text-sm sm:text-lg md:text-xl font-bold text-slate-900 mt-1 leading-none">
              {formatarMoeda(totalGeral)}
            </p>
            <p className="text-[10px] text-slate-500 mt-2">
              {cobrancas.length} {cobrancas.length === 1 ? 'cobrança cadastrada' : 'cobranças cadastradas'}
            </p>
          </div>

          {/* Total Não Iniciado */}
          <div className="bg-white rounded-xl shadow-2xs border border-slate-150 p-4 relative overflow-hidden">
            <div className="absolute right-3 top-3 p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Clock className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="text-[10px] sm:text-xs font-semibold text-indigo-500 uppercase tracking-wider">
              Não Iniciado
            </p>
            <p className="text-sm sm:text-lg md:text-xl font-bold text-slate-900 mt-1 leading-none">
              {formatarMoeda(totalNaoIniciado)}
            </p>
            <p className="text-[10px] text-slate-500 mt-2">
              Aguardando início de processamento
            </p>
          </div>

          {/* Total Em Andamento */}
          <div className="bg-white rounded-xl shadow-2xs border border-slate-150 p-4 relative overflow-hidden">
            <div className="absolute right-3 top-3 p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-amber-500 animate-pulse" />
            </div>
            <p className="text-[10px] sm:text-xs font-semibold text-amber-600 uppercase tracking-wider">
              Em Andamento
            </p>
            <p className="text-sm sm:text-lg md:text-xl font-bold text-slate-900 mt-1 leading-none">
              {formatarMoeda(totalEmAndamento)}
            </p>
            <p className="text-[10px] text-slate-500 mt-2">
              Boletos emitidos / Faturamento ativo
            </p>
          </div>

          {/* Total Finalizado */}
          <div className="bg-white rounded-xl shadow-2xs border border-slate-150 p-4 relative overflow-hidden">
            <div className="absolute right-3 top-3 p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="text-[10px] sm:text-xs font-semibold text-emerald-600 uppercase tracking-wider">
              Finalizado / Pago
            </p>
            <p className="text-sm sm:text-lg md:text-xl font-bold text-slate-900 mt-1 leading-none">
              {formatarMoeda(totalFinalizado)}
            </p>
            <p className="text-[10px] text-slate-500 mt-2">
              Receitas liquidadas na conta
            </p>
          </div>

        </div>

        {/* Filtros de Busca e Ordenação */}
        <section className="bg-white rounded-xl border border-slate-150 p-4 mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-3xs">
          
          {/* Caixa de Busca */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </span>
            <input
              type="text"
              placeholder="Buscar cobrança por nome do cliente ou descrição..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-colors"
            />
          </div>

          {/* Controles de Ordenação */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold uppercase tracking-wider">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Ordenar por:
            </div>
            
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50/50 p-0.5">
              <button
                onClick={() => setOrdenarPor('vencimento')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  ordenarPor === 'vencimento'
                    ? 'bg-white text-slate-800 shadow-3xs border border-slate-100'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Vencimento
              </button>
              <button
                onClick={() => setOrdenarPor('cliente')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  ordenarPor === 'cliente'
                    ? 'bg-white text-slate-800 shadow-3xs border border-slate-100'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Cliente
              </button>
              <button
                onClick={() => setOrdenarPor('valor')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  ordenarPor === 'valor'
                    ? 'bg-white text-slate-800 shadow-3xs border border-slate-100'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Valor
              </button>
            </div>

            {/* Alternar direção Crescente/Decrescente */}
            <button
              onClick={() => setOrdemCrescente(!ordemCrescente)}
              title={ordemCrescente ? 'Ordem Crescente' : 'Ordem Decrescente'}
              className="inline-flex items-center gap-1 p-2 border border-slate-200 hover:bg-slate-50 bg-white rounded-lg text-slate-600 transition-colors focus:outline-none"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span className="text-xs font-medium px-0.5">
                {ordemCrescente ? 'Asc' : 'Desc'}
              </span>
            </button>
          </div>

        </section>

        {/* Quadro Kanban de Cobranças */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-150 shadow-3xs">
            <RefreshCw className="h-10 w-10 text-indigo-500 animate-spin mb-4" />
            <p className="text-sm font-semibold text-slate-600">Carregando quadro de cobranças...</p>
            <p className="text-xs text-slate-400 mt-1">Isso pode levar alguns segundos dependendo de sua rede.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            
            {/* Coluna 1: Não Iniciado */}
            <div className="bg-slate-100/80 rounded-2xl border border-slate-200/60 p-4 transition-all flex flex-col min-h-[450px]">
              {/* Header Coluna */}
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200/60">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-indigo-500"></div>
                  <h2 className="font-bold text-slate-800 text-sm md:text-base">
                    Não Iniciado
                  </h2>
                  <span className="bg-indigo-100 text-indigo-800 text-xs font-extrabold px-2 py-0.5 rounded-full">
                    {itensNaoIniciado.length}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-500">
                  {formatarMoeda(totalNaoIniciado)}
                </div>
              </div>

              {/* Lista de Cards */}
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
                {itensNaoIniciado.length > 0 ? (
                  itensNaoIniciado.map(cobrança => (
                    <CobrançaCard
                      key={cobrança.id}
                      cobrança={cobrança}
                      onEdit={abrirEditarCobrança}
                      onDelete={handleExcluirCobrança}
                      onMove={handleMoverCobrança}
                    />
                  ))
                ) : (
                  <div className="h-32 rounded-xl border border-dashed border-slate-350 flex flex-col items-center justify-center p-4 text-center">
                    <p className="text-xs font-semibold text-slate-400 leading-normal">
                      Nenhuma cobrança nesta etapa
                    </p>
                    <button
                      onClick={() => abrirNovaCobrança('Não iniciado')}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 mt-1.5 underline"
                    >
                      Criar cobrança aqui
                    </button>
                  </div>
                )}
              </div>

              {/* Botão de rodapé para adicionar */}
              <button
                onClick={() => abrirNovaCobrança('Não iniciado')}
                className="w-full mt-4 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-indigo-200 bg-white hover:bg-slate-50 text-xs font-bold text-indigo-600 transition-all shadow-xs focus:outline-none"
              >
                <Plus className="h-4 w-4" />
                Adicionar em Não Iniciado
              </button>
            </div>

            {/* Coluna 2: Em Andamento */}
            <div className="bg-slate-100/80 rounded-2xl border border-slate-200/60 p-4 transition-all flex flex-col min-h-[450px]">
              {/* Header Coluna */}
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200/60">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-amber-500"></div>
                  <h2 className="font-bold text-slate-800 text-sm md:text-base">
                    Em Andamento
                  </h2>
                  <span className="bg-amber-100 text-amber-800 text-xs font-extrabold px-2 py-0.5 rounded-full">
                    {itensEmAndamento.length}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-500">
                  {formatarMoeda(totalEmAndamento)}
                </div>
              </div>

              {/* Lista de Cards */}
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
                {itensEmAndamento.length > 0 ? (
                  itensEmAndamento.map(cobrança => (
                    <CobrançaCard
                      key={cobrança.id}
                      cobrança={cobrança}
                      onEdit={abrirEditarCobrança}
                      onDelete={handleExcluirCobrança}
                      onMove={handleMoverCobrança}
                    />
                  ))
                ) : (
                  <div className="h-32 rounded-xl border border-dashed border-slate-350 flex flex-col items-center justify-center p-4 text-center">
                    <p className="text-xs font-semibold text-slate-400 leading-normal">
                      Sem cobranças em andamento
                    </p>
                    <button
                      onClick={() => abrirNovaCobrança('Em Andamento')}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 mt-1.5 underline"
                    >
                      Criar cobrança aqui
                    </button>
                  </div>
                )}
              </div>

              {/* Botão de rodapé para adicionar */}
              <button
                onClick={() => abrirNovaCobrança('Em Andamento')}
                className="w-full mt-4 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-amber-200 bg-white hover:bg-slate-50 text-xs font-bold text-amber-700 transition-all shadow-xs focus:outline-none"
              >
                <Plus className="h-4 w-4" />
                Adicionar em Em Andamento
              </button>
            </div>

            {/* Coluna 3: Finalizado */}
            <div className="bg-slate-100/80 rounded-2xl border border-slate-200/60 p-4 transition-all flex flex-col min-h-[450px]">
              {/* Header Coluna */}
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200/60">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
                  <h2 className="font-bold text-slate-800 text-sm md:text-base">
                    Finalizado
                  </h2>
                  <span className="bg-emerald-100 text-emerald-800 text-xs font-extrabold px-2 py-0.5 rounded-full">
                    {itensFinalizado.length}
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-500">
                  {formatarMoeda(totalFinalizado)}
                </div>
              </div>

              {/* Lista de Cards */}
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
                {itensFinalizado.length > 0 ? (
                  itensFinalizado.map(cobrança => (
                    <CobrançaCard
                      key={cobrança.id}
                      cobrança={cobrança}
                      onEdit={abrirEditarCobrança}
                      onDelete={handleExcluirCobrança}
                      onMove={handleMoverCobrança}
                    />
                  ))
                ) : (
                  <div className="h-32 rounded-xl border border-dashed border-slate-350 flex flex-col items-center justify-center p-4 text-center">
                    <p className="text-xs font-semibold text-slate-400 leading-normal">
                      Nenhuma cobrança finalizada
                    </p>
                    <button
                      onClick={() => abrirNovaCobrança('Finalizado')}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 mt-1.5 underline"
                    >
                      Criar cobrança aqui
                    </button>
                  </div>
                )}
              </div>

              {/* Botão de rodapé para adicionar */}
              <button
                onClick={() => abrirNovaCobrança('Finalizado')}
                className="w-full mt-4 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-emerald-200 bg-white hover:bg-slate-50 text-xs font-bold text-emerald-700 transition-all shadow-xs focus:outline-none"
              >
                <Plus className="h-4 w-4" />
                Adicionar em Finalizado
              </button>
            </div>

          </div>
        )}

        {/* Banner de Ajuda caso não existam tarefas cadastradas no Geral */}
        {!loading && cobrancas.length === 0 && (
          <div className="mt-8 bg-indigo-50/50 rounded-2xl border border-indigo-100 p-8 text-center max-w-xl mx-auto">
            <h3 className="font-semibold text-indigo-900 text-sm md:text-base">
              Nenhuma cobrança no quadro ainda
            </h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              O sistema está pronto e limpo, sem informações de teste. 
              Use o botão <strong>"Adicionar Cobrança"</strong> ou clique nos botões das colunas do Kanban 
              para começar a cadastrar seus recebimentos manualmente.
            </p>
          </div>
        )}

      </main>

      {/* Formulário Modal para Adição / Edição */}
      <CobrançaFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSalvarCobrança}
        cobrançaParaEditar={cobrançaParaEditar}
        defaultStatus={colunaParaNovaCobrança}
      />

    </div>
  );
}
