import React, { useState } from 'react';
import {
  ClipboardList,
  Search,
  CreditCard,
  Banknote,
  Clock,
  CheckCircle2,
  ChevronRight,
  Filter,
  Edit3,
  Trash2,
  Plus,
  Minus,
  XCircle,
  DollarSign,
  HeartHandshake,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDateTime, formatOrderNumber } from '../lib/format';
import { Order, OrderItem, PaymentMethod, PaymentStatus } from '../types';

export const HistoryPage: React.FC = () => {
  const {
    allOrders,
    products,
    mbwayAccounts,
    updateOrder,
    payOrder,
    deleteOrder,
  } = useApp();

  // Filter states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterKitchenStatus, setFilterKitchenStatus] = useState<string>('todos');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<string>('todos');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>('todos');

  // Modal states
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);

  // Quick payment modal state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Numerário');
  const [selectedMbwayAccount, setSelectedMbwayAccount] = useState<string>('');
  const [selectedTip, setSelectedTip] = useState<number>(0);
  const [customTip, setCustomTip] = useState<string>('');

  // Filter orders
  const filteredOrders = allOrders.filter((order) => {
    // Search query
    const q = searchQuery.toLowerCase();
    const numMatch = formatOrderNumber(order.orderNumber).toLowerCase().includes(q);
    const nameMatch = (order.customerName || '').toLowerCase().includes(q);
    if (searchQuery && !numMatch && !nameMatch) return false;

    // Filter kitchen status
    if (filterKitchenStatus !== 'todos' && order.status !== filterKitchenStatus) {
      return false;
    }

    // Filter payment status
    if (filterPaymentStatus === 'pendentes' && order.paymentStatus !== 'Pendente') return false;
    if (filterPaymentStatus === 'pagos' && order.paymentStatus !== 'Pago') return false;

    // Filter payment method
    if (filterPaymentMethod === 'numerario' && order.paymentMethod !== 'Numerário') return false;
    if (filterPaymentMethod === 'mbway' && order.paymentMethod !== 'MBWay') return false;

    return true;
  });

  // Calculate stats
  const totalOrdersCount = allOrders.length;
  const paidOrders = allOrders.filter((o) => o.paymentStatus === 'Pago');
  const pendingOrders = allOrders.filter((o) => o.paymentStatus === 'Pendente');
  
  const totalPaidRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const totalPendingAmount = pendingOrders.reduce((sum, o) => sum + o.total, 0);
  const totalTips = allOrders.reduce((sum, o) => sum + (o.tip || 0), 0);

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
    const newTip = editingOrder.tip || 0;
    const newTotal = newSubtotal + newTip;

    const allDelivered = editingOrder.items.every((it) => it.delivered);
    const someDelivered = editingOrder.items.some((it) => it.delivered);

    let newStatus = editingOrder.status;
    if (allDelivered && editingOrder.paymentStatus === 'Pago') {
      newStatus = 'Fechado';
    } else if (someDelivered && newStatus === 'Novo') {
      newStatus = 'Em Preparação';
    }

    await updateOrder(editingOrder.id, {
      customerName: editingOrder.customerName,
      items: editingOrder.items,
      subtotal: newSubtotal,
      tip: newTip,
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
    <div className="space-y-6 pb-24">
      {/* Header & Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <ClipboardList className="w-7 h-7 text-indigo-600" />
            <span>Todos os Pedidos ({totalOrdersCount})</span>
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Consulte, edite e gira o pagamento de todos os pedidos registados no evento.
          </p>
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Pesquisar por N.º ou Cliente..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 shadow-sm"
          />
        </div>
      </div>

      {/* Summary Bento Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm flex flex-col justify-between">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Pedidos</span>
          <p className="text-2xl font-black text-slate-900 mt-2">{totalOrdersCount}</p>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200 rounded-3xl p-4 shadow-sm flex flex-col justify-between">
          <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Total Recebido</span>
          <p className="text-2xl font-black text-emerald-700 mt-2">{formatCurrency(totalPaidRevenue)}</p>
        </div>

        <div className="bg-rose-50/70 border border-rose-200 rounded-3xl p-4 shadow-sm flex flex-col justify-between">
          <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">Pendente de Pagamento</span>
          <p className="text-2xl font-black text-rose-700 mt-2">{formatCurrency(totalPendingAmount)}</p>
        </div>

        <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-4 shadow-sm flex flex-col justify-between">
          <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Gorjetas Acumuladas</span>
          <p className="text-2xl font-black text-amber-700 mt-2">{formatCurrency(totalTips)}</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm space-y-3">
        <div className="flex items-center space-x-2 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
          <Filter className="w-4 h-4 text-indigo-600" />
          <span>Filtros de Pesquisa</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Kitchen Status Filter */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Estado da Cozinha</label>
            <select
              value={filterKitchenStatus}
              onChange={(e) => setFilterKitchenStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              <option value="todos">Todos os Estados</option>
              <option value="Novo">Novo</option>
              <option value="Em Preparação">Em Preparação</option>
              <option value="Fechado">Fechado</option>
            </select>
          </div>

          {/* Payment Status Filter */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Estado do Pagamento</label>
            <select
              value={filterPaymentStatus}
              onChange={(e) => setFilterPaymentStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              <option value="todos">Todos os Pagamentos</option>
              <option value="pendentes">Apenas Pendentes</option>
              <option value="pagos">Apenas Pagos</option>
            </select>
          </div>

          {/* Payment Method Filter */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Método de Pagamento</label>
            <select
              value={filterPaymentMethod}
              onChange={(e) => setFilterPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              <option value="todos">Todos os Métodos</option>
              <option value="numerario">Numerário</option>
              <option value="mbway">MBWay</option>
            </select>
          </div>
        </div>
      </div>

      {/* Orders List / Cards */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 space-y-2 shadow-sm">
          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="font-bold text-slate-700">Nenhum pedido encontrado.</p>
          <p className="text-xs text-slate-500">Tente ajustar os termos de pesquisa ou os filtros.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOrders.map((order) => {
            const isClosed = order.status === 'Fechado';
            const isPaid = order.paymentStatus === 'Pago';

            return (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  {/* Order Header */}
                  <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xl font-black text-slate-900">
                          {formatOrderNumber(order.orderNumber)}
                        </span>
                        {!order.urgent && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            Sem Urgência
                          </span>
                        )}
                      </div>
                      {order.customerName ? (
                        <span className="text-xs font-bold text-slate-600 block mt-0.5">
                          👤 {order.customerName}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 block mt-0.5">Sem Nome</span>
                      )}
                    </div>

                    <span className="text-[11px] font-semibold text-slate-400">
                      {formatDateTime(order.createdAt)}
                    </span>
                  </div>

                  {/* Badges */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`px-3 py-1 rounded-full font-bold ${
                        order.status === 'Novo'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : order.status === 'Em Preparação'
                          ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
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

                  {/* Items Summary */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1 text-xs max-h-32 overflow-y-auto">
                    {order.items.map((it) => (
                      <div key={it.id} className="flex justify-between text-slate-800">
                        <span className="font-semibold">
                          {it.quantity}x {it.name}
                        </span>
                        <span className="text-slate-500 font-bold">
                          {formatCurrency(it.price * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Financial Breakdown */}
                  <div className="pt-2 space-y-1 text-xs">
                    {order.tip > 0 && (
                      <div className="flex justify-between text-amber-700 font-bold">
                        <span>Gorjeta incluída:</span>
                        <span>+{formatCurrency(order.tip)}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center text-sm font-black pt-1 border-t border-slate-100 text-slate-900">
                      <span>Total:</span>
                      <span className="text-indigo-600 text-lg">
                        {formatCurrency(order.total)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {!isPaid && (
                    <button
                      onClick={() => handleOpenPayment(order)}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-all"
                    >
                      <DollarSign className="w-4 h-4" />
                      <span>Registar Pagamento Agora</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setEditingOrder(order)}
                      className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center space-x-1 border border-slate-200 transition-all"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Editar Pedido</span>
                    </button>

                    <button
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

      {/* EDIT FULL ORDER MODAL */}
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

            {/* Customer Name & Kitchen Status */}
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
                {/* Kitchen Status */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Estado na Cozinha
                  </label>
                  <select
                    value={editingOrder.status}
                    onChange={(e) =>
                      setEditingOrder({
                        ...editingOrder,
                        status: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    <option value="Novo">Novo</option>
                    <option value="Em Preparação">Em Preparação</option>
                    <option value="Fechado">Fechado</option>
                  </select>
                </div>

                {/* Urgency */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Urgência
                  </label>
                  <select
                    value={editingOrder.urgent ? 'urgente' : 'sem_urgencia'}
                    onChange={(e) =>
                      setEditingOrder({
                        ...editingOrder,
                        urgent: e.target.value === 'urgente',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    <option value="urgente">Normal / Prioritário</option>
                    <option value="sem_urgencia">Sem Urgência</option>
                  </select>
                </div>
              </div>

              {/* Payment Status & Method */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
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

              {/* MBWay Account (if MBWay selected) */}
              {editingOrder.paymentMethod === 'MBWay' && mbwayAccounts.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Conta MBWay
                  </label>
                  <select
                    value={editingOrder.mbwayAccountId || ''}
                    onChange={(e) => {
                      const acc = mbwayAccounts.find((a) => a.id === e.target.value);
                      setEditingOrder({
                        ...editingOrder,
                        mbwayAccountId: acc?.id || '',
                        mbwayAccountName: acc?.name || '',
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  >
                    <option value="">-- MBWay Principal --</option>
                    {mbwayAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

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
              <span className="text-xs font-bold text-slate-500">Subtotal Pedido</span>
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
