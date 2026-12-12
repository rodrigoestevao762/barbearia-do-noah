import { Settings, Sparkles, Bell } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md">
        <h2 className="text-3xl font-serif text-white mb-8 flex items-center gap-3">
          <Settings className="text-amber-400" /> Ajustes da Unidade Matriz • Pedro Figueira
        </h2>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-xl font-medium text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#DFBA73]" /> Serviços & Regras de Comissão
            </h3>
            <p className="text-gray-300 text-sm">
              Tabela completa de serviços da Pedro Figueira Barbearia (Unidade Matriz) com repasse oficial:
              <strong className="text-white"> 48% barbeiro / 52% casa</strong> nos serviços gerais e{" "}
              <strong className="text-[#F5D799]">40% barbeiro / 60% casa</strong> em coloração e química (luzes, selagem, relaxamento, descoloração).
            </p>
            <button className="px-6 py-3 bg-white/10 text-white rounded-lg opacity-50 cursor-not-allowed font-mono text-xs uppercase tracking-wider">
              6 Barbeiros & Comissões 100% Ativas
            </button>
          </div>
          <div className="space-y-4">
            <h3 className="text-xl font-medium text-white flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-400" /> Horários & Endereço Matriz
            </h3>
            <p className="text-gray-300 text-sm">
              Seg, Qua, Qui e Sex: 08:00 às 19:00 · Terça: 08:00–19:00 e 20:00–21:00 · Sábado: 08:00 às 18:30 (Domingo fechado).
              Localização: Av. General Mello, 2602 · Campos Elíseos, Cuiabá - MT.
            </p>
            <button className="px-6 py-3 bg-white/10 text-white rounded-lg opacity-50 cursor-not-allowed font-mono text-xs uppercase tracking-wider">
              Unidade Matriz Configurada
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
