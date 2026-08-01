import React from 'react';
import {
  UtensilsCrossed,
  CheckSquare,
  Square,
  CheckCircle2,
  ArrowDown,
  Clock,
  Plus,
  Minus
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OrderTimer } from '../components/OrderTimer';
import { formatOrderNumber } from '../lib/format';

export const KitchenPage: React.FC = () => {
  const {
    orders,
    toggleItemDelivered,
    updateItemDeliveredQuantity,
    pushOrderToBack,
    restoreOrderPriority,
  } = useApp();

  // Filter orders for kitchen: ONLY 'Novo' and 'Em Preparação' AND with undelivered products remaining
  const kitchenOrders = orders.filter((o) => {
    if (o.status !== 'Novo' && o.status !== 'Em Preparação') return false;
    return o.items.some((it) => {
      const dQty = it.deliveredQuantity ?? (it.delivered ? it.quantity : 0);
      return dQty < it.quantity;
    });
  });

  // Sort orders:
  // 1. Orders NOT pushed to back come before pushed-to-back orders
  // 2. Normal (urgent = true) before Sem Urgência (urgent = false)
  // 3. Sorted by createdAt asc (older first)
  const sortedKitchenOrders = [...kitchenOrders].sort((a, b) => {
    const aPushed = Boolean(a.pushedToBackAt);
    const bPushed = Boolean(b.pushedToBackAt);

    if (aPushed !== bPushed) {
      return aPushed ? 1 : -1;
    }
    if (aPushed && bPushed) {
      return new Date(a.pushedToBackAt!).getTime() - new Date(b.pushedToBackAt!).getTime();
    }
    if (a.urgent !== b.urgent) {
      return a.urgent ? -1 : 1; // Urgent/Normal first
    }
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  return (
    <div className="space-y-6 pb-24">
      {/* Kitchen Banner */}
      <div className="bg-gradient-to-r from-amber-500/10 via-indigo-500/5 to-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <UtensilsCrossed className="w-7 h-7 text-indigo-600" />
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Ecrã de Cozinha
            </h2>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Marque os produtos à medida que são confecionados. Pode dar baixa parcial de quantidades.
          </p>
        </div>

        <div className="flex items-center space-x-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
          <div className="text-center px-3">
            <span className="text-xs text-slate-500 font-bold">Em Espera</span>
            <p className="text-xl font-black text-amber-600">
              {kitchenOrders.filter((o) => o.status === 'Novo').length}
            </p>
          </div>
          <div className="h-7 w-[1px] bg-slate-200" />
          <div className="text-center px-3">
            <span className="text-xs text-slate-500 font-bold">Em Preparação</span>
            <p className="text-xl font-black text-indigo-600">
              {kitchenOrders.filter((o) => o.status === 'Em Preparação').length}
            </p>
          </div>
        </div>
      </div>

      {/* Orders Grid */}
      {sortedKitchenOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 space-y-3 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto opacity-80" />
          <h3 className="text-lg font-black text-slate-900">Cozinha sem pedidos pendentes!</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Todos os produtos foram confecionados e entregues ao balcão. Novos pedidos aparecerão aqui automaticamente.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedKitchenOrders.map((order) => {
            const undeliveredItemsCount = order.items.filter((it) => {
              const dQty = it.deliveredQuantity ?? (it.delivered ? it.quantity : 0);
              return dQty < it.quantity;
            }).length;

            const isPushedToBack = Boolean(order.pushedToBackAt);

            return (
              <div
                key={order.id}
                className={`rounded-3xl p-5 shadow-sm border flex flex-col justify-between transition-all space-y-4 ${
                  isPushedToBack
                    ? 'bg-amber-50/40 border-amber-200/80 ring-1 ring-amber-400/20'
                    : !order.urgent
                    ? 'bg-slate-50 border-slate-200 opacity-90'
                    : order.status === 'Novo'
                    ? 'bg-white border-amber-300 shadow-amber-500/5'
                    : 'bg-white border-indigo-300 shadow-indigo-500/5'
                }`}
              >
                <div>
                  {/* Order Top Header */}
                  <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-2xl font-black text-slate-900">
                          {formatOrderNumber(order.orderNumber)}
                        </span>
                        {!order.urgent && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-600 border border-slate-200">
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
                        <span className="text-xs font-bold text-slate-700 block mt-1">
                          👤 {order.customerName}
                        </span>
                      ) : null}
                    </div>

                    <OrderTimer createdAt={order.createdAt} />
                  </div>

                  {/* Status Banner */}
                  <div className="flex items-center justify-between my-3 text-xs">
                    <span
                      className={`px-3 py-1 rounded-full font-bold ${
                        order.status === 'Novo'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                      }`}
                    >
                      {order.status}
                    </span>

                    <span className="text-xs font-bold text-slate-500">
                      {undeliveredItemsCount} {undeliveredItemsCount === 1 ? 'item por fazer' : 'itens por fazer'}
                    </span>
                  </div>

                  {/* Checklist of Items with Partial Delivery */}
                  <div className="space-y-2.5 my-4">
                    {order.items.map((item) => {
                      const deliveredQty = item.deliveredQuantity ?? (item.delivered ? item.quantity : 0);
                      const isFullyDelivered = deliveredQty >= item.quantity;
                      const isPartiallyDelivered = deliveredQty > 0 && !isFullyDelivered;

                      return (
                        <div
                          key={item.id}
                          className={`p-3 rounded-2xl border transition-all space-y-2 ${
                            isFullyDelivered
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 opacity-60'
                              : isPartiallyDelivered
                              ? 'bg-amber-50/90 border-amber-300 text-slate-900 shadow-sm'
                              : item.isNewItem
                              ? 'bg-indigo-50/50 border-indigo-300 text-slate-900 shadow-sm'
                              : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            {/* Toggle / Check Icon */}
                            <button
                              type="button"
                              onClick={() => toggleItemDelivered(order.id, item.id)}
                              className="mt-0.5 text-indigo-600 focus:outline-none"
                              title="Toque para alternar quantidade entregue"
                            >
                              {isFullyDelivered ? (
                                <CheckSquare className="w-5 h-5 text-emerald-600" />
                              ) : (
                                <Square className="w-5 h-5 text-slate-400 hover:text-indigo-600" />
                              )}
                            </button>

                            {/* Item details */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  onClick={() => toggleItemDelivered(order.id, item.id)}
                                  className={`font-extrabold text-base cursor-pointer hover:text-indigo-600 ${
                                    isFullyDelivered ? 'line-through text-slate-500' : ''
                                  }`}
                                >
                                  {item.quantity}x {item.name}
                                </span>

                                {item.isNewItem && !isFullyDelivered && (
                                  <span className="px-2 py-0.5 text-[10px] font-black rounded-full bg-amber-500 text-white animate-pulse">
                                    NOVO
                                  </span>
                                )}
                              </div>

                              {/* Delivered progress status badge */}
                              <div className="flex items-center justify-between mt-1">
                                <span
                                  className={`text-[11px] font-extrabold px-2 py-0.5 rounded-lg inline-block ${
                                    isFullyDelivered
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : isPartiallyDelivered
                                      ? 'bg-amber-200/90 text-amber-900 border border-amber-300'
                                      : 'bg-slate-200/70 text-slate-600'
                                  }`}
                                >
                                  {isFullyDelivered
                                    ? `Entregue (${deliveredQty}/${item.quantity})`
                                    : isPartiallyDelivered
                                    ? `Entregue ${deliveredQty} de ${item.quantity} (Parcial)`
                                    : `Pendente (0/${item.quantity})`}
                                </span>

                                {/* Stepper controls for partial delivery */}
                                {item.quantity > 1 && (
                                  <div className="flex items-center space-x-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItemDeliveredQuantity(
                                          order.id,
                                          item.id,
                                          deliveredQty - 1
                                        )
                                      }
                                      disabled={deliveredQty === 0}
                                      className="w-7 h-7 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-30 flex items-center justify-center font-bold text-xs"
                                      title="Dar baixa -1"
                                    >
                                      <Minus className="w-3.5 h-3.5" />
                                    </button>
                                    <span className="text-xs font-black text-slate-900 px-1">
                                      {deliveredQty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItemDeliveredQuantity(
                                          order.id,
                                          item.id,
                                          deliveredQty + 1
                                        )
                                      }
                                      disabled={deliveredQty >= item.quantity}
                                      className="w-7 h-7 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-30 flex items-center justify-center font-bold text-xs shadow-sm"
                                      title="Dar baixa +1"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {item.observation && (
                                <div className="mt-1.5 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold border border-amber-200">
                                  ⚠️ {item.observation}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Footer Controls & Move to End of Queue */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {isPushedToBack ? (
                    <div className="flex items-center justify-between text-xs bg-amber-50 text-amber-900 border border-amber-200 p-2.5 rounded-2xl">
                      <span className="font-bold flex items-center gap-1 text-[11px]">
                        <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        No fim da fila (Em espera)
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
                      className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1.5 border border-slate-200 transition-all active:scale-95"
                    >
                      <ArrowDown className="w-4 h-4 text-slate-500" />
                      <span>Passar p/ Fim da Fila</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
