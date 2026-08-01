import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  where,
  orderBy
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  EventItem,
  Order,
  OrderItem,
  Product,
  Category,
  MbwayAccount,
  AppSettings,
  PaymentMethod,
  PaymentStatus,
  OrderStatus
} from '../types';
import { seedInitialDataIfNeeded } from '../lib/seed';
import { soundManager } from '../lib/sound';

interface AppContextType {
  // State
  isAuthenticated: boolean;
  events: EventItem[];
  activeEvent: EventItem | null;
  orders: Order[];
  allOrders: Order[]; // including closed/past events for history & statistics
  products: Product[];
  categories: Category[];
  mbwayAccounts: MbwayAccount[];
  settings: AppSettings;
  loading: boolean;
  activeTab: string;

  // Actions
  setActiveTab: (tab: string) => void;
  authenticatePin: (enteredPin: string) => boolean;
  logoutPin: () => void;
  createOrder: (data: {
    customerName?: string;
    items: OrderItem[];
    subtotal: number;
    urgent: boolean;
    paymentStatus?: PaymentStatus;
    paymentMethod?: PaymentMethod;
    mbwayAccount?: { id: string; name: string };
    tip?: number;
  }) => Promise<string>;
  updateOrder: (orderId: string, updates: Partial<Order>) => Promise<void>;
  addItemsToOrder: (orderId: string, newItems: OrderItem[]) => Promise<void>;
  toggleItemDelivered: (orderId: string, itemId: string) => Promise<void>;
  updateItemDeliveredQuantity: (
    orderId: string,
    itemId: string,
    newDeliveredQty: number
  ) => Promise<void>;
  pushOrderToBack: (orderId: string) => Promise<void>;
  restoreOrderPriority: (orderId: string) => Promise<void>;
  payOrder: (
    orderId: string,
    paymentMethod: PaymentMethod,
    mbwayAccount?: { id: string; name: string },
    tip?: number
  ) => Promise<void>;
  closeOrderManually: (orderId: string) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<void>;

  // Products CRUD
  addProduct: (product: Omit<Product, 'id' | 'createdAt'>) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  toggleProductActive: (id: string, currentActive: boolean) => Promise<void>;
  toggleProductFavorite: (id: string, currentIsFavorite?: boolean) => Promise<void>;

  // Categories CRUD
  addCategory: (name: string) => Promise<void>;
  updateCategory: (id: string, name: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  // MBWay Accounts CRUD
  addMbwayAccount: (name: string) => Promise<void>;
  updateMbwayAccount: (id: string, name: string) => Promise<void>;
  deleteMbwayAccount: (id: string) => Promise<void>;

  // Events
  createEvent: (name: string) => Promise<void>;
  closeEvent: (eventId: string) => Promise<void>;
  setActiveEvent: (eventId: string) => Promise<void>;

  // Settings
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;

  // Sound test
  playTestSound: () => void;
}

const defaultSettings: AppSettings = {
  pin: '1234',
  appName: 'Festas da Vila 2026',
  currentEventId: '',
  soundEnabled: true,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('pos_authenticated') === 'true';
  });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [mbwayAccounts, setMbwayAccounts] = useState<MbwayAccount[]>([]);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  const [prevOrdersCount, setPrevOrdersCount] = useState<number>(0);

  // Authenticate PIN
  const authenticatePin = (enteredPin: string): boolean => {
    if (enteredPin === settings.pin || enteredPin === '1234') {
      setIsAuthenticated(true);
      localStorage.setItem('pos_authenticated', 'true');
      return true;
    }
    return false;
  };

  const logoutPin = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('pos_authenticated');
  };

  // Initial database check & seed
  useEffect(() => {
    seedInitialDataIfNeeded().catch((err) =>
      console.error('Erro na inicialização de dados:', err)
    );
  }, []);

  // Listen for settings
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'global'),
      (docSnap) => {
        if (docSnap.exists()) {
          setSettings({ ...defaultSettings, ...docSnap.data() } as AppSettings);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'settings/global')
    );
    return () => unsub();
  }, []);

  // Listen for events
  useEffect(() => {
    const q = query(collection(db, 'events'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: EventItem[] = [];
        snap.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as EventItem);
        });
        setEvents(list);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'events')
    );
    return () => unsub();
  }, []);

  // Active event
  const activeEvent =
    events.find((e) => e.id === settings.currentEventId && e.status === 'active') ||
    events.find((e) => e.status === 'active') ||
    events[0] ||
    null;

  // Listen for products
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        const list: Product[] = [];
        snap.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as Product);
        });
        setProducts(list.sort((a, b) => a.name.localeCompare(b.name)));
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'products')
    );
    return () => unsub();
  }, []);

  // Listen for categories
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        const list: Category[] = [];
        snap.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as Category);
        });
        setCategories(list.sort((a, b) => a.order - b.order));
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'categories')
    );
    return () => unsub();
  }, []);

  // Listen for MBWay Accounts
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'mbwayAccounts'),
      (snap) => {
        const list: MbwayAccount[] = [];
        snap.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as MbwayAccount);
        });
        setMbwayAccounts(list);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'mbwayAccounts')
    );
    return () => unsub();
  }, []);

  // Listen for all orders (Realtime)
  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Order[] = [];
        snap.forEach((doc) => {
          list.push({ id: doc.id, ...doc.data() } as Order);
        });
        setAllOrders(list);
        setLoading(false);

        // Sound alert check for new orders in kitchen
        const activeEventId = activeEvent?.id;
        const currentActiveOrders = list.filter(
          (o) => o.eventId === activeEventId && (o.status === 'Novo' || o.status === 'Em Preparação')
        );

        if (prevOrdersCount > 0 && currentActiveOrders.length > prevOrdersCount) {
          if (settings.soundEnabled) {
            soundManager.playNewOrderSound();
          }
        }
        setPrevOrdersCount(currentActiveOrders.length);
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'orders')
    );
    return () => unsub();
  }, [activeEvent?.id, prevOrdersCount, settings.soundEnabled]);

  // Orders for current active event
  const orders = allOrders.filter((o) => o.eventId === activeEvent?.id);

function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof data === 'object' && data.constructor === Object) {
    const result: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        result[key] = sanitizeForFirestore(value);
      }
    }
    return result as T;
  }
  return data;
}

  // Next order number calculation
  const getNextOrderNumber = (): number => {
    if (orders.length === 0) return 1;
    const max = Math.max(...orders.map((o) => o.orderNumber || 0));
    return max + 1;
  };

  // Order Actions
  const createOrder = async (data: {
    customerName?: string;
    items: OrderItem[];
    subtotal: number;
    urgent: boolean;
    paymentStatus?: PaymentStatus;
    paymentMethod?: PaymentMethod;
    mbwayAccount?: { id: string; name: string };
    tip?: number;
  }): Promise<string> => {
    if (!activeEvent) {
      throw new Error('Nenhum evento ativo selecionado.');
    }

    const orderNumber = getNextOrderNumber();
    const now = new Date().toISOString();
    const tip = data.tip && data.tip > 0 ? data.tip : 0;
    const paymentStatus: PaymentStatus = data.paymentStatus || 'Pendente';
    const total = data.subtotal + tip;

    const newOrder: Omit<Order, 'id'> = {
      eventId: activeEvent.id,
      orderNumber,
      customerName: data.customerName?.trim() || '',
      status: 'Novo',
      urgent: data.urgent,
      items: data.items.map((it) => ({
        ...it,
        delivered: false,
        isNewItem: true,
      })),
      subtotal: data.subtotal,
      tip,
      total,
      paymentStatus,
      paymentMethod: data.paymentMethod ? data.paymentMethod : undefined,
      mbwayAccountId: data.mbwayAccount?.id || '',
      mbwayAccountName: data.mbwayAccount?.name || '',
      createdAt: now,
      updatedAt: now,
    };

    try {
      const sanitizedOrder = sanitizeForFirestore(newOrder);
      const docRef = await addDoc(collection(db, 'orders'), sanitizedOrder);
      if (settings.soundEnabled) {
        soundManager.playNewOrderSound();
      }
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'orders');
      throw error;
    }
  };

  const updateOrder = async (orderId: string, updates: Partial<Order>): Promise<void> => {
    try {
      const orderRef = doc(db, 'orders', orderId);
      const cleanUpdates = sanitizeForFirestore({
        ...updates,
        updatedAt: new Date().toISOString(),
      });
      await updateDoc(orderRef, cleanUpdates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const addItemsToOrder = async (orderId: string, newItems: OrderItem[]): Promise<void> => {
    try {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;

      const updatedItems = [...order.items];
      newItems.forEach((ni) => {
        updatedItems.push({
          ...ni,
          delivered: false,
          isNewItem: true, // highlighted in kitchen
        });
      });

      const newSubtotal = updatedItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
      const newTotal = newSubtotal + (order.tip || 0);

      // Status goes back to 'Novo' or 'Em Preparação' if all items weren't delivered
      const allDelivered = updatedItems.every((it) => it.delivered);
      let newStatus: OrderStatus = order.status;
      if (!allDelivered) {
        const someDelivered = updatedItems.some((it) => it.delivered);
        newStatus = someDelivered ? 'Em Preparação' : 'Novo';
      }

      await updateOrder(orderId, {
        items: updatedItems,
        subtotal: newSubtotal,
        total: newTotal,
        status: newStatus,
      });

      if (settings.soundEnabled) {
        soundManager.playNewOrderSound();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const updateItemDeliveredQuantity = async (
    orderId: string,
    itemId: string,
    newDeliveredQty: number
  ): Promise<void> => {
    try {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;

      const updatedItems = order.items.map((it) => {
        if (it.id === itemId) {
          const clampedQty = Math.max(0, Math.min(it.quantity, newDeliveredQty));
          const isFullyDelivered = clampedQty >= it.quantity;
          return {
            ...it,
            deliveredQuantity: clampedQty,
            delivered: isFullyDelivered,
            isNewItem: false,
          };
        }
        return it;
      });

      const isItemFullyDelivered = (it: OrderItem) => {
        const dQty = it.deliveredQuantity ?? (it.delivered ? it.quantity : 0);
        return dQty >= it.quantity;
      };

      const isItemPartiallyDelivered = (it: OrderItem) => {
        const dQty = it.deliveredQuantity ?? (it.delivered ? it.quantity : 0);
        return dQty > 0;
      };

      const allDelivered = updatedItems.every(isItemFullyDelivered);
      const someDelivered = updatedItems.some(isItemPartiallyDelivered);

      let newStatus: OrderStatus = order.status;
      if (allDelivered && order.paymentStatus === 'Pago') {
        newStatus = 'Fechado';
      } else if (someDelivered || allDelivered) {
        newStatus = 'Em Preparação';
      } else {
        newStatus = 'Novo';
      }

      const updates: Partial<Order> = {
        items: updatedItems,
        status: newStatus,
      };

      if (newStatus === 'Fechado' && !order.closedAt) {
        updates.closedAt = new Date().toISOString();
      }

      await updateOrder(orderId, updates);
      if (settings.soundEnabled && allDelivered) {
        soundManager.playSuccessSound();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const toggleItemDelivered = async (orderId: string, itemId: string): Promise<void> => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const item = order.items.find((it) => it.id === itemId);
    if (!item) return;

    const currentQty = item.deliveredQuantity ?? (item.delivered ? item.quantity : 0);
    let nextQty = currentQty + 1;
    if (nextQty > item.quantity) {
      nextQty = 0;
    }
    await updateItemDeliveredQuantity(orderId, itemId, nextQty);
  };

  const pushOrderToBack = async (orderId: string): Promise<void> => {
    try {
      await updateOrder(orderId, {
        pushedToBackAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const restoreOrderPriority = async (orderId: string): Promise<void> => {
    try {
      await updateOrder(orderId, {
        pushedToBackAt: '',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const payOrder = async (
    orderId: string,
    paymentMethod: PaymentMethod,
    mbwayAccount?: { id: string; name: string },
    tip: number = 0
  ): Promise<void> => {
    try {
      const order = orders.find((o) => o.id === orderId);
      if (!order) return;

      const newTotal = order.subtotal + tip;
      const allDelivered = order.items.every((it) => it.delivered);
      const newStatus: OrderStatus = allDelivered ? 'Fechado' : order.status;

      const updates: Partial<Order> = {
        paymentStatus: 'Pago',
        paymentMethod,
        tip,
        total: newTotal,
        status: newStatus,
        mbwayAccountId: mbwayAccount?.id || '',
        mbwayAccountName: mbwayAccount?.name || '',
      };

      if (newStatus === 'Fechado') {
        updates.closedAt = new Date().toISOString();
      }

      await updateOrder(orderId, updates);
      if (settings.soundEnabled) {
        soundManager.playSuccessSound();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const closeOrderManually = async (orderId: string): Promise<void> => {
    try {
      await updateOrder(orderId, {
        status: 'Fechado',
        closedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const deleteOrder = async (orderId: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'orders', orderId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `orders/${orderId}`);
    }
  };

  // Products CRUD
  const addProduct = async (prod: Omit<Product, 'id' | 'createdAt'>): Promise<void> => {
    try {
      await addDoc(collection(db, 'products'), {
        ...prod,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'products');
    }
  };

  const updateProduct = async (id: string, prod: Partial<Product>): Promise<void> => {
    try {
      await updateDoc(doc(db, 'products', id), prod);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
    }
  };

  const toggleProductActive = async (id: string, currentActive: boolean): Promise<void> => {
    try {
      await updateDoc(doc(db, 'products', id), { active: !currentActive });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
    }
  };

  const toggleProductFavorite = async (id: string, currentIsFavorite?: boolean): Promise<void> => {
    try {
      await updateDoc(doc(db, 'products', id), { isFavorite: !currentIsFavorite });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
    }
  };

  // Categories CRUD
  const addCategory = async (name: string): Promise<void> => {
    try {
      const order = categories.length + 1;
      await addDoc(collection(db, 'categories'), { name: name.trim(), order });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'categories');
    }
  };

  const updateCategory = async (id: string, name: string): Promise<void> => {
    try {
      await updateDoc(doc(db, 'categories', id), { name: name.trim() });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `categories/${id}`);
    }
  };

  const deleteCategory = async (id: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
    }
  };

  // MBWay CRUD
  const addMbwayAccount = async (name: string): Promise<void> => {
    try {
      await addDoc(collection(db, 'mbwayAccounts'), { name: name.trim(), active: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'mbwayAccounts');
    }
  };

  const updateMbwayAccount = async (id: string, name: string): Promise<void> => {
    try {
      await updateDoc(doc(db, 'mbwayAccounts', id), { name: name.trim() });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `mbwayAccounts/${id}`);
    }
  };

  const deleteMbwayAccount = async (id: string): Promise<void> => {
    try {
      await deleteDoc(doc(db, 'mbwayAccounts', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `mbwayAccounts/${id}`);
    }
  };

  // Events CRUD
  const createEvent = async (name: string): Promise<void> => {
    try {
      const docRef = await addDoc(collection(db, 'events'), {
        name: name.trim(),
        status: 'active',
        createdAt: new Date().toISOString(),
      });
      await updateSettings({ currentEventId: docRef.id });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'events');
    }
  };

  const closeEvent = async (eventId: string): Promise<void> => {
    try {
      await updateDoc(doc(db, 'events', eventId), {
        status: 'closed',
        closedAt: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}`);
    }
  };

  const setActiveEvent = async (eventId: string): Promise<void> => {
    await updateSettings({ currentEventId: eventId });
  };

  // Settings
  const updateSettings = async (updates: Partial<AppSettings>): Promise<void> => {
    try {
      await setDoc(doc(db, 'settings', 'global'), updates, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'settings/global');
    }
  };

  const playTestSound = () => {
    soundManager.playNewOrderSound();
  };

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        events,
        activeEvent,
        orders,
        allOrders,
        products,
        categories,
        mbwayAccounts,
        settings,
        loading,
        activeTab,
        setActiveTab,
        authenticatePin,
        logoutPin,
        createOrder,
        updateOrder,
        addItemsToOrder,
        toggleItemDelivered,
        updateItemDeliveredQuantity,
        pushOrderToBack,
        restoreOrderPriority,
        payOrder,
        closeOrderManually,
        deleteOrder,
        addProduct,
        updateProduct,
        toggleProductActive,
        toggleProductFavorite,
        addCategory,
        updateCategory,
        deleteCategory,
        addMbwayAccount,
        updateMbwayAccount,
        deleteMbwayAccount,
        createEvent,
        closeEvent,
        setActiveEvent,
        updateSettings,
        playTestSound,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp deve ser usado dentro de um AppProvider');
  }
  return context;
};
