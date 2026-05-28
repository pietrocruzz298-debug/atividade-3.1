import { useState } from 'react';
import { Clipboard, Check, Info, Database, ClipboardList } from 'lucide-react';
import { copiarParaAreaDeTransferencia } from '../utils';

interface SupabaseSetupInfoProps {
  isConfigured: boolean;
  hasConnectionError: boolean;
  errorMessage?: string;
}

export default function SupabaseSetupInfo({
  isConfigured,
  hasConnectionError,
  errorMessage,
}: SupabaseSetupInfoProps) {
  const [copied, setCopied] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const sqlQuery = `-- 1. Crie a tabela de cobranças
create table cobrancas (
  id uuid default gen_random_uuid() primary key,
  cliente text not null,
  valor numeric not null,
  vencimento date not null,
  descricao text,
  status text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Habilite o Row Level Security (RLS)
alter table cobrancas enable row level security;

-- 3. Crie uma política para permitir acesso público de leitura/escrita para este App let
create policy "Permitir acesso total de leitura e escrita" 
on cobrancas for all 
using (true) 
with check (true);`;

  const handleCopy = async () => {
    const success = await copiarParaAreaDeTransferencia(sqlQuery);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-xs border border-slate-100 p-5 mb-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg mt-0.5">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-sm md:text-base flex items-center gap-2">
              Conexão com o Supabase
              {isConfigured && !hasConnectionError ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                  Conectado e Pronto
                </span>
              ) : isConfigured && hasConnectionError ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800">
                  ⚠️ Erro de Tabela
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                  Modo Local / Offline
                </span>
              )}
            </h3>
            <p className="text-xs md:text-sm text-slate-500 mt-1">
              {isConfigured && !hasConnectionError
                ? "Os dados criados neste Kanban estão sendo salvos e sincronizados diretamente em seu banco de dados Supabase na nuvem."
                : isConfigured && hasConnectionError
                ? `Conexão autenticada no Supabase, mas a tabela 'cobrancas' não foi localizada ou ocorreu erro: "${errorMessage}". Execute o SQL abaixo no editor do Supabase.`
                : "Sistema operando no navegador. Para persistência na nuvem, adicione as chaves Supabase no painel de Secrets ou no arquivo .env."}
            </p>
          </div>
        </div>

        <div>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors focus:outline-none"
          >
            <Info className="h-4 w-4" />
            {isOpen ? 'Esconder Instruções SQL' : 'Ver Instruções de Configuração SQL'}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="mt-5 pt-5 border-t border-slate-100 space-y-4 animate-fade-in">
          <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
            <h4 className="font-semibold text-slate-700 text-xs uppercase tracking-wider mb-2 flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-indigo-500" />
              Como configurar o seu Banco de Dados Supabase:
            </h4>
            <ol className="list-decimal list-inside text-xs text-slate-600 space-y-2 mt-1">
              <li>Acesse o seu painel do <strong>Supabase</strong> (https://supabase.com).</li>
              <li>Crie um novo projeto ou selecione um existente.</li>
              <li>Vá para a seção de <strong>SQL Editor</strong> no menu lateral esquerdo.</li>
              <li>Clique em <strong>New Query</strong>, cole o script abaixo, e pressione <strong>Run</strong>.</li>
              <li>Adicione as chaves <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no seu arquivo <code>.env</code> ou use as variáveis de ambiente fornecidas pelo painel de segredos do AI Studio.</li>
            </ol>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600">Script SQL Schema</span>
              <button
                onClick={handleCopy}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-all ${
                  copied
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Clipboard className="h-3.5 w-3.5" />
                    Copiar SQL
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 bg-slate-900 text-slate-200 rounded-lg overflow-x-auto text-[11px] font-mono leading-relaxed border border-slate-800">
              <code>{sqlQuery}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
