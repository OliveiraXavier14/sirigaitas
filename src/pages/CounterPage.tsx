import React, { useState } from 'react';
import {
  Plus,
  ShoppingCart,
  Search,
  CreditCard,
  Banknote,
  Trash2,
  Edit3,
  Clock,
  CheckCircle,
  XCircle,
  DollarSign,
  HeartHandshake,
  CheckSquare,
  Square,
  CheckCircle2,
  AlertCircle,
  ArrowDown,
  Minus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatOrderNumber } from '../lib/format';
import { OrderTimer } from '../components/OrderTimer';
import { Order, OrderItem, PaymentMethod, PaymentStatus } from '../types';

export const CounterPage: React.FC = () => {
  const {
    orders,
    products,
    mbwayAccounts,
    toggleItemDelivered,
    updateItemDeliveredQuantity,
    pushOrderToBack,
    restoreOrderPriority,
    updateOrder,
    payOrder,
    closeOrderManually,
    deleteOrder,
    setActiveTab,
  } = useApp();

  // Search filter
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Counter metric filter: 'todos' | 'pendentes' | 'prontos'
  type CounterFilter = 'todos' | 'pendentes' | 'prontos';
  const [counterFilter, setCounterFilter] = useState<CounterFilter>('todos');

  // Modals
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);

  // Quick Payment Modal state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Numerário');
  const [selectedMbwayAccount, setSelectedMbwayAccount] = useState<string>('');
  const [selectedTip, setSelectedTip] = useState<number>(0);
  const [customTip, setCustomTip] = useState<string>('');

  // Filter active orders (Novo or Em Preparação)
  const activeOrders = orders.filter(
    (o) => o.status === 'Novo' || o.status === 'Em Preparação'
  );

  const isItemFullyDelivered = (it: OrderItem) => {
    const dQty = it.deliveredQuantity ?? (it.delivered ? it.quantity : 0);
    return dQty >= it.quantity;
  };

  // Sort active orders:
  // 1. Orders NOT pushed to back come before pushed-to-back orders
  // 2. Normal (urgent = true) before Sem Urgência (urgent = false)
  // 3. Sorted by createdAt asc
  const sortedActiveOrders = [...activeOrders].sort((a, b) => {
    const aPushed = Boolean(a.pushedToBackAt);
    const bPushed = Boolean(b.pushedToBackAt);
    if (aPushed !== bPushed) return aPushed ? 1 : -1;
    if (aPushed && bPushed) {
      return new Date(a.pushedToBackAt!).getTime() - new Date(b.pushedToBackAt!).getTime();
    }
    if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  const filteredOrders = sortedActiveOrders.filter((o) => {
    // Apply metric filter
    if (counterFilter === 'pendentes' && o.paymentStatus !== 'Pendente') {
      return false;
    }
    if (counterFilter === 'prontos') {
      const allDelivered = o.items.every(isItemFullyDelivered);
      if (!allDelivered || o.paymentStatus !== 'Pago') {
        return false;
      }
    }

    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const numMatch = formatOrderNumber(o.orderNumber).toLowerCase().includes(q);
    const nameMatch = (o.customerName || '').toLowerCase().includes(q);
    return numMatch || nameMatch;
  });

  // Calculate quick stats for counter
  const totalOpen = activeOrders.length;
  const totalPendingPayments = activeOrders.filter((o) => o.paymentStatus === 'Pendente').length;
  const readyToCloseCount = activeOrders.filter((o) => {
    const allDelivered = o.items.every(isItemFullyDelivered);
    return allDelivered && o.paymentStatus === 'Pago';
  }).length;

  // Open Payment modal
  const handleOpenPayment = (order: Order) => {
    setPayingOrder(order);
    setPaymentMethod('Numerário');
    setSelectedMbwayAccount(mbwayAccounts.find((a) => a.active)?.id || mbwayAccounts[0]?.id || '');
    setSelectedTip(0);
    setCustomTip('');
  };

  const handleConfirmPayment = async () => {
    if (!payingOrder) return;
    const mbAcc = mbwayAccounts.find((a) => a.id === selectedMbwayAccount);
    const tipVal = customTip ? parseFloat(customTip.replace(',', '.')) || 0 : selectedTip;

    await payOrder(
      payingOrder.id,
      paymentMethod,
      paymentMethod === 'MBWay' ? { id: mbAcc?.id || '', name: mbAcc?.name || 'MBWay' } : undefined,
      tipVal
    );

    setPayingOrder(null);
  };

  // Save edits to existing order
  const handleSaveOrderEdit = async () => {
    if (!editingOrder) return;
    const newSubtotal = editingOrder.items.reduce((acc, it) => acc + it.price * it.quantity, 0);
    const newTotal = newSubtotal + (editingOrder.tip || 0);

    const allDelivered = editingOrder.items.every((it) => it.delivered);
    const someDelivered = editingOrder.items.some((it) => it.delivered);

    let newStatus = editingOrder.status;
    if (allDelivered && editingOrder.paymentStatus === 'Pago') {
      newStatus = 'Fechado';
    } else if (someDelivered) {
      newStatus = 'Em Preparação';
    }

    await updateOrder(editingOrder.id, {
      customerName: editingOrder.customerName,
      items: editingOrder.items,
      subtotal: newSubtotal,
      tip: editingOrder.tip,
      total: newTotal,
      paymentStatus: editingOrder.paymentStatus,
      paymentMethod: editingOrder.paymentMethod,
      mbwayAccountId: editingOrder.mbwayAccountId,
      mbwayAccountName: editingOrder.mbwayAccountName,
      urgent: editingOrder.urgent,
      status: newStatus,
    });

    setEditingOrder(null);
  };

  const activeProducts = products.filter((p) => p.active);

  return (
    <div className="space-y-6 pb-32">
      {/* Header & New Order Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <ShoppingCart className="w-7 h-7 text-indigo-600" />
            <span>Balcão de Atendimento</span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Gira os pedidos ativos no balcão, registe entregas e pagamentos em tempo real.
          </p>
        </div>

        {/* PROMINENT NEW ORDER BUTTON */}
        <button
          type="button"
          onClick={() => setActiveTab('novo-pedido')}
          className="px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-black text-sm shadow-lg shadow-indigo-600/25 flex items-center justify-center space-x-2 transition-all active:scale-95 self-start sm:self-auto"
        >
          <Plus className="w-5 h-5 stroke-[3]" />
          <span>Criar Novo Pedido</span>
        </button>
      </div>

      {/* Quick Counter Summary Bar - Clickable Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setCounterFilter('todos')}
          className={`p-4 rounded-3xl border text-left shadow-sm flex items-center justify-between transition-all active:scale-[0.98] ${
            counterFilter === 'todos'
              ? 'bg-indigo-50/80 border-indigo-600 ring-2 ring-indigo-500/30 shadow-indigo-100'
              : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
          }`}
          title="Ver todos os pedidos em aberto"
        >
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Pedidos em Aberto
              </span>
              {counterFilter === 'todos' && (
                <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block animate-pulse" />
              )}
            </div>
            <p className="text-2xl font-black text-slate-900 mt-0.5">{totalOpen}</p>
          </div>
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold transition-all ${
              counterFilter === 'todos'
                ? 'bg-indigo-600 text-white'
                : 'bg-indigo-50 text-indigo-600'
            }`}
          >
            <ShoppingCart className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setCounterFilter(counterFilter === 'pendentes' ? 'todos' : 'pendentes')}
          className={`p-4 rounded-3xl border text-left shadow-sm flex items-center justify-between transition-all active:scale-[0.98] ${
            counterFilter === 'pendentes'
              ? 'bg-rose-100 border-rose-600 ring-2 ring-rose-500/40 shadow-rose-100'
              : 'bg-rose-50/70 border-rose-200 hover:border-rose-300 hover:bg-rose-100/50'
          }`}
          title="Filtrar pedidos com pagamento pendente"
        >
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">
                Falta Pagar
              </span>
              {counterFilter === 'pendentes' && (
                <span className="w-2 h-2 rounded-full bg-rose-600 inline-block animate-pulse" />
              )}
            </div>
            <p className="text-2xl font-black text-rose-700 mt-0.5">{totalPendingPayments}</p>
          </div>
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold transition-all ${
              counterFilter === 'pendentes'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-100 text-rose-600'
            }`}
          >
            <DollarSign className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setCounterFilter(counterFilter === 'prontos' ? 'todos' : 'prontos')}
          className={`p-4 rounded-3xl border text-left shadow-sm flex items-center justify-between transition-all active:scale-[0.98] ${
            counterFilter === 'prontos'
              ? 'bg-emerald-100 border-emerald-600 ring-2 ring-emerald-500/40 shadow-emerald-100'
              : 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-300 hover:bg-emerald-100/50'
          }`}
          title="Filtrar pedidos entregues e pagos (prontos para fechar)"
        >
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                Prontos p/ Fechar
              </span>
              {counterFilter === 'prontos' && (
                <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block animate-pulse" />
              )}
            </div>
            <p className="text-2xl font-black text-emerald-700 mt-0.5">{readyToCloseCount}</p>
          </div>
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold transition-all ${
              counterFilter === 'prontos'
                ? 'bg-emerald-600 text-white'
                : 'bg-emerald-100 text-emerald-600'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* Search Bar & Active Filter Indicator */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white border border-slate-200 p-4 rounded-3xl shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Pesquisar por N.º Pedido ou Nome..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 transition-all"
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3">
          {counterFilter !== 'todos' && (
            <button
              type="button"
              onClick={() => setCounterFilter('todos')}
              className="text-xs font-extrabold px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center space-x-1.5 transition-all"
            >
              <span>
                A filtrar por:{' '}
                <strong className="text-indigo-600">
                  {counterFilter === 'pendentes' ? 'Falta Pagar' : 'Prontos p/ Fechar'}
                </strong>
              </span>
              <XCircle className="w-4 h-4 text-slate-400 hover:text-slate-600" />
            </button>
          )}

          <span className="text-xs font-bold text-slate-500">
            Mostrando {filteredOrders.length} de {activeOrders.length} pedidos
          </span>
        </div>
      </div>

      {/* ACTIVE ORDERS CARDS GRID */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 space-y-3 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto opacity-80" />
          <h3 className="text-lg font-black text-slate-900">Sem pedidos pendentes no balcão!</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Clique no botão acima "Criar Novo Pedido" para registar um novo pedido de cliente.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOrders.map((order) => {
            const isPushedToBack = Boolean(order.pushedToBackAt);

            const isItemFullyDelivered = (it: OrderItem) => {
              const dQty = it.deliveredQuantity ?? (it.delivered ? it.quantity : 0);
              return dQty >= it.quantity;
            };

            const allDelivered = order.items.every(isItemFullyDelivered);
            const totalItemsCount = order.items.length;
            const fullyDeliveredItemsCount = order.items.filter(isItemFullyDelivered).length;

            const isPaid = order.paymentStatus === 'Pago';
            const canClose = allDelivered && isPaid;

            return (
              <div
                key={order.id}
                className={`bg-white border rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 ${
                  isPushedToBack
                    ? 'bg-amber-50/40 border-amber-200 ring-1 ring-amber-400/20'
                    : !order.urgent
                    ? 'border-slate-200 bg-slate-50/50'
                    : canClose
                    ? 'border-emerald-300 ring-2 ring-emerald-500/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="space-y-3">
                  {/* Order Header */}
                  <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-2xl font-black text-slate-900">
                          {formatOrderNumber(order.orderNumber)}
                        </span>
                        {!order.urgent && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            Sem Urgência
                          </span>
                        )}
                        {isPushedToBack && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                            ⏳ No Fim da Fila
                          </span>
                        )}
                      </div>
                      {order.customerName ? (
                        <span className="text-xs font-bold text-slate-700 block mt-0.5">
                          👤 {order.customerName}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 block mt-0.5">Sem Nome</span>
                      )}
                    </div>

                    <OrderTimer createdAt={order.createdAt} />
                  </div>

                  {/* Status Badges */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`px-3 py-1 rounded-full font-bold ${
                        order.status === 'Novo'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                      }`}
                    >
                      {order.status}
                    </span>

                    <span
                      className={`px-3 py-1 rounded-full font-bold ${
                        isPaid
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-rose-100 text-rose-800 border border-rose-200'
                      }`}
                    >
                      {isPaid
                        ? `Pago (${order.paymentMethod || 'Numerário'})`
                        : 'Pagamento Pendente'}
                    </span>
                  </div>

                  {/* Delivery Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold text-slate-500">
                      <span>Progresso da Entrega</span>
                      <span>
                        {fullyDeliveredItemsCount} / {totalItemsCount} produtos entregues
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{
                          width: `${(fullyDeliveredItemsCount / Math.max(1, totalItemsCount)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Interactive Item Checklist (Direct Toggle & Partial Delivery on Counter) */}
                  <div className="space-y-2 pt-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      Produtos do Pedido (Baixa Parcial / Total)
                    </span>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {order.items.map((it) => {
                        const deliveredQty = it.deliveredQuantity ?? (it.delivered ? it.quantity : 0);
                        const isFullyDelivered = deliveredQty >= it.quantity;
                        const isPartiallyDelivered = deliveredQty > 0 && !isFullyDelivered;

                        return (
                          <div
                            key={it.id}
                            className={`p-2.5 rounded-2xl border transition-all space-y-1.5 ${
                              isFullyDelivered
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900 opacity-70'
                                : isPartiallyDelivered
                                ? 'bg-amber-50/90 border-amber-300 text-slate-900 shadow-sm'
                                : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              {/* Toggle checkbox button */}
                              <button
                                type="button"
                                onClick={() => toggleItemDelivered(order.id, it.id)}
                                className="mt-0.5 text-indigo-600 focus:outline-none"
                              >
                                {isFullyDelivered ? (
                                  <CheckSquare className="w-4 h-4 text-emerald-600" />
                                ) : (
                                  <Square className="w-4 h-4 text-slate-400 hover:text-indigo-600" />
                                )}
                              </button>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between text-xs">
                                  <span
                                    onClick={() => toggleItemDelivered(order.id, it.id)}
                                    className={`font-bold truncate cursor-pointer hover:text-indigo-600 ${
                                      isFullyDelivered ? 'line-through text-slate-500' : ''
                                    }`}
                                  >
                                    {it.quantity}x {it.name}
                                  </span>
                                  <span className="font-extrabold text-slate-700 ml-1">
                                    {formatCurrency(it.price * it.quantity)}
                                  </span>
                                </div>

                                {/* Status & Steppers */}
                                <div className="flex items-center justify-between mt-1">
                                  <span
                                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                                      isFullyDelivered
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : isPartiallyDelivered
                                        ? 'bg-amber-200/90 text-amber-900 border border-amber-300'
                                        : 'bg-slate-200/70 text-slate-600'
                                    }`}
                                  >
                                    {isFullyDelivered
                                      ? `Entregue (${deliveredQty}/${it.quantity})`
                                      : isPartiallyDelivered
                                      ? `${deliveredQty}/${it.quantity} entregues`
                                      : `0/${it.quantity} entregues`}
                                  </span>

                                  {it.quantity > 1 && (
                                    <div className="flex items-center space-x-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateItemDeliveredQuantity(
                                            order.id,
                                            it.id,
                                            deliveredQty - 1
                                          )
                                        }
                                        disabled={deliveredQty === 0}
                                        className="w-6 h-6 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-30 flex items-center justify-center font-bold text-xs"
                                        title="Baixa -1"
                                      >
                                        <Minus className="w-3 h-3" />
                                      </button>
                                      <span className="text-[11px] font-black text-slate-800 px-0.5">
                                        {deliveredQty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateItemDeliveredQuantity(
                                            order.id,
                                            it.id,
                                            deliveredQty + 1
                                          )
                                        }
                                        disabled={deliveredQty >= it.quantity}
                                        className="w-6 h-6 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-30 flex items-center justify-center font-bold text-xs shadow-sm"
                                        title="Baixa +1"
                                      >
                                        <Plus className="w-3 h-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {it.observation && (
                                  <div className="mt-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-lg inline-block">
                                    ⚠️ {it.observation}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Financial Total */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-500 font-bold block">Total a Pagar</span>
                      {order.tip > 0 && (
                        <span className="text-[10px] text-amber-700 font-bold">
                          (inclui {formatCurrency(order.tip)} gorjeta)
                        </span>
                      )}
                    </div>
                    <span className="text-xl font-black text-indigo-600">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>

                {/* Footer Action Buttons */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {!isPaid ? (
                    <button
                      type="button"
                      onClick={() => handleOpenPayment(order)}
                      className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-95"
                    >
                      <DollarSign className="w-4 h-4" />
                      <span>Registar Pagamento Agora</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => closeOrderManually(order.id)}
                      disabled={!canClose}
                      className={`w-full py-3 rounded-2xl font-black text-xs flex items-center justify-center space-x-1.5 transition-all shadow-sm ${
                        canClose
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                      }`}
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>
                        {canClose
                          ? 'Tudo Entregue & Pago: Fechar Pedido'
                          : 'Aguardar Entrega dos Produtos'}
                      </span>
                    </button>
                  )}

                  {/* Move to End of Queue / Priority Controls */}
                  {isPushedToBack ? (
                    <div className="flex items-center justify-between text-xs bg-amber-50 text-amber-900 border border-amber-200 p-2 rounded-2xl">
                      <span className="font-bold flex items-center gap-1 text-[11px]">
                        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        No fim da fila
                      </span>
                      <button
                        type="button"
                        onClick={() => restoreOrderPriority(order.id)}
                        className="px-2.5 py-1 rounded-xl bg-amber-200/90 hover:bg-amber-300 text-amber-950 font-black text-[11px] transition-all"
                      >
                        ↩ Restabelecer
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => pushOrderToBack(order.id)}
                      className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1.5 border border-slate-200 transition-all"
                    >
                      <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
                      <span>Passar p/ Fim da Fila</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingOrder(order)}
                      className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center space-x-1 border border-slate-200 transition-all"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Editar Pedido</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeletingOrder(order)}
                      className="py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center space-x-1 border border-rose-200 transition-all active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QUICK PAYMENT MODAL */}
      {payingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
                <DollarSign className="w-5 h-5 text-emerald-600" />
                <span>Pagamento {formatOrderNumber(payingOrder.orderNumber)}</span>
              </h3>
              <button
                onClick={() => setPayingOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Subtotal */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Subtotal do Pedido</span>
              <span className="text-xl font-black text-slate-900">
                {formatCurrency(payingOrder.subtotal)}
              </span>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Método de Pagamento
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Numerário')}
                  className={`p-4 rounded-2xl font-black text-sm flex flex-col items-center justify-center space-y-2 transition-all border ${
                    paymentMethod === 'Numerário'
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Banknote className="w-6 h-6 text-emerald-400" />
                  <span>Numerário</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('MBWay')}
                  className={`p-4 rounded-2xl font-black text-sm flex flex-col items-center justify-center space-y-2 transition-all border ${
                    paymentMethod === 'MBWay'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <CreditCard className="w-6 h-6 text-indigo-200" />
                  <span>MBWay</span>
                </button>
              </div>
            </div>

            {/* MBWay Account Picker */}
            {paymentMethod === 'MBWay' && (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-600">
                  Conta MBWay de Destino
                </label>
                <select
                  value={selectedMbwayAccount}
                  onChange={(e) => setSelectedMbwayAccount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-bold focus:outline-none focus:border-indigo-500"
                >
                  {mbwayAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Tip Quick Buttons */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Gorjeta (Opcional)
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[0, 0.5, 1, 2].map((tipVal) => (
                  <button
                    key={tipVal}
                    type="button"
                    onClick={() => {
                      setSelectedTip(tipVal);
                      setCustomTip('');
                    }}
                    className={`py-2 rounded-xl text-xs font-extrabold transition-all border ${
                      selectedTip === tipVal && !customTip
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {tipVal === 0 ? '0 €' : formatCurrency(tipVal)}
                  </button>
                ))}
                <input
                  type="text"
                  placeholder="Outro"
                  value={customTip}
                  onChange={(e) => {
                    setCustomTip(e.target.value);
                    setSelectedTip(0);
                  }}
                  className="px-2 py-2 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Total Summary */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block font-bold">Total Final</span>
                {(selectedTip > 0 || customTip) && (
                  <span className="text-[11px] text-amber-700 font-bold">
                    (inclui {formatCurrency(customTip ? parseFloat(customTip.replace(',', '.')) || 0 : selectedTip)} gorjeta)
                  </span>
                )}
              </div>
              <span className="text-2xl font-black text-emerald-600">
                {formatCurrency(
                  payingOrder.subtotal +
                    (customTip ? parseFloat(customTip.replace(',', '.')) || 0 : selectedTip)
                )}
              </span>
            </div>

            {/* Confirm Payment Button */}
            <button
              type="button"
              onClick={handleConfirmPayment}
              className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-base shadow-lg shadow-emerald-600/20 flex items-center justify-center space-x-2 transition-all active:scale-95"
            >
              <CheckCircle className="w-5 h-5 stroke-[3]" />
              <span>Confirmar Pagamento</span>
            </button>
          </div>
        </div>
      )}

      {/* EDIT ORDER MODAL */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
                <Edit3 className="w-5 h-5 text-indigo-600" />
                <span>Editar Pedido {formatOrderNumber(editingOrder.orderNumber)}</span>
              </h3>
              <button
                onClick={() => setEditingOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Name & Urgency */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nome do Cliente
                </label>
                <input
                  type="text"
                  value={editingOrder.customerName || ''}
                  onChange={(e) =>
                    setEditingOrder({ ...editingOrder, customerName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Payment Status Toggle */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Estado do Pagamento
                  </label>
                  <select
                    value={editingOrder.paymentStatus}
                    onChange={(e) =>
                      setEditingOrder({
                        ...editingOrder,
                        paymentStatus: e.target.value as PaymentStatus,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    <option value="Pendente">Pendente</option>
                    <option value="Pago">Pago</option>
                  </select>
                </div>

                {/* Payment Method */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Método de Pagamento
                  </label>
                  <select
                    value={editingOrder.paymentMethod || 'Numerário'}
                    onChange={(e) =>
                      setEditingOrder({
                        ...editingOrder,
                        paymentMethod: e.target.value as PaymentMethod,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    <option value="Numerário">Numerário</option>
                    <option value="MBWay">MBWay</option>
                  </select>
                </div>
              </div>

              {/* Tip Editing */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Gorjeta (€)
                </label>
                <input
                  type="number"
                  step="0.10"
                  min="0"
                  value={editingOrder.tip || 0}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      tip: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                />
              </div>

              <label className="flex items-center space-x-2.5 cursor-pointer bg-slate-50 p-2.5 rounded-2xl border border-slate-200">
                <input
                  type="checkbox"
                  checked={!editingOrder.urgent}
                  onChange={(e) =>
                    setEditingOrder({ ...editingOrder, urgent: !e.target.checked })
                  }
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-white border-slate-300"
                />
                <span className="text-xs font-bold text-slate-700">Sem Urgência</span>
              </label>
            </div>

            {/* Existing Items Manager */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Produtos no Pedido
              </h4>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {editingOrder.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{item.name}</span>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...editingOrder.items];
                            if (updated[idx].quantity > 1) {
                              updated[idx].quantity -= 1;
                            } else {
                              updated.splice(idx, 1);
                            }
                            setEditingOrder({ ...editingOrder, items: updated });
                          }}
                          className="w-7 h-7 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold flex items-center justify-center"
                        >
                          -
                        </button>
                        <span className="font-black text-indigo-600 px-1">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...editingOrder.items];
                            updated[idx].quantity += 1;
                            setEditingOrder({ ...editingOrder, items: updated });
                          }}
                          className="w-7 h-7 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold flex items-center justify-center"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder="Observação"
                      value={item.observation || ''}
                      onChange={(e) => {
                        const updated = [...editingOrder.items];
                        updated[idx].observation = e.target.value;
                        setEditingOrder({ ...editingOrder, items: updated });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Add product dropdown */}
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Adicionar mais um produto
              </label>
              <select
                onChange={(e) => {
                  const prodId = e.target.value;
                  if (!prodId) return;
                  const prod = products.find((p) => p.id === prodId);
                  if (prod) {
                    const newItem: OrderItem = {
                      id: `item_${Date.now()}_${prod.id}`,
                      productId: prod.id,
                      name: prod.name,
                      category: prod.category,
                      price: prod.price,
                      quantity: 1,
                      observation: '',
                      delivered: false,
                      isNewItem: true,
                    };
                    setEditingOrder({
                      ...editingOrder,
                      items: [...editingOrder.items, newItem],
                    });
                  }
                  e.target.value = '';
                }}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              >
                <option value="">-- Escolha um produto para adicionar --</option>
                {activeProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatCurrency(p.price)})
                  </option>
                ))}
              </select>
            </div>

            {/* Save Buttons */}
            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveOrderEdit}
                className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm shadow-md shadow-indigo-600/20"
              >
                Guardar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE ORDER CONFIRMATION MODAL */}
      {deletingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-6 shadow-2xl text-slate-900 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <div className="p-3 bg-rose-100 rounded-2xl shrink-0">
                <Trash2 className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Eliminar Pedido</h3>
                <p className="text-xs text-slate-500 font-bold">
                  {formatOrderNumber(deletingOrder.orderNumber)}
                  {deletingOrder.customerName ? ` • ${deletingOrder.customerName}` : ''}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Tem a certeza que deseja eliminar este pedido? Esta ação irá remover o pedido permanentemente do evento.
            </p>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeletingOrder(null)}
                className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const idToDelete = deletingOrder.id;
                  setDeletingOrder(null);
                  await deleteOrder(idToDelete);
                }}
                className="px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md shadow-rose-600/20 transition-all active:scale-95"
              >
                Sim, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
