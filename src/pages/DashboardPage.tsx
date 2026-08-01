import React from 'react';
import {
  Clock,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  UtensilsCrossed,
  CheckCircle2,
  ChefHat,
  PlusCircle,
  BarChart3,
  PackageCheck,
  Award
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/format';

export const DashboardPage: React.FC = () => {
  const { orders, setActiveTab, activeEvent } = useApp();

  // Metrics calculation
  const newOrders = orders.filter((o) => o.status === 'Novo');
  const inPrepOrders = orders.filter((o) => o.status === 'Em Preparação');
  const closedOrders = orders.filter((o) => o.status === 'Fechado');

  // Today revenue
  const todayStr = new Date().toISOString().slice(0, 10);
  const revenueToday = closedOrders
    .filter((o) => o.createdAt.startsWith(todayStr))
    .reduce((acc, o) => acc + (o.total || 0), 0);

  // Delivered products total count
  let productsDeliveredCount = 0;
  orders.forEach((o) => {
    o.items.forEach((item) => {
      if (item.delivered) {
        productsDeliveredCount += item.quantity;
      }
    });
  });

  // Average prep time in minutes (creation to closedAt)
  const prepTimesMinutes: number[] = [];
  closedOrders.forEach((o) => {
    if (o.closedAt && o.createdAt) {
      const diffMs = new Date(o.closedAt).getTime() - new Date(o.createdAt).getTime();
      const mins = Math.max(0, diffMs / 60000);
      prepTimesMinutes.push(mins);
    }
  });

  const avgPrepTime =
    prepTimesMinutes.length > 0
      ? Math.round(prepTimesMinutes.reduce((a, b) => a + b, 0) / prepTimesMinutes.length)
      : 0;

  // Most sold product
  const productSalesMap: Record<string, number> = {};
  orders.forEach((o) => {
    o.items.forEach((item) => {
      productSalesMap[item.name] = (productSalesMap[item.name] || 0) + item.quantity;
    });
  });

  let topProduct = '-';
  let topProductQty = 0;
  Object.entries(productSalesMap).forEach(([name, qty]) => {
    if (qty > topProductQty) {
      topProduct = name;
      topProductQty = qty;
    }
  });

  // Ticket Médio
  const totalRevenue = closedOrders.reduce((acc, o) => acc + (o.total || 0), 0);
  const ticketMedio = closedOrders.length > 0 ? totalRevenue / closedOrders.length : 0;

  return (
    <div className="space-y-6 pb-20">
      {/* Event Header Banner */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Evento Ativo</span>
          </span>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            {activeEvent?.name || 'Festas da Vila 2026'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Painel de controlo em tempo real do recinto da festa.
          </p>
        </div>

        <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
          <div className="text-center px-4 py-1">
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Ativos</span>
            <p className="text-xl font-black text-amber-600">
              {newOrders.length + inPrepOrders.length}
            </p>
          </div>
          <div className="h-8 w-[1px] bg-slate-200" />
          <div className="text-center px-4 py-1">
            <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Fechados</span>
            <p className="text-xl font-black text-emerald-600">{closedOrders.length}</p>
          </div>
        </div>
      </div>

      {/* Bento Grid Primary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Pedidos Novos (Pastel Amber Tile) */}
        <button
          onClick={() => setActiveTab('cozinha')}
          className="text-left bg-amber-50 hover:bg-amber-100/80 border border-amber-100 p-6 rounded-3xl shadow-sm transition-all transform hover:-translate-y-1 flex flex-col justify-between group active:scale-95"
        >
          <div className="flex justify-between items-start mb-4">
            <span className="text-amber-700 font-bold uppercase text-xs tracking-widest">
              Pedidos Novos
            </span>
            <div className="p-2.5 bg-amber-100 text-amber-600 rounded-xl group-hover:scale-110 transition-transform">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
          </div>
          <div className="text-6xl font-black text-amber-600 italic tracking-tighter mb-2">
            {String(newOrders.length).padStart(2, '0')}
          </div>
          <div className="text-amber-700/70 text-xs font-semibold">
            Clique para abrir Cozinha →
          </div>
        </button>

        {/* Pedidos em Preparação (Pastel Indigo Tile) */}
        <button
          onClick={() => setActiveTab('cozinha')}
          className="text-left bg-indigo-50 hover:bg-indigo-100/80 border border-indigo-100 p-6 rounded-3xl shadow-sm transition-all transform hover:-translate-y-1 flex flex-col justify-between group active:scale-95"
        >
          <div className="flex justify-between items-start mb-4">
            <span className="text-indigo-700 font-bold uppercase text-xs tracking-widest">
              Em Preparação
            </span>
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl group-hover:scale-110 transition-transform">
              <ChefHat className="w-5 h-5" />
            </div>
          </div>
          <div className="text-6xl font-black text-indigo-600 italic tracking-tighter mb-2">
            {String(inPrepOrders.length).padStart(2, '0')}
          </div>
          <div className="text-indigo-700/70 text-xs font-semibold">
            Em fluxo real-time →
          </div>
        </button>

        {/* Faturação Hoje (White Bento Card) */}
        <button
          onClick={() => setActiveTab('estatisticas')}
          className="text-left bg-white hover:border-emerald-300 border border-slate-200 p-6 rounded-3xl shadow-sm transition-all transform hover:-translate-y-1 flex flex-col justify-between group"
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-slate-500 font-medium text-xs uppercase tracking-wider font-bold">
              Faturação Hoje
            </span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover:scale-110 transition-transform">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-4xl font-black tracking-tighter text-slate-900">
              {formatCurrency(revenueToday)}
            </div>
            <div className="text-emerald-600 text-xs font-bold tracking-tight mt-1">
              {closedOrders.length} pedidos concluidos
            </div>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-4 overflow-hidden">
            <div className="h-full bg-emerald-500 w-[72%]" />
          </div>
        </button>

        {/* Produtos Entregues (White Bento Card) */}
        <button
          onClick={() => setActiveTab('produtos')}
          className="text-left bg-white hover:border-purple-300 border border-slate-200 p-6 rounded-3xl shadow-sm transition-all transform hover:-translate-y-1 flex flex-col justify-between group"
        >
          <div className="flex justify-between items-start mb-3">
            <span className="text-slate-500 font-medium text-xs uppercase tracking-wider font-bold">
              Produtos Servidos
            </span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl group-hover:scale-110 transition-transform">
              <PackageCheck className="w-5 h-5" />
            </div>
          </div>
          <div>
            <div className="text-4xl font-black tracking-tighter text-slate-900">
              {productsDeliveredCount}
            </div>
            <div className="text-purple-600 text-xs font-bold tracking-tight mt-1">
              Unidades confecionadas
            </div>
          </div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-4 overflow-hidden">
            <div className="h-full bg-purple-500 w-[60%]" />
          </div>
        </button>
      </div>

      {/* Secondary Analytics Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Pedidos Fechados */}
        <button
          onClick={() => setActiveTab('historico')}
          className="text-left bg-white border border-slate-200 p-6 rounded-3xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs uppercase tracking-widest font-bold">Fechados</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-4xl font-black tracking-tight text-slate-900">{closedOrders.length}</p>
          <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400 mt-2">No Histórico</p>
        </button>

        {/* Tempo Médio de Preparação */}
        <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs uppercase tracking-widest font-bold">Tempo Médio Prep.</span>
            <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(251,191,36,0.5)]"></div>
          </div>
          <p className="text-4xl font-black italic tracking-tighter text-slate-800">
            {avgPrepTime} <span className="text-lg font-normal text-slate-400">min</span>
          </p>
          <p className="text-xs font-semibold text-amber-600 tracking-tight mt-2 flex items-center space-x-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Da criação ao fecho</span>
          </p>
        </div>

        {/* Produto Mais Vendido */}
        <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs uppercase tracking-widest font-bold">Mais Vendido</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-black text-slate-900 truncate">{topProduct}</p>
          <p className="text-xs text-amber-600 font-bold tracking-tight mt-1">
            {topProductQty > 0 ? `${topProductQty} unidades vendidas` : 'Sem vendas'}
          </p>
        </div>

        {/* High-Contrast Dark Bento Tile: Ticket Médio */}
        <div className="bg-slate-900 rounded-3xl p-6 flex flex-col justify-between text-white shadow-xl ring-4 ring-slate-900/10 hover:scale-[1.01] transition-transform">
          <span className="text-slate-400 font-bold text-[10px] uppercase tracking-widest">
            Ticket Médio
          </span>
          <div className="text-3xl font-black tracking-tight italic text-amber-400 my-2">
            {formatCurrency(ticketMedio)}
          </div>
          <div className="flex items-center gap-1 text-emerald-400 font-bold text-xs">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Média por pedido</span>
          </div>
        </div>
      </div>

      {/* Quick Actions Footer Bar */}
      <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">
          Ações Rápidas
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <button
            onClick={() => setActiveTab('balcao')}
            className="flex-grow bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl flex items-center justify-center gap-3 font-bold text-base shadow-lg shadow-indigo-600/20 active:scale-95 transition-all py-3.5"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Novo Pedido</span>
          </button>

          <button
            onClick={() => setActiveTab('cozinha')}
            className="flex-grow bg-white hover:bg-slate-50 text-slate-800 border-2 border-slate-200 rounded-2xl flex items-center justify-center gap-2 font-bold text-sm shadow-sm active:scale-95 transition-all py-3.5 italic"
          >
            <UtensilsCrossed className="w-5 h-5 text-amber-600" />
            <span>Ver Cozinha</span>
          </button>

          <button
            onClick={() => setActiveTab('estatisticas')}
            className="flex-grow bg-white hover:bg-slate-50 text-slate-800 border-2 border-slate-200 rounded-2xl flex items-center justify-center gap-2 font-bold text-sm shadow-sm active:scale-95 transition-all py-3.5 italic"
          >
            <BarChart3 className="w-5 h-5 text-emerald-600" />
            <span>Estatísticas</span>
          </button>

          <button
            onClick={() => setActiveTab('produtos')}
            className="flex-grow bg-white hover:bg-slate-50 text-slate-800 border-2 border-slate-200 rounded-2xl flex items-center justify-center gap-2 font-bold text-sm shadow-sm active:scale-95 transition-all py-3.5 italic"
          >
            <ShoppingBag className="w-5 h-5 text-purple-600" />
            <span>Menu & Produtos</span>
          </button>
        </div>
      </div>
    </div>
  );
};
