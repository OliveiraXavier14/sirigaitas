import { collection, getDocs, addDoc, setDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export async function seedInitialDataIfNeeded() {
  try {
    // Check if products collection is empty
    const productsSnap = await getDocs(collection(db, 'products'));
    if (!productsSnap.empty) {
      return; // Data already exists
    }

    console.log('A semear dados iniciais da Festa da Vila...');

    // 1. Initial Event
    const eventRef = await addDoc(collection(db, 'events'), {
      name: 'Festas da Vila 2026',
      status: 'active',
      createdAt: new Date().toISOString(),
    });

    // 2. Initial Settings
    await setDoc(doc(db, 'settings', 'global'), {
      pin: '1234',
      appName: 'Festas da Vila 2026',
      currentEventId: eventRef.id,
      soundEnabled: true,
    });

    // 3. Categories
    const categoriesData = [
      { name: 'Bebidas', order: 1 },
      { name: 'Sandes', order: 2 },
      { name: 'Sopas', order: 3 },
      { name: 'Grelhados', order: 4 },
      { name: 'Sobremesas', order: 5 },
      { name: 'Café', order: 6 },
    ];
    for (const cat of categoriesData) {
      await addDoc(collection(db, 'categories'), cat);
    }

    // 4. MBWay Accounts
    await addDoc(collection(db, 'mbwayAccounts'), { name: 'Conta Principal Bar', active: true });
    await addDoc(collection(db, 'mbwayAccounts'), { name: 'MBWay Comissão de Festas', active: true });

    // 5. Initial Products
    const productsData = [
      { name: 'Imperial 20cl', category: 'Bebidas', price: 1.80, active: true },
      { name: 'Caneca Cerveja 50cl', category: 'Bebidas', price: 3.50, active: true },
      { name: 'Sangria de Vinho Tinto (1L)', category: 'Bebidas', price: 8.50, active: true },
      { name: 'Sumol de Laranja 33cl', category: 'Bebidas', price: 1.80, active: true },
      { name: 'Garrafa Água 50cl', category: 'Bebidas', price: 1.00, active: true },
      
      { name: 'Bifana no Pão', category: 'Sandes', price: 3.50, active: true },
      { name: 'Sandes de Chouriço Assado', category: 'Sandes', price: 3.00, active: true },
      { name: 'Prego em Pão de Caco', category: 'Sandes', price: 4.50, active: true },
      { name: 'Pão com Chouriço Quentinho', category: 'Sandes', price: 2.50, active: true },

      { name: 'Caldo Verde com Chouriço', category: 'Sopas', price: 2.50, active: true },
      { name: 'Sopa da Pedra Tradicional', category: 'Sopas', price: 3.50, active: true },

      { name: 'Frango Assado (Dose)', category: 'Grelhados', price: 11.50, active: true },
      { name: 'Entrecosto Grelhado c/ Batata', category: 'Grelhados', price: 9.50, active: true },
      { name: 'Sardinhas Assadas (Dose 5 unid)', category: 'Grelhados', price: 8.50, active: true },

      { name: 'Arroz Doce c/ Canela', category: 'Sobremesas', price: 2.00, active: true },
      { name: 'Queijada Tradicional da Vila', category: 'Sobremesas', price: 1.50, active: true },
      { name: 'Fatia de Bolo caseiro', category: 'Sobremesas', price: 1.80, active: true },

      { name: 'Café Expresso', category: 'Café', price: 0.90, active: true },
      { name: 'Descafeinado', category: 'Café', price: 0.90, active: true },
    ];

    for (const prod of productsData) {
      await addDoc(collection(db, 'products'), {
        ...prod,
        createdAt: new Date().toISOString(),
      });
    }

    console.log('Dados da Festa da Vila semeados com sucesso!');
  } catch (error) {
    console.error('Erro ao semear dados:', error);
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}
