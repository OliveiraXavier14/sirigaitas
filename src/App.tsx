import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navigation } from './components/Navigation';
import { PinModal } from './components/PinModal';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';
import { DashboardPage } from './pages/DashboardPage';
import { CounterPage } from './pages/CounterPage';
import { CreateOrderPage } from './pages/CreateOrderPage';
import { KitchenPage } from './pages/KitchenPage';
import { StatisticsPage } from './pages/StatisticsPage';
import { HistoryPage } from './pages/HistoryPage';
import { ProductsPage } from './pages/ProductsPage';
import { SettingsPage } from './pages/SettingsPage';

function MainLayout() {
  const { isAuthenticated, activeTab, loading } = useApp();

  if (!isAuthenticated) {
    return <PinModal />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 rounded-2xl border-4 border-indigo-600 border-t-transparent animate-spin mb-4" />
        <p className="text-sm font-bold text-slate-500">A carregar dados do sistema...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans selection:bg-indigo-600 selection:text-white">
      <Navigation />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24">
        {activeTab === 'dashboard' && <DashboardPage />}
        {activeTab === 'balcao' && <CounterPage />}
        {activeTab === 'novo-pedido' && <CreateOrderPage />}
        {activeTab === 'cozinha' && <KitchenPage />}
        {activeTab === 'estatisticas' && <StatisticsPage />}
        {activeTab === 'historico' && <HistoryPage />}
        {activeTab === 'produtos' && <ProductsPage />}
        {activeTab === 'definicoes' && <SettingsPage />}
      </main>

      <PwaInstallPrompt />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
