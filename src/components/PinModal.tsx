import React, { useState } from 'react';
import { Lock, Delete, ArrowRight, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const PinModal: React.FC = () => {
  const { authenticatePin, settings } = useApp();
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleKeyPress = (digit: string) => {
    if (pin.length < 6) {
      setError('');
      setPin((prev) => prev + digit);
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin('');
    setError('');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pin) return;
    const success = authenticatePin(pin);
    if (!success) {
      setError('PIN incorreto. Tente novamente.');
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-8 shadow-2xl text-slate-900 flex flex-col items-center">
        
        {/* App Logo & Header */}
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mb-4 text-indigo-600 shadow-sm">
          <Store className="w-9 h-9" />
        </div>

        <h1 className="text-xl font-black tracking-tight text-center text-slate-900 mb-1">
          {settings.appName || 'Festas da Vila 2026'}
        </h1>
        <p className="text-xs font-semibold text-slate-500 text-center mb-6">
          Introduza o PIN de acesso para continuar
        </p>

        {/* PIN Display Dots */}
        <div className="flex items-center justify-center space-x-3 mb-6">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
                pin.length > idx
                  ? 'bg-indigo-600 border-indigo-600 scale-110 shadow-md shadow-indigo-600/30'
                  : 'border-slate-300 bg-slate-100'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="w-full mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs text-center font-bold animate-shake">
            {error}
          </div>
        )}

        {/* Numeric Keypad Grid */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeyPress(digit)}
              className="h-14 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 active:scale-95 text-xl font-bold text-slate-800 border border-slate-200 shadow-sm transition-all flex items-center justify-center"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-14 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-500 active:scale-95 text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center border border-slate-200"
          >
            Limpar
          </button>
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="h-14 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-slate-200 active:scale-95 text-xl font-bold text-slate-800 border border-slate-200 shadow-sm transition-all flex items-center justify-center"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="h-14 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-500 active:scale-95 transition-all flex items-center justify-center border border-slate-200"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Enter Button */}
        <button
          type="button"
          onClick={() => handleSubmit()}
          disabled={pin.length === 0}
          className="w-full max-w-[280px] mt-6 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white font-bold text-sm tracking-wide shadow-lg shadow-indigo-600/25 flex items-center justify-center space-x-2 transition-all"
        >
          <span>Entrar no Sistema</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
