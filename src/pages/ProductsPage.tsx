import React, { useState } from 'react';
import { Package, Plus, Edit3, Trash2, Power, Tag, Check, XCircle, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../lib/format';
import { Product } from '../types';

export const ProductsPage: React.FC = () => {
  const {
    products,
    categories,
    addProduct,
    updateProduct,
    toggleProductActive,
    toggleProductFavorite,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'produtos' | 'categorias'>('produtos');

  // Product Modal State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isCreatingProduct, setIsCreatingProduct] = useState<boolean>(false);
  const [prodName, setProdName] = useState<string>('');
  const [prodCategory, setProdCategory] = useState<string>('');
  const [prodPrice, setProdPrice] = useState<string>('');

  // Category Modal State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catNameInput, setCatNameInput] = useState<string>('');
  const [newCatInput, setNewCatInput] = useState<string>('');

  // Open Create Product Modal
  const handleOpenCreateProduct = () => {
    setProdName('');
    setProdCategory(categories[0]?.name || 'Bebidas');
    setProdPrice('');
    setIsCreatingProduct(true);
  };

  // Open Edit Product Modal
  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProdName(prod.name);
    setProdCategory(prod.category);
    setProdPrice(prod.price.toString().replace('.', ','));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodPrice) return;

    const numericPrice = parseFloat(prodPrice.replace(',', '.')) || 0;

    if (isCreatingProduct) {
      await addProduct({
        name: prodName.trim(),
        category: prodCategory || categories[0]?.name || 'Geral',
        price: numericPrice,
        active: true,
      });
    } else if (editingProduct) {
      await updateProduct(editingProduct.id, {
        name: prodName.trim(),
        category: prodCategory,
        price: numericPrice,
      });
    }

    setIsCreatingProduct(false);
    setEditingProduct(null);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatInput.trim()) return;
    await addCategory(newCatInput);
    setNewCatInput('');
  };

  const handleUpdateCategory = async (id: string) => {
    if (!catNameInput.trim()) return;
    await updateCategory(id, catNameInput);
    setEditingCatId(null);
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Header & Section Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <Package className="w-7 h-7 text-amber-500" />
            <span>Gestão de Produtos e Categorias</span>
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Gerite a lista de produtos do menu e edite as categorias disponíveis.
          </p>
        </div>

        {/* Tab switch buttons */}
        <div className="flex items-center space-x-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveTab('produtos')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'produtos'
                ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Produtos ({products.length})
          </button>

          <button
            onClick={() => setActiveTab('categorias')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'categorias'
                ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Categorias ({categories.length})
          </button>
        </div>
      </div>

      {/* PRODUCTS TAB */}
      {activeTab === 'produtos' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">
              Lista de Produtos ({products.length})
            </h3>

            <button
              onClick={handleOpenCreateProduct}
              className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center space-x-1.5 shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Adicionar Produto</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <div
                key={product.id}
                className={`p-4 rounded-3xl border transition-all flex flex-col justify-between ${
                  product.active
                    ? 'bg-slate-900 border-slate-800 shadow-lg'
                    : 'bg-slate-950/60 border-slate-900 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-bold text-white text-base leading-tight">
                      {product.name}
                    </h4>
                    <span className="text-amber-400 font-extrabold text-base whitespace-nowrap">
                      {formatCurrency(product.price)}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 mt-2">
                    <span className="text-[11px] font-semibold text-slate-300 bg-slate-800 px-2.5 py-0.5 rounded-lg">
                      {product.category}
                    </span>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        product.active
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                          : 'bg-red-500/15 text-red-400 border border-red-500/20'
                      }`}
                    >
                      {product.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 pt-4 mt-3 border-t border-slate-800">
                  <button
                    onClick={() => toggleProductFavorite(product.id, product.isFavorite)}
                    title={product.isFavorite ? 'Remover dos favoritos' : 'Marcar como favorito'}
                    className={`p-2 rounded-xl font-bold text-xs flex items-center justify-center border transition-all ${
                      product.isFavorite
                        ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        : 'bg-slate-800 hover:bg-slate-750 text-slate-400 border-slate-700'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${product.isFavorite ? 'fill-amber-400' : 'fill-none'}`} />
                  </button>

                  <button
                    onClick={() => handleOpenEditProduct(product)}
                    className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-bold text-xs flex items-center justify-center space-x-1 border border-slate-700 transition-all"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Editar</span>
                  </button>

                  <button
                    onClick={() => toggleProductActive(product.id, product.active)}
                    title={product.active ? 'Desativar produto' : 'Ativar produto'}
                    className={`p-2 rounded-xl font-bold text-xs flex items-center justify-center border transition-all ${
                      product.active
                        ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                    }`}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categorias' && (
        <div className="space-y-6">
          {/* Add Category Form */}
          <form
            onSubmit={handleAddCategory}
            className="bg-slate-900 border border-slate-800 p-5 rounded-3xl shadow-lg flex flex-col sm:flex-row items-center gap-3"
          >
            <div className="flex-1 w-full">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                Nova Categoria
              </label>
              <input
                type="text"
                placeholder="ex: Petiscos, Grelhados"
                value={newCatInput}
                onChange={(e) => setNewCatInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="submit"
              disabled={!newCatInput.trim()}
              className="w-full sm:w-auto mt-auto py-2.5 px-6 rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-sm flex items-center justify-center space-x-1.5 shadow-md"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Adicionar Categoria</span>
            </button>
          </form>

          {/* Categories List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const count = products.filter((p) => p.category === cat.name).length;

              return (
                <div
                  key={cat.id}
                  className="bg-slate-900 border border-slate-800 p-4 rounded-3xl shadow flex items-center justify-between"
                >
                  {editingCatId === cat.id ? (
                    <div className="flex items-center space-x-2 w-full">
                      <input
                        type="text"
                        value={catNameInput}
                        onChange={(e) => setCatNameInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-amber-500 text-xs text-white"
                      />
                      <button
                        onClick={() => handleUpdateCategory(cat.id)}
                        className="p-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <h4 className="font-bold text-white text-sm flex items-center space-x-1.5">
                          <Tag className="w-3.5 h-3.5 text-amber-400" />
                          <span>{cat.name}</span>
                        </h4>
                        <span className="text-xs text-slate-400">
                          {count} {count === 1 ? 'produto' : 'produtos'}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setCatNameInput(cat.name);
                          }}
                          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Eliminar a categoria "${cat.name}"?`)) {
                              deleteCategory(cat.id);
                            }
                          }}
                          className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CREATE / EDIT PRODUCT MODAL */}
      {(isCreatingProduct || editingProduct) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-slate-100 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">
                {isCreatingProduct ? 'Novo Produto' : 'Editar Produto'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingProduct(false);
                  setEditingProduct(null);
                }}
                className="p-1 text-slate-400 hover:text-white"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Nome do Produto
              </label>
              <input
                type="text"
                required
                placeholder="ex: Bifana no Pão"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Categoria
              </label>
              <select
                value={prodCategory}
                onChange={(e) => setProdCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Preço (€)
              </label>
              <input
                type="text"
                required
                placeholder="ex: 3,50"
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-950 border border-slate-800 text-slate-100 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsCreatingProduct(false);
                  setEditingProduct(null);
                }}
                className="px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
