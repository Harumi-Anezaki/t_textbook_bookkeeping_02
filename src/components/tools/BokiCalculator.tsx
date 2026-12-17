import { useCallback, useEffect, useRef, useState } from 'react';
import { X, GripHorizontal } from 'lucide-react';
import { useStudyStore } from '../../store/useStudyStore';

type Operator = '+' | '-' | '×' | '÷' | null;

function formatDisplay(raw: string): string {
  if (raw === 'Error') return 'Error';
  const negative = raw.startsWith('-');
  const absStr = negative ? raw.slice(1) : raw;
  const [intPart, decPart] = absStr.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const prefix = negative ? '-' : '';
  return decPart !== undefined ? `${prefix}${formattedInt}.${decPart}` : `${prefix}${formattedInt}`;
}

function toMax12Digits(val: number): string {
  if (!Number.isFinite(val)) return 'Error';
  const rounded = Number(val.toPrecision(12));
  const str = String(rounded);
  if (str.replace('-', '').replace('.', '').length <= 12) {
    return str;
  }
  return rounded.toExponential(6);
}

export function BokiCalculator() {
  const calculatorOpen = useStudyStore((s) => s.calculatorOpen);
  const setCalculatorOpen = useStudyStore((s) => s.setCalculatorOpen);
  const isDark = useStudyStore((s) => s.theme === 'dark');

  const [display, setDisplay] = useState('0');
  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<Operator>(null);
  const [waitingNext, setWaitingNext] = useState(false);
  const [memory, setMemory] = useState(0);
  const [grandTotal, setGrandTotal] = useState(0);
  const [mrcPressedOnce, setMrcPressedOnce] = useState(false);

  const [pos, setPos] = useState({ x: 24, y: 80 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );

  const applyOp = useCallback((a: number, b: number, op: Exclude<Operator, null>): number => {
    switch (op) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '×':
        return a * b;
      case '÷':
        return b === 0 ? NaN : a / b;
    }
  }, []);

  const inputDigit = useCallback(
    (digits: string) => {
      setMrcPressedOnce(false);
      setDisplay((prev) => {
        if (waitingNext || prev === 'Error') {
          setWaitingNext(false);
          return digits === '00' ? '0' : digits;
        }
        const raw = prev === '0' ? (digits === '00' ? '0' : digits) : prev + digits;
        const countDigits = raw.replace('-', '').replace('.', '').length;
        return countDigits <= 12 ? raw : prev;
      });
    },
    [waitingNext],
  );

  const inputDot = useCallback(() => {
    setMrcPressedOnce(false);
    setDisplay((prev) => {
      if (waitingNext || prev === 'Error') {
        setWaitingNext(false);
        return '0.';
      }
      return prev.includes('.') ? prev : `${prev}.`;
    });
  }, [waitingNext]);

  const handleOperator = useCallback(
    (op: Exclude<Operator, null>) => {
      setMrcPressedOnce(false);
      const current = parseFloat(display);
      if (Number.isNaN(current)) return;

      if (accumulator !== null && pendingOp && !waitingNext) {
        const result = applyOp(accumulator, current, pendingOp);
        const formatted = toMax12Digits(result);
        setDisplay(formatted);
        setAccumulator(result);
      } else {
        setAccumulator(current);
      }
      setPendingOp(op);
      setWaitingNext(true);
    },
    [accumulator, applyOp, display, pendingOp, waitingNext],
  );

  const handleEquals = useCallback(() => {
    setMrcPressedOnce(false);
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    if (accumulator !== null && pendingOp) {
      const result = applyOp(accumulator, current, pendingOp);
      setDisplay(toMax12Digits(result));
      if (Number.isFinite(result)) {
        setGrandTotal((gt) => gt + result);
      }
      setAccumulator(null);
      setPendingOp(null);
      setWaitingNext(true);
    }
  }, [accumulator, applyOp, display, pendingOp]);

  const handlePercent = useCallback(() => {
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    const result =
      accumulator !== null && pendingOp ? (accumulator * current) / 100 : current / 100;
    setDisplay(toMax12Digits(result));
    setWaitingNext(true);
  }, [accumulator, display, pendingOp]);

  const handleSignToggle = useCallback(() => {
    if (display === '0' || display === 'Error') return;
    setDisplay((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
  }, [display]);

  const handleBackspace = useCallback(() => {
    if (waitingNext || display === 'Error') return;
    setDisplay((prev) => {
      if (prev.length <= 1 || (prev.length === 2 && prev.startsWith('-'))) return '0';
      return prev.slice(0, -1);
    });
  }, [display, waitingNext]);

  const handleClearEntry = useCallback(() => {
    setDisplay('0');
    setMrcPressedOnce(false);
  }, []);

  const handleAllClear = useCallback(() => {
    setDisplay('0');
    setAccumulator(null);
    setPendingOp(null);
    setWaitingNext(false);
    setGrandTotal(0);
    setMrcPressedOnce(false);
  }, []);

  // Keyboard support while open
  useEffect(() => {
    if (!calculatorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        inputDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        inputDot();
      } else if (e.key === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleOperator('-');
      } else if (e.key === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setCalculatorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    calculatorOpen,
    handleBackspace,
    handleEquals,
    handleOperator,
    inputDigit,
    inputDot,
    setCalculatorOpen,
  ]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - 290, dragRef.current.origX + dx)),
        y: Math.max(8, Math.min(window.innerHeight - 360, dragRef.current.origY + dy)),
      });
    };
    const onPointerUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  if (!calculatorOpen) return null;

  const btnBase = `h-10 rounded-lg font-semibold text-sm transition-colors border select-none cursor-pointer`;
  const numBtn = isDark
    ? `${btnBase} bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-100`
    : `${btnBase} bg-white hover:bg-slate-100 border-slate-200 text-slate-900`;
  const fnBtn = isDark
    ? `${btnBase} bg-slate-700 hover:bg-slate-600 border-slate-600 text-slate-100 text-xs`
    : `${btnBase} bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800 text-xs`;
  const opBtn = isDark
    ? `${btnBase} bg-indigo-900/70 hover:bg-indigo-800 border-indigo-700 text-indigo-100`
    : `${btnBase} bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-800`;

  return (
    <div
      style={{ left: pos.x, top: pos.y }}
      className={`fixed z-50 w-72 rounded-2xl border shadow-2xl overflow-hidden ${
        isDark
          ? 'bg-slate-900 border-slate-700 text-slate-100'
          : 'bg-slate-50 border-slate-300 text-slate-900'
      }`}
    >
      {/* Draggable header */}
      <div
        onPointerDown={(e) => {
          dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          };
        }}
        className={`px-3 py-2 flex items-center justify-between cursor-grab active:cursor-grabbing border-b ${
          isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-200/80 border-slate-300'
        }`}
      >
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <GripHorizontal className="w-4 h-4 opacity-60" />
          <span>簿記電卓 (12桁)</span>
        </div>
        <button
          type="button"
          onClick={() => setCalculatorOpen(false)}
          aria-label="電卓を閉じる"
          className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* LCD Display */}
      <div className="p-3">
        <div
          className={`rounded-xl border px-3 py-2 mb-3 text-right ${
            isDark
              ? 'bg-slate-950 border-slate-700 text-emerald-300'
              : 'bg-emerald-50/70 border-slate-300 text-slate-900'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-mono-num opacity-75 mb-0.5">
            <span>
              {memory !== 0 ? `M:${memory.toLocaleString()}` : ''}
              {grandTotal !== 0 ? ` GT:${grandTotal.toLocaleString()}` : ''}
            </span>
            <span>{pendingOp ?? ''}</span>
          </div>
          <div className="font-mono-num text-2xl font-bold tracking-tight overflow-x-auto">
            {formatDisplay(display)}
          </div>
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            className={fnBtn}
            onClick={() => {
              const val = parseFloat(display);
              if (!Number.isNaN(val)) setMemory((m) => m + val);
              setWaitingNext(true);
            }}
          >
            M+
          </button>
          <button
            type="button"
            className={fnBtn}
            onClick={() => {
              const val = parseFloat(display);
              if (!Number.isNaN(val)) setMemory((m) => m - val);
              setWaitingNext(true);
            }}
          >
            M-
          </button>
          <button
            type="button"
            className={fnBtn}
            onClick={() => {
              if (mrcPressedOnce) {
                setMemory(0);
                setMrcPressedOnce(false);
              } else {
                setDisplay(toMax12Digits(memory));
                setWaitingNext(true);
                setMrcPressedOnce(true);
              }
            }}
          >
            MRC
          </button>
          <button
            type="button"
            className={fnBtn}
            onClick={() => {
              setDisplay(toMax12Digits(grandTotal));
              setWaitingNext(true);
            }}
          >
            GT
          </button>

          <button
            type="button"
            className="h-10 rounded-lg font-bold text-xs bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
            onClick={handleAllClear}
          >
            AC
          </button>
          <button type="button" className={fnBtn} onClick={handleClearEntry}>
            C
          </button>
          <button type="button" className={fnBtn} onClick={handleSignToggle}>
            +/-
          </button>
          <button type="button" className={fnBtn} onClick={handlePercent}>
            %
          </button>

          <button type="button" className={numBtn} onClick={() => inputDigit('7')}>
            7
          </button>
          <button type="button" className={numBtn} onClick={() => inputDigit('8')}>
            8
          </button>
          <button type="button" className={numBtn} onClick={() => inputDigit('9')}>
            9
          </button>
          <button type="button" className={opBtn} onClick={() => handleOperator('÷')}>
            ÷
          </button>

          <button type="button" className={numBtn} onClick={() => inputDigit('4')}>
            4
          </button>
          <button type="button" className={numBtn} onClick={() => inputDigit('5')}>
            5
          </button>
          <button type="button" className={numBtn} onClick={() => inputDigit('6')}>
            6
          </button>
          <button type="button" className={opBtn} onClick={() => handleOperator('×')}>
            ×
          </button>

          <button type="button" className={numBtn} onClick={() => inputDigit('1')}>
            1
          </button>
          <button type="button" className={numBtn} onClick={() => inputDigit('2')}>
            2
          </button>
          <button type="button" className={numBtn} onClick={() => inputDigit('3')}>
            3
          </button>
          <button type="button" className={opBtn} onClick={() => handleOperator('-')}>
            −
          </button>

          <button type="button" className={numBtn} onClick={() => inputDigit('0')}>
            0
          </button>
          <button type="button" className={numBtn} onClick={() => inputDigit('00')}>
            00
          </button>
          <button type="button" className={numBtn} onClick={inputDot}>
            .
          </button>
          <button type="button" className={opBtn} onClick={() => handleOperator('+')}>
            ＋
          </button>

          <button type="button" className={`${fnBtn} col-span-2`} onClick={handleBackspace}>
            ⌫ 1桁削除
          </button>
          <button
            type="button"
            className="col-span-2 h-10 rounded-lg font-bold text-base bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer"
            onClick={handleEquals}
          >
            ＝
          </button>
        </div>
      </div>
    </div>
  );
}
