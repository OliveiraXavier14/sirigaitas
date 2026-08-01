import React, { useState } from 'react';
import {
  Settings,
  Lock,
  CreditCard,
  Calendar,
  Volume2,
  VolumeX,
  Plus,
  Trash2,
  Edit3,
  Check,
  Flame,
  RotateCcw
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDate } from '../lib/format';
import { seedInitialDataIfNeeded } from '../lib/seed';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    mbwayAccounts,
    addMbwayAccount,
    updateMbwayAccount,
    deleteMbwayAccount,
    events,
    activeEvent,
    createEvent,
    closeEvent,
    setActiveEvent,
    playTestSound,
  } = useApp();

  // Settings State
  const [pinInput, setPinInput] = useState<string>(settings.pin || '1234');
  const [appNameInput, setAppNameInput] = useState<string>(settings.appName || 'Festas da Vila 2026');

  // MBWay Account State
  const [newMbwayInput, setNewMbwayInput] = useState<string>('');
  const [editingMbwayId, setEditingMbwayId] = useState<string | null>(null);
  const [editingMbwayName, setEditingMbwayName] = useState<string>('');

  // New Event State
  const [newEventName, setNewEventName] = useState<string>('');

  // Save Global Settings
  const handleSaveGlobal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;
    await updateSettings({
      pin: pinInput.trim(),
      appName: appNameInput.trim() || 'Festas da Vila 2026',
    });
    alert('Definições guardadas com sucesso!');
  };

  // Add MBWay Account
  const handleAddMbway = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMbwayInput.trim()) return;
    await addMbwayAccount(newMbwayInput);
    setNewMbwayInput('');
  };

  // Save MBWay Edit
  const handleSaveMbwayEdit = async (id: string) => {
    if (!editingMbwayName.trim()) return;
    await updateMbwayAccount(id, editingMbwayName);
    setEditingMbwayId(null);
  };

  // Create Event
  const handleCreateEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName.trim()) return;
    await createEvent(newEventName);
    setNewEventName('');
  };

  return (
    <div className="space-y-6 pb-24 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
          <Settings className="w-7 h-7 text-amber-500" />
          <span>Definições do Sistema</span>
        </h2>
        <p className="text-sm text-slate-400 mt-0.5">
          Configure o PIN de acesso, eventos, contas MBWay e alertas sonoros.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* 1. App Identity & PIN Lock Settings */}
        <form
          onSubmit={handleSaveGlobal}
          className="bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4"
        >
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <Lock className="w-5 h-5 text-amber-500" />
            <h3 className="text-lg font-bold text-white">Segurança & Identidade</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Nome da Festa / Tasquinha
            </label>
            <input
              type="text"
              value={appNameInput}
              onChange={(e) => setAppNameInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              PIN de Acesso dos Colaboradores
            </label>
            <input
              type="password"
              maxLength={6}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500 font-mono tracking-widest text-center"
            />
            <span className="text-[11px] text-slate-500 block mt-1">
              Este PIN é utilizado para desbloquear o ecrã no balcão e na cozinha.
            </span>
          </div>

          {/* Sound Notification Settings */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {settings.soundEnabled ? (
                <Volume2 className="w-5 h-5 text-amber-400" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-500" />
              )}
              <span className="text-xs font-bold text-slate-200">Alertas Sonoros na Cozinha</span>
            </div>

            <button
              type="button"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`px-3 py-1.5 rounded-full text-xs font-extrabold transition-all border ${
                settings.soundEnabled
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  : 'bg-slate-950 text-slate-500 border-slate-800'
              }`}
            >
              {settings.soundEnabled ? 'Ativados' : 'Desativados'}
            </button>
          </div>

          <button
            type="button"
            onClick={playTestSound}
            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold border border-slate-700 transition-all"
          >
            Testar Som de Notificação 🔔
          </button>

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 transition-all active:scale-95"
          >
            Guardar Definições
          </button>
        </form>

        {/* 2. MBWay Accounts Management */}
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
            <CreditCard className="w-5 h-5 text-blue-400" />
            <h3 className="text-lg font-bold text-white">Contas MBWay</h3>
          </div>

          {/* Add MBWay Account Form */}
          <form onSubmit={handleAddMbway} className="flex items-center space-x-2">
            <input
              type="text"
              placeholder="ex: MBWay Bar, Conta Comissão"
              value={newMbwayInput}
              onChange={(e) => setNewMbwayInput(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!newMbwayInput.trim()}
              className="py-2.5 px-4 rounded-2xl bg-blue-500 hover:bg-blue-400 disabled:opacity-40 text-slate-950 font-black text-xs shadow-md"
            >
              Adicionar
            </button>
          </form>

          {/* Accounts List */}
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {mbwayAccounts.map((acc) => (
              <div
                key={acc.id}
                className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
              >
                {editingMbwayId === acc.id ? (
                  <div className="flex items-center space-x-2 w-full">
                    <input
                      type="text"
                      value={editingMbwayName}
                      onChange={(e) => setEditingMbwayName(e.target.value)}
                      className="flex-1 px-2.5 py-1 rounded-xl bg-slate-900 border border-blue-500 text-xs text-white"
                    />
                    <button
                      onClick={() => handleSaveMbwayEdit(acc.id)}
                      className="p-1.5 rounded-xl bg-blue-500 text-slate-950 font-bold"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="font-bold text-slate-200">{acc.name}</span>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => {
                          setEditingMbwayId(acc.id);
                          setEditingMbwayName(acc.name);
                        }}
                        className="p-1.5 rounded-xl bg-slate-800 text-slate-300"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Eliminar a conta MBWay "${acc.name}"?`)) {
                            deleteMbwayAccount(acc.id);
                          }
                        }}
                        className="p-1.5 rounded-xl bg-red-500/10 text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Event Manager Section */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <Calendar className="w-6 h-6 text-amber-500" />
            <div>
              <h3 className="text-lg font-bold text-white">Gestão de Eventos</h3>
              <p className="text-xs text-slate-400">
                Cada evento agrega todos os pedidos e estatísticas individualmente.
              </p>
            </div>
          </div>

          {activeEvent && (
            <div className="flex items-center space-x-2 bg-amber-500/10 border border-amber-500/20 px-3.5 py-2 rounded-2xl">
              <Flame className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-bold text-amber-400">
                Evento Ativo: {activeEvent.name}
              </span>
            </div>
          )}
        </div>

        {/* Create Event Form */}
        <form
          onSubmit={handleCreateEventSubmit}
          className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center gap-3"
        >
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Criar Novo Evento
            </label>
            <input
              type="text"
              placeholder="ex: Festas de Verão 2026, Arraial de São João"
              value={newEventName}
              onChange={(e) => setNewEventName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="submit"
            disabled={!newEventName.trim()}
            className="w-full sm:w-auto mt-auto py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center justify-center space-x-1 shadow-md"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Criar Evento</span>
          </button>
        </form>

        {/* Previous / Existing Events Table */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Lista de Eventos ({events.length})
          </h4>

          <div className="space-y-2">
            {events.map((evt) => {
              const isActive = evt.id === activeEvent?.id;
              const isClosed = evt.status === 'closed';

              return (
                <div
                  key={evt.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isActive
                      ? 'bg-amber-500/10 border-amber-500/40'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <h5 className="font-bold text-white text-base">{evt.name}</h5>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isClosed
                            ? 'bg-slate-800 text-slate-400'
                            : 'bg-emerald-500/20 text-emerald-400'
                        }`}
                      >
                        {isClosed ? 'Fechado (Leitura)' : 'Ativo'}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 block mt-0.5">
                      Criado a {formatDate(evt.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    {!isActive && !isClosed && (
                      <button
                        onClick={() => setActiveEvent(evt.id)}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                      >
                        Selecionar
                      </button>
                    )}

                    {!isClosed && (
                      <button
                        onClick={() => {
                          if (confirm(`Fechar o evento "${evt.name}"? Ficará apenas em modo de leitura.`)) {
                            closeEvent(evt.id);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold border border-red-500/20"
                      >
                        Fechar Evento
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
