import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  PlusCircle,
  UtensilsCrossed,
  BarChart3,
  ClipboardList,
  Package,
  Settings,
  Lock,
  Wifi,
  WifiOff,
  Flame
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Navigation: React.FC = () => {
  const { activeTab, setActiveTab, activeEvent, orders, logoutPin, settings } = useApp();
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Kitchen pending orders count
  const newKitchenOrdersCount = orders.filter(
    (o) => o.status === 'Novo' || o.status === 'Em Preparação'
  ).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'balcao', label: 'Balcão', icon: ShoppingCart },
    { id: 'novo-pedido', label: 'Novo Pedido', icon: PlusCircle },
    {
      id: 'cozinha',
      label: 'Cozinha',
      icon: UtensilsCrossed,
      badge: newKitchenOrdersCount > 0 ? newKitchenOrdersCount : null,
    },
    { id: 'estatisticas', label: 'Estatísticas', icon: BarChart3 },
    { id: 'historico', label: 'Todos os Pedidos', icon: ClipboardList },
    { id: 'produtos', label: 'Produtos', icon: Package },
    { id: 'definicoes', label: 'Definições', icon: Settings },
  ];

  return (
    <>
      {/* Top Header Navigation (Visible on Desktop & Tablet: md:flex) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 text-slate-900 px-4 md:px-6 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Left: App Logo & Event */}
          <div className="flex items-center space-x-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-base md:text-lg text-slate-900 tracking-tight leading-tight">
                  {settings.appName || 'Festas da Vila 2026'}
                </h1>
                {!isOnline && (
                  <span className="flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    <WifiOff className="w-3 h-3" />
                    <span>Modo Offline</span>
                  </span>
                )}
              </div>
              {activeEvent ? (
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 mt-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>{activeEvent.name}</span>
                </span>
              ) : (
                <span className="text-xs text-slate-400">Sem evento ativo</span>
              )}
            </div>
          </div>

          {/* Center Navigation for Tablet & Desktop (md:flex) */}
          <nav className="hidden md:flex items-center space-x-1 bg-slate-50 p-1.5 rounded-2xl border border-slate-200 overflow-x-auto touch-pan-x scrollbar-thin scrollbar-thumb-slate-300 max-w-full scroll-smooth">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                    isActive
                      ? 'bg-white text-indigo-600 border border-slate-200 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge !== null && item.badge !== undefined && (
                    <span
                      className={`ml-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        isActive
                          ? 'bg-amber-500 text-white'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Header Controls */}
          <div className="flex items-center space-x-3 shrink-0">
            {isOnline ? (
              <span className="hidden sm:flex items-center space-x-1.5 text-emerald-700 text-xs bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 font-semibold">
                <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                <span>Online</span>
              </span>
            ) : null}

            <button
              onClick={logoutPin}
              title="Bloquear Aplicação (PIN)"
              className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all active:scale-95 shadow-sm"
            >
              <Lock className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar (Visible only on mobile: md:hidden) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 text-slate-500 px-2 py-1.5 shadow-xl">
        <div className="flex items-center space-x-1 overflow-x-auto touch-pan-x scrollbar-thin scrollbar-thumb-slate-300 py-1 px-1 scroll-smooth">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl min-w-[68px] shrink-0 transition-all ${
                  isActive ? 'text-indigo-600 font-bold bg-indigo-50/80 shadow-xs' : 'hover:text-slate-900 active:scale-95'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge !== null && item.badge !== undefined && (
                    <span className="absolute -top-1 -right-2.5 px-1.5 min-w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-1 tracking-tight whitespace-nowrap font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
