import { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Plus, Trash2, X } from 'lucide-react';
import { useStudyStore } from '../../store/useStudyStore';

type TabMode = 'draw' | 't-account' | 'box';

interface QuickTAccount {
  id: string;
  title: string;
  debits: string[];
  credits: string[];
}

export function ScratchpadDrawer() {
  const scratchpadOpen = useStudyStore((s) => s.scratchpadOpen);
  const setScratchpadOpen = useStudyStore((s) => s.setScratchpadOpen);
  const isDark = useStudyStore((s) => s.theme === 'dark');

  const [tab, setTab] = useState<TabMode>('draw');
  const [penColor, setPenColor] = useState('#2563eb');
  const [isEraser, setIsEraser] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const [tAccounts, setTAccounts] = useState<QuickTAccount[]>([
    { id: 't1', title: '仕掛品 / 仮メモ', debits: ['10000', '25000'], credits: ['20000'] },
  ]);
  const [boxValues, setBoxValues] = useState({
    topLeftQty: '100',
    topLeftAmt: '50000',
    botLeftQty: '400',
    botLeftAmt: '200000',
    topRightQty: '380',
    topRightAmt: '',
    botRightQty: '120',
    botRightAmt: '',
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scratchpadOpen) return;
    if (canvas.width !== 420) {
      canvas.width = 420;
      canvas.height = 300;
    }
  }, [scratchpadOpen, tab]);

  if (!scratchpadOpen) return null;

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 18;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 2.6;
    }
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const sumLines = (lines: string[]) =>
    lines.reduce((acc, v) => acc + (parseFloat(v) || 0), 0);

  return (
    <div
      className={`fixed right-4 bottom-4 z-40 w-[440px] max-w-[95vw] rounded-2xl border shadow-2xl overflow-hidden ${
        isDark
          ? 'bg-slate-900 border-slate-700 text-slate-100'
          : 'bg-white border-slate-300 text-slate-900'
      }`}
    >
      {/* Header */}
      <div
        className={`px-3.5 py-2.5 border-b flex items-center justify-between ${
          isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
        }`}
      >
        <span className="font-bold text-xs flex items-center gap-1.5">
          📝 下書き計算メモ（フリー描画 / T勘定 / ボックス図）
        </span>
        <button
          type="button"
          onClick={() => setScratchpadOpen(false)}
          aria-label="下書きメモを閉じる"
          className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div
        className={`flex border-b text-xs font-semibold ${
          isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'
        }`}
      >
        {(
          [
            { id: 'draw', label: '✏️ 手書きメモ' },
            { id: 't-account', label: '⊤ T勘定メモ' },
            { id: 'box', label: '📦 ボックス図メモ' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-1 py-2 border-b-2 transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-indigo-500 text-indigo-500 font-bold'
                : 'border-transparent opacity-70 hover:opacity-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-3 max-h-[65vh] overflow-y-auto">
        {tab === 'draw' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {['#2563eb', '#dc2626', '#059669', '#ea580c', '#7c3aed', isDark ? '#f8fafc' : '#0f172a'].map(
                  (c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setIsEraser(false);
                        setPenColor(c);
                      }}
                      style={{ backgroundColor: c }}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        !isEraser && penColor === c
                          ? 'ring-2 ring-indigo-500 border-white'
                          : 'border-slate-400/50'
                      }`}
                      aria-label={`ペン色 ${c}`}
                    />
                  ),
                )}
                <button
                  type="button"
                  onClick={() => setIsEraser(false)}
                  className={`ml-1 px-2 py-1 rounded text-xs border flex items-center gap-1 ${
                    !isEraser
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : isDark
                        ? 'border-slate-700'
                        : 'border-slate-300'
                  }`}
                >
                  <PenTool className="w-3 h-3" /> ペン
                </button>
                <button
                  type="button"
                  onClick={() => setIsEraser(true)}
                  className={`px-2 py-1 rounded text-xs border flex items-center gap-1 ${
                    isEraser
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : isDark
                        ? 'border-slate-700'
                        : 'border-slate-300'
                  }`}
                >
                  <Eraser className="w-3 h-3" /> 消しゴム
                </button>
              </div>
              <button
                type="button"
                onClick={clearCanvas}
                className="px-2 py-1 rounded text-xs border border-rose-400/60 text-rose-500 hover:bg-rose-500/10 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> 全消去
              </button>
            </div>
            <canvas
              ref={canvasRef}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
              className={`w-full h-[270px] rounded-xl border touch-none cursor-crosshair ${
                isDark ? 'bg-slate-950 border-slate-700' : 'bg-amber-50/30 border-slate-300'
              }`}
            />
          </div>
        )}

        {tab === 't-account' && (
          <div className="space-y-3">
            {tAccounts.map((ta) => {
              const sumD = sumLines(ta.debits);
              const sumC = sumLines(ta.credits);
              const diff = sumD - sumC;
              return (
                <div
                  key={ta.id}
                  className={`rounded-xl border p-2.5 text-xs ${
                    isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <input
                      value={ta.title}
                      onChange={(e) =>
                        setTAccounts((prev) =>
                          prev.map((x) => (x.id === ta.id ? { ...x, title: e.target.value } : x)),
                        )
                      }
                      className={`font-bold text-center flex-1 px-2 py-1 rounded border ${
                        isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                      }`}
                    />
                    {tAccounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTAccounts((prev) => prev.filter((x) => x.id !== ta.id))}
                        className="text-rose-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 border-t-2 border-current/50">
                    <div className="border-r-2 border-current/50 pr-2 pt-1.5 space-y-1">
                      {ta.debits.map((val, i) => (
                        <input
                          key={i}
                          type="number"
                          value={val}
                          onChange={(e) =>
                            setTAccounts((prev) =>
                              prev.map((x) =>
                                x.id === ta.id
                                  ? {
                                      ...x,
                                      debits: x.debits.map((d, idx) =>
                                        idx === i ? e.target.value : d,
                                      ),
                                    }
                                  : x,
                              ),
                            )
                          }
                          className={`w-full font-mono-num text-right px-1.5 py-0.5 rounded border ${
                            isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                          }`}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setTAccounts((prev) =>
                            prev.map((x) =>
                              x.id === ta.id ? { ...x, debits: [...x.debits, ''] } : x,
                            ),
                          )
                        }
                        className="text-[11px] text-indigo-500 hover:underline"
                      >
                        + 借方追加
                      </button>
                    </div>
                    <div className="pl-2 pt-1.5 space-y-1">
                      {ta.credits.map((val, i) => (
                        <input
                          key={i}
                          type="number"
                          value={val}
                          onChange={(e) =>
                            setTAccounts((prev) =>
                              prev.map((x) =>
                                x.id === ta.id
                                  ? {
                                      ...x,
                                      credits: x.credits.map((c, idx) =>
                                        idx === i ? e.target.value : c,
                                      ),
                                    }
                                  : x,
                              ),
                            )
                          }
                          className={`w-full font-mono-num text-right px-1.5 py-0.5 rounded border ${
                            isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                          }`}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          setTAccounts((prev) =>
                            prev.map((x) =>
                              x.id === ta.id ? { ...x, credits: [...x.credits, ''] } : x,
                            ),
                          )
                        }
                        className="text-[11px] text-indigo-500 hover:underline"
                      >
                        + 貸方追加
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 pt-1.5 border-t border-current/20 flex justify-between font-mono-num text-[11px]">
                    <span>借方計: {sumD.toLocaleString()}</span>
                    <span className="font-bold text-indigo-500">
                      差額: {Math.abs(diff).toLocaleString()} ({diff >= 0 ? '借残' : '貸残'})
                    </span>
                    <span>貸方計: {sumC.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setTAccounts((prev) => [
                  ...prev,
                  { id: `t-${Date.now()}`, title: '新規T勘定', debits: ['0'], credits: ['0'] },
                ])
              }
              className="w-full py-1.5 rounded-lg border border-dashed border-indigo-400 text-indigo-500 text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> T勘定を追加
            </button>
          </div>
        )}

        {tab === 'box' && (
          <div className="space-y-2 text-xs">
            <p className="opacity-75">
              総合原価計算・材料費ボックスの数量・金額メモとして使えます。
            </p>
            <div className="grid grid-cols-2 border-2 border-slate-500 rounded-xl overflow-hidden">
              <div className="border-r-2 border-b-2 border-slate-500 p-2 space-y-1">
                <div className="font-bold text-[11px] text-blue-500">月初仕掛品 / 期首</div>
                <input
                  placeholder="数量"
                  value={boxValues.topLeftQty}
                  onChange={(e) => setBoxValues({ ...boxValues, topLeftQty: e.target.value })}
                  className={`w-full px-1.5 py-1 rounded border font-mono-num ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
                <input
                  placeholder="金額"
                  value={boxValues.topLeftAmt}
                  onChange={(e) => setBoxValues({ ...boxValues, topLeftAmt: e.target.value })}
                  className={`w-full px-1.5 py-1 rounded border font-mono-num ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div className="border-b-2 border-slate-500 p-2 space-y-1">
                <div className="font-bold text-[11px] text-emerald-500">完成品 / 売上原価</div>
                <input
                  placeholder="数量"
                  value={boxValues.topRightQty}
                  onChange={(e) => setBoxValues({ ...boxValues, topRightQty: e.target.value })}
                  className={`w-full px-1.5 py-1 rounded border font-mono-num ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
                <input
                  placeholder="金額"
                  value={boxValues.topRightAmt}
                  onChange={(e) => setBoxValues({ ...boxValues, topRightAmt: e.target.value })}
                  className={`w-full px-1.5 py-1 rounded border font-mono-num ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div className="border-r-2 border-slate-500 p-2 space-y-1">
                <div className="font-bold text-[11px] text-orange-500">当月投入 / 仕入</div>
                <input
                  placeholder="数量"
                  value={boxValues.botLeftQty}
                  onChange={(e) => setBoxValues({ ...boxValues, botLeftQty: e.target.value })}
                  className={`w-full px-1.5 py-1 rounded border font-mono-num ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
                <input
                  placeholder="金額"
                  value={boxValues.botLeftAmt}
                  onChange={(e) => setBoxValues({ ...boxValues, botLeftAmt: e.target.value })}
                  className={`w-full px-1.5 py-1 rounded border font-mono-num ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
              <div className="p-2 space-y-1">
                <div className="font-bold text-[11px] text-violet-500">月末仕掛品 / 期末</div>
                <input
                  placeholder="数量"
                  value={boxValues.botRightQty}
                  onChange={(e) => setBoxValues({ ...boxValues, botRightQty: e.target.value })}
                  className={`w-full px-1.5 py-1 rounded border font-mono-num ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
                <input
                  placeholder="金額"
                  value={boxValues.botRightAmt}
                  onChange={(e) => setBoxValues({ ...boxValues, botRightAmt: e.target.value })}
                  className={`w-full px-1.5 py-1 rounded border font-mono-num ${
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                  }`}
                />
              </div>
            </div>
            <div className="flex justify-between font-mono-num pt-1 opacity-85">
              <span>
                借方数量計:{' '}
                {(parseFloat(boxValues.topLeftQty) || 0) + (parseFloat(boxValues.botLeftQty) || 0)}
              </span>
              <span>
                貸方数量計:{' '}
                {(parseFloat(boxValues.topRightQty) || 0) + (parseFloat(boxValues.botRightQty) || 0)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
