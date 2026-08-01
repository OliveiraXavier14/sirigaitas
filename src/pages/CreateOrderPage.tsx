import React, { useState } from 'react';
import {
  ArrowLeft,
  ShoppingCart,
  Plus,
  Minus,
  Check,
  CreditCard,
  Banknote,
  Clock,
  CheckCircle,
  DollarSign,
  HeartHandshake,
  Star
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/format';
import { OrderItem, PaymentMethod, PaymentStatus } from '../types';

export const CreateOrderPage: React.FC = () => {
  const {
    products,
    categories,
    mbwayAccounts,
    createOrder,
    setActiveTab,
    toggleProductFavorite,
  } = useApp();

  // Category selection
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');

  // Customer & Urgency
  const [customerName, setCustomerName] = useState<string>('');
  const [isSemUrgencia, setIsSemUrgencia] = useState<boolean>(false);

  // Cart items: { [productId]: { quantity, observation } }
  const [cartItems, setCartItems] = useState<{
    [productId: string]: { quantity: number; observation: string };
  }>({});

  // Payment State at creation
  const [creationPaymentStatus, setCreationPaymentStatus] = useState<PaymentStatus>('Pendente');
  const [creationPaymentMethod, setCreationPaymentMethod] = useState<PaymentMethod>('Numerário');
  const [creationMbwayAccount, setCreationMbwayAccount] = useState<string>('');
  const [creationTip, setCreationTip] = useState<number>(0);
  const [creationCustomTip, setCreationCustomTip] = useState<string>('');

  const [submitting, setSubmitting] = useState<boolean>(false);

  // Filter products by active & category, sorting favorites FIRST
  const activeProducts = products.filter((p) => p.active);
  const favoriteProductsCount = activeProducts.filter((p) => p.isFavorite).length;

  const filteredProducts = activeProducts
    .filter((p) => {
      if (selectedCategory === 'Favoritos') return p.isFavorite;
      if (selectedCategory === 'Todas') return true;
      return p.category === selectedCategory;
    })
    .sort((a, b) => {
      // Favorites appear in first place
      const aFav = Boolean(a.isFavorite);
      const bFav = Boolean(b.isFavorite);
      if (aFav !== bFav) return aFav ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  // Quantity helpers
  const getCartQuantity = (productId: string) => cartItems[productId]?.quantity || 0;
  const getCartObservation = (productId: string) => cartItems[productId]?.observation || '';

  const updateQuantity = (productId: string, delta: number) => {
    setCartItems((prev) => {
      const current = prev[productId]?.quantity || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return {
        ...prev,
        [productId]: {
          quantity: next,
          observation: prev[productId]?.observation || '',
        },
      };
    });
  };

  const setDirectQuantity = (productId: string, val: number) => {
    const qty = Math.max(0, val);
    setCartItems((prev) => {
      if (qty === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return {
        ...prev,
        [productId]: {
          quantity: qty,
          observation: prev[productId]?.observation || '',
        },
      };
    });
  };

  const setObservation = (productId: string, obs: string) => {
    setCartItems((prev) => {
      const current = prev[productId]?.quantity || 0;
      if (current === 0) return prev;
      return {
        ...prev,
        [productId]: {
          ...prev[productId],
          observation: obs,
        },
      };
    });
  };

  // Cart item calculation
  let cartSubtotal = 0;
  const cartItemList: OrderItem[] = [];
  Object.entries(cartItems).forEach(([productId, rawData]) => {
    const data = rawData as { quantity: number; observation: string };
    const prod = activeProducts.find((p) => p.id === productId);
    if (prod && data.quantity > 0) {
      cartSubtotal += prod.price * data.quantity;
      cartItemList.push({
        id: `item_${Date.now()}_${productId}`,
        productId: prod.id,
        name: prod.name,
        category: prod.category,
        price: prod.price,
        quantity: data.quantity,
        observation: data.observation.trim(),
        delivered: false,
      });
    }
  });

  const currentCreationTipValue = creationCustomTip
    ? parseFloat(creationCustomTip.replace(',', '.')) || 0
    : creationTip;
  const creationTotal = cartSubtotal + currentCreationTipValue;

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItemList.length === 0 || submitting) return;

    setSubmitting(true);
    try {
      const mbAcc = mbwayAccounts.find((a) => a.id === creationMbwayAccount) || mbwayAccounts[0];

      await createOrder({
        customerName,
        items: cartItemList,
        subtotal: cartSubtotal,
        urgent: !isSemUrgencia,
        paymentStatus: creationPaymentStatus,
        paymentMethod: creationPaymentStatus === 'Pago' ? creationPaymentMethod : undefined,
        mbwayAccount:
          creationPaymentStatus === 'Pago' && creationPaymentMethod === 'MBWay'
            ? { id: mbAcc?.id || '', name: mbAcc?.name || 'MBWay' }
            : undefined,
        tip: currentCreationTipValue,
      });

      // Navigate back to counter page
      setActiveTab('balcao');
    } catch (err) {
      console.error(err);
      alert('Erro ao criar pedido. Por favor tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-28 sm:pb-32">
      {/* Top Navigation & Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center space-x-2.5 sm:space-x-3">
          <button
            type="button"
            onClick={() => setActiveTab('balcao')}
            className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-sm transition-all active:scale-95"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
              <ShoppingCart className="w-6 h-6 sm:w-7 sm:h-7 text-indigo-600" />
              <span>Criar Novo Pedido</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 hidden sm:block">
              Selecione os produtos e configure os dados de pagamento.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('balcao')}
          className="hidden sm:inline-flex px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 transition-all"
        >
          Voltar aos Pedidos do Balcão
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        
        {/* LEFT COLUMN: Product Catalog Selector (7 Cols) */}
        <div className="lg:col-span-7 space-y-3 sm:space-y-4">
          
          {/* Category Tabs with horizontal scroll / overflow for mobile & tablet */}
          <div className="w-full max-w-full overflow-x-auto flex items-center space-x-1.5 sm:space-x-2 pb-2 pt-0.5 flex-nowrap touch-pan-x scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
            <button
              type="button"
              onClick={() => setSelectedCategory('Todas')}
              className={`px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold whitespace-nowrap shrink-0 transition-all shadow-sm ${
                selectedCategory === 'Todas'
                  ? 'bg-indigo-600 text-white shadow-indigo-600/20'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Todas ({activeProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedCategory('Favoritos')}
              className={`px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold whitespace-nowrap shrink-0 transition-all shadow-sm flex items-center space-x-1 sm:space-x-1.5 ${
                selectedCategory === 'Favoritos'
                  ? 'bg-amber-500 text-slate-950 font-black shadow-amber-500/20'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current text-amber-500" />
              <span>Favoritos ({favoriteProductsCount})</span>
            </button>
            {categories.map((cat) => {
              const count = activeProducts.filter((p) => p.category === cat.name).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs font-bold whitespace-nowrap shrink-0 transition-all shadow-sm ${
                    selectedCategory === cat.name
                      ? 'bg-indigo-600 text-white shadow-indigo-600/20'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          {/* Product Grid - Scrollable list for fast order creation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 max-h-[480px] sm:max-h-[640px] overflow-y-auto pr-1.5 touch-pan-y scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
            {filteredProducts.map((product) => {
              const qty = getCartQuantity(product.id);
              const obs = getCartObservation(product.id);

              return (
                <div
                  key={product.id}
                  className={`p-3 sm:p-4 rounded-2xl sm:rounded-3xl border transition-all flex flex-col justify-between relative ${
                    qty > 0
                      ? 'bg-indigo-50/50 border-indigo-200 shadow-sm'
                      : product.isFavorite
                      ? 'bg-amber-50/30 border-amber-200/80 hover:border-amber-300 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-start space-x-1.5 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleProductFavorite(product.id, product.isFavorite)}
                          className="mt-0.5 p-0.5 sm:p-1 rounded-lg hover:bg-slate-100 transition-all shrink-0 active:scale-90"
                          title={product.isFavorite ? 'Remover dos favoritos' : 'Marcar como favorito'}
                        >
                          <Star
                            className={`w-4 h-4 sm:w-5 sm:h-5 transition-colors ${
                              product.isFavorite
                                ? 'text-amber-500 fill-amber-400'
                                : 'text-slate-300 hover:text-amber-400 fill-none'
                            }`}
                          />
                        </button>
                        <h4 className="font-bold text-slate-900 text-sm sm:text-base leading-tight sm:leading-snug break-words">
                          {product.name}
                        </h4>
                      </div>
                      <span className="text-indigo-600 font-black text-sm sm:text-base whitespace-nowrap shrink-0">
                        {formatCurrency(product.price)}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full inline-block">
                        {product.category}
                      </span>
                      {product.isFavorite && (
                        <span className="text-[9px] sm:text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full inline-flex items-center space-x-1">
                          <Star className="w-2.5 h-2.5 fill-current text-amber-500" />
                          <span>Favorito</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quantity controls */}
                  <div className="mt-2.5 pt-2.5 sm:mt-3 sm:pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, -1)}
                        disabled={qty === 0}
                        className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-slate-100 hover:bg-slate-200 disabled:opacity-30 active:scale-95 text-slate-700 font-extrabold flex items-center justify-center transition-all border border-slate-200"
                      >
                        <Minus className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>

                      <input
                        type="number"
                        min="0"
                        value={qty}
                        onChange={(e) => setDirectQuantity(product.id, parseInt(e.target.value) || 0)}
                        className="w-12 sm:w-16 h-9 sm:h-11 text-center font-black text-base sm:text-lg text-slate-900 bg-white border border-slate-200 rounded-xl sm:rounded-2xl focus:outline-none focus:border-indigo-500 shadow-inner"
                      />

                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, 1)}
                        className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-extrabold flex items-center justify-center transition-all shadow-md shadow-indigo-600/20"
                      >
                        <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </div>

                    {qty > 0 && (
                      <input
                        type="text"
                        placeholder="Observação (ex: Sem cebola, Extra molho)"
                        value={obs}
                        onChange={(e) => setObservation(product.id, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg sm:rounded-xl bg-white border border-indigo-200 text-xs text-indigo-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Order Summary & Checkout Form (5 Cols) */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleCreateOrder}
            className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-5"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
                  <ShoppingCart className="w-5 h-5 text-indigo-600" />
                  <span>Resumo do Pedido</span>
                </h3>
                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                  {cartItemList.length} {cartItemList.length === 1 ? 'item' : 'itens'}
                </span>
              </div>

              {/* Customer Name & Urgency */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome do Cliente (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="ex: João Silva, Mesa 4"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <label className="flex items-center space-x-2.5 cursor-pointer select-none bg-slate-50 p-2.5 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all">
                  <input
                    type="checkbox"
                    checked={isSemUrgencia}
                    onChange={(e) => setIsSemUrgencia(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-white border-slate-300"
                  />
                  <span className="text-xs font-bold text-slate-700">
                    Sem Urgência (Entra no fim da fila da cozinha)
                  </span>
                </label>
              </div>

              {/* Cart Itemized List */}
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1 border-t border-b border-slate-100 py-3">
                {cartItemList.length === 0 ? (
                  <div className="py-6 text-center text-slate-400 text-xs font-medium">
                    Nenhum produto selecionado.
                  </div>
                ) : (
                  cartItemList.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {item.quantity}x {item.name}
                        </div>
                        {item.observation && (
                          <div className="text-[11px] text-amber-700 font-semibold italic mt-0.5">
                            "{item.observation}"
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-indigo-600">
                          {formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* PAYMENT SECTION AT CREATION */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-600" />
                    <span>Pagamento do Pedido</span>
                  </span>
                </div>

                {/* Status Toggle: Pendente vs Pago */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCreationPaymentStatus('Pendente')}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all border flex items-center justify-center space-x-1.5 ${
                      creationPaymentStatus === 'Pendente'
                        ? 'bg-amber-100 text-amber-800 border-amber-300 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Pendente</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCreationPaymentStatus('Pago')}
                    className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all border flex items-center justify-center space-x-1.5 ${
                      creationPaymentStatus === 'Pago'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Já Pago Agora</span>
                  </button>
                </div>

                {/* If Paid: Payment Method & Account */}
                {creationPaymentStatus === 'Pago' && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                        Método de Pagamento
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setCreationPaymentMethod('Numerário')}
                          className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center space-x-1.5 transition-all ${
                            creationPaymentMethod === 'Numerário'
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          <Banknote className="w-4 h-4 text-emerald-400" />
                          <span>Numerário</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setCreationPaymentMethod('MBWay')}
                          className={`py-2 rounded-xl text-xs font-bold border flex items-center justify-center space-x-1.5 transition-all ${
                            creationPaymentMethod === 'MBWay'
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          <CreditCard className="w-4 h-4 text-indigo-200" />
                          <span>MBWay</span>
                        </button>
                      </div>
                    </div>

                    {creationPaymentMethod === 'MBWay' && mbwayAccounts.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                          Conta MBWay
                        </label>
                        <select
                          value={creationMbwayAccount}
                          onChange={(e) => setCreationMbwayAccount(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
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
                  </div>
                )}

                {/* Tip Option */}
                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <HeartHandshake className="w-3.5 h-3.5 text-amber-500" />
                      <span>Gorjeta</span>
                    </span>
                    {currentCreationTipValue > 0 && (
                      <span className="text-amber-700 font-extrabold text-xs">
                        +{formatCurrency(currentCreationTipValue)}
                      </span>
                    )}
                  </label>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[0, 0.5, 1, 2].map((tipVal) => (
                      <button
                        key={tipVal}
                        type="button"
                        onClick={() => {
                          setCreationTip(tipVal);
                          setCreationCustomTip('');
                        }}
                        className={`py-1.5 rounded-lg text-xs font-extrabold border transition-all ${
                          creationTip === tipVal && !creationCustomTip
                            ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {tipVal === 0 ? '0€' : `${tipVal}€`}
                      </button>
                    ))}

                    <input
                      type="text"
                      placeholder="Outro"
                      value={creationCustomTip}
                      onChange={(e) => {
                        setCreationCustomTip(e.target.value);
                        setCreationTip(0);
                      }}
                      className="px-1.5 py-1.5 rounded-lg bg-white border border-slate-200 text-center text-xs font-bold text-amber-800 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Total & Finalize Button */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Subtotal</span>
                  <span className="font-semibold">{formatCurrency(cartSubtotal)}</span>
                </div>
                {currentCreationTipValue > 0 && (
                  <div className="flex items-center justify-between text-xs text-amber-700 font-semibold">
                    <span>Gorjeta</span>
                    <span>+{formatCurrency(currentCreationTipValue)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                  <span className="font-bold text-slate-900 text-sm">Total Final</span>
                  <span className="text-2xl font-black text-indigo-600">
                    {formatCurrency(creationTotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={cartItemList.length === 0 || submitting}
                className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-40 text-white font-black text-base tracking-wide shadow-lg shadow-indigo-600/20 flex items-center justify-center space-x-2 transition-all active:scale-95"
              >
                <span>{submitting ? 'A criar pedido...' : 'Confirmar e Criar Pedido'}</span>
                <Check className="w-5 h-5 stroke-[3]" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
