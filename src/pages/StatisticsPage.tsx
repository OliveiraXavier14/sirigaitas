import React, { useState } from 'react';
import {
  BarChart3,
  DollarSign,
  ShoppingBag,
  CreditCard,
  Banknote,
  Award,
  Calendar,
  PieChart as PieChartIcon,
  TrendingUp,
  HeartHandshake
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  Legend
} from 'recharts';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDate } from '../lib/format';
import { Order, StatPeriod } from '../types';

export const StatisticsPage: React.FC = () => {
  const { allOrders, orders, activeEvent, mbwayAccounts } = useApp();

  const [period, setPeriod] = useState<StatPeriod>('today');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Filter orders according to period
  const getFilteredOrders = (): Order[] => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    return allOrders.filter((order) => {
      // Only closed / paid orders count towards stats
      if (order.status !== 'Fechado' && order.paymentStatus !== 'Pago') {
        return false;
      }

      const orderDateStr = order.createdAt.slice(0, 10);

      if (period === 'today') {
        return orderDateStr === todayStr;
      }
      if (period === 'yesterday') {
        return orderDateStr === yesterdayStr;
      }
      if (period === 'currentEvent') {
        return order.eventId === activeEvent?.id;
      }
      if (period === 'custom') {
        if (!startDate && !endDate) return true;
        if (startDate && orderDateStr < startDate) return false;
        if (endDate && orderDateStr > endDate) return false;
        return true;
      }
      return true;
    });
  };

  const statOrders = getFilteredOrders();

  // Metrics
  const totalRevenue = statOrders.reduce((acc, o) => acc + (o.total || 0), 0);
  const totalOrdersCount = statOrders.length;
  const ticketMedio = totalOrdersCount > 0 ? totalRevenue / totalOrdersCount : 0;
  const totalTips = statOrders.reduce((acc, o) => acc + (o.tip || 0), 0);

  // Cash vs MBWay
  const cashRevenue = statOrders
    .filter((o) => o.paymentMethod === 'Numerário' || !o.paymentMethod)
    .reduce((acc, o) => acc + (o.total || 0), 0);

  const mbwayRevenue = statOrders
    .filter((o) => o.paymentMethod === 'MBWay')
    .reduce((acc, o) => acc + (o.total || 0), 0);

  // Revenue per MBWay account
  const mbwayByAccount: Record<string, number> = {};
  statOrders.forEach((o) => {
    if (o.paymentMethod === 'MBWay') {
      const accName = o.mbwayAccountName || 'Outra Conta';
      mbwayByAccount[accName] = (mbwayByAccount[accName] || 0) + (o.total || 0);
    }
  });

  // Product sales breakdown & top product
  const productSalesMap: Record<string, { qty: number; revenue: number }> = {};
  const categorySalesMap: Record<string, number> = {};
  let totalProductsSold = 0;

  statOrders.forEach((o) => {
    o.items.forEach((item) => {
      totalProductsSold += item.quantity;

      if (!productSalesMap[item.name]) {
        productSalesMap[item.name] = { qty: 0, revenue: 0 };
      }
      productSalesMap[item.name].qty += item.quantity;
      productSalesMap[item.name].revenue += item.price * item.quantity;

      const catName = item.category || 'Geral';
      categorySalesMap[catName] = (categorySalesMap[catName] || 0) + item.price * item.quantity;
    });
  });

  let topProduct = '-';
  let topProductQty = 0;
  Object.entries(productSalesMap).forEach(([name, data]) => {
    if (data.qty > topProductQty) {
      topProduct = name;
      topProductQty = data.qty;
    }
  });

  // Data for Charts
  // 1. Top products bar chart data
  const topProductsChartData = Object.entries(productSalesMap)
    .map(([name, data]) => ({ name, quantidade: data.qty, faturação: data.revenue }))
    .sort((a, b) => b.quantidade - a.quantidade)
    .slice(0, 6);

  // 2. Category breakdown pie chart data
  const COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#a855f7', '#ec4899', '#6366f1'];
  const categoryChartData = Object.entries(categorySalesMap).map(([name, value]) => ({
    name,
    value,
  }));

  // 3. Payment Methods chart data
  const paymentMethodChartData = [
    { name: 'Numerário', value: cashRevenue },
    { name: 'MBWay', value: mbwayRevenue },
  ].filter((d) => d.value > 0);

  // 4. Hourly revenue timeline chart data
  const hourlyRevenueMap: Record<string, number> = {};
  statOrders.forEach((o) => {
    const hour = `${new Date(o.createdAt).getHours()}:00`;
    hourlyRevenueMap[hour] = (hourlyRevenueMap[hour] || 0) + (o.total || 0);
  });

  const hourlyChartData = Object.entries(hourlyRevenueMap).map(([hora, faturação]) => ({
    hora,
    faturação,
  }));

  return (
    <div className="space-y-6 pb-24">
      {/* Header & Period Filters */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <BarChart3 className="w-7 h-7 text-emerald-400" />
            <span>Estatísticas de Faturação</span>
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Relatórios e gráficos em tempo real das vendas da festa.
          </p>
        </div>

        {/* Period Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setPeriod('today')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              period === 'today'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Hoje
          </button>

          <button
            onClick={() => setPeriod('yesterday')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              period === 'yesterday'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Ontem
          </button>

          <button
            onClick={() => setPeriod('currentEvent')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              period === 'currentEvent'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Evento Atual
          </button>

          <button
            onClick={() => setPeriod('custom')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              period === 'custom'
                ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Personalizado
          </button>
        </div>
      </div>

      {/* Custom Date Pickers */}
      {period === 'custom' && (
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-3xl flex flex-col sm:flex-row items-center gap-3">
          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <Calendar className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-slate-300">De:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <span className="text-xs font-bold text-slate-300">Até:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      )}

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Faturação Total */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Faturação Total</span>
            <DollarSign className="w-5 h-5 text-emerald-400" />
          </div>
          <p className="text-3xl font-black text-white">{formatCurrency(totalRevenue)}</p>
          <p className="text-xs text-emerald-400 font-semibold mt-1">
            {totalOrdersCount} pedidos pagos
          </p>
        </div>

        {/* Ticket Médio */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Ticket Médio</span>
            <TrendingUp className="w-5 h-5 text-amber-400" />
          </div>
          <p className="text-3xl font-black text-white">{formatCurrency(ticketMedio)}</p>
          <p className="text-xs text-slate-400 font-medium mt-1">Média por pedido</p>
        </div>

        {/* Produto Mais Vendido */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Mais Vendido</span>
            <Award className="w-5 h-5 text-amber-400" />
          </div>
          <p className="text-xl font-black text-white truncate">{topProduct}</p>
          <p className="text-xs text-amber-400 font-semibold mt-1">
            {topProductQty > 0 ? `${topProductQty} unidades vendidas` : 'Sem dados'}
          </p>
        </div>

        {/* Gorjetas Totais */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Gorjetas Totais</span>
            <HeartHandshake className="w-5 h-5 text-pink-400" />
          </div>
          <p className="text-3xl font-black text-white">{formatCurrency(totalTips)}</p>
          <p className="text-xs text-slate-400 font-medium mt-1">Acumulado do período</p>
        </div>
      </div>

      {/* Payment Method & MBWay Accounts breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Numerário Received */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Faturação em Numerário</span>
            <Banknote className="w-5 h-5 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-white">{formatCurrency(cashRevenue)}</p>
          <p className="text-xs text-slate-400 mt-1">Recebido em dinheiro físico</p>
        </div>

        {/* MBWay Received */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Faturação em MBWay</span>
            <CreditCard className="w-5 h-5 text-blue-400" />
          </div>
          <p className="text-2xl font-black text-white">{formatCurrency(mbwayRevenue)}</p>
          <p className="text-xs text-slate-400 mt-1">Recebido por transferência MBWay</p>
        </div>

        {/* Total Products Sold */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold">Produtos Vendidos</span>
            <ShoppingBag className="w-5 h-5 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-white">{totalProductsSold} unid.</p>
          <p className="text-xs text-slate-400 mt-1">Total de unidades preparadas</p>
        </div>
      </div>

      {/* MBWay Accounts Table */}
      {Object.keys(mbwayByAccount).length > 0 && (
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow">
          <h3 className="text-sm font-bold text-white mb-3">
            Faturação por Conta MBWay
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(mbwayByAccount).map(([accName, amount]) => (
              <div
                key={accName}
                className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
              >
                <span className="font-bold text-slate-200">{accName}</span>
                <span className="font-extrabold text-blue-400">{formatCurrency(amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* 1. Top Products Sold Bar Chart */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <ShoppingBag className="w-4 h-4 text-amber-400" />
            <span>Produtos mais vendidos (Quantidade)</span>
          </h3>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProductsChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                />
                <Bar dataKey="quantidade" fill="#f59e0b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Category Revenue Pie Chart */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <PieChartIcon className="w-4 h-4 text-purple-400" />
            <span>Faturação por Categoria</span>
          </h3>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                >
                  {categoryChartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Hourly Revenue Timeline */}
        {hourlyChartData.length > 0 && (
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Linha Temporal de Faturação (por hora)</span>
            </h3>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="hora" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff' }}
                  />
                  <Bar dataKey="faturação" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
