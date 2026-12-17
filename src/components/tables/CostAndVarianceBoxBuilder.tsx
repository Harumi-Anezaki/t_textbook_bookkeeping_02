import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { InteractiveLabSpec } from '../../types/accounting';
import { formatNumber, formatYen, parseNumericString, useIsDark } from './tableUtils';

type BoxBuilderSpec = Extract<InteractiveLabSpec, { type: 'cost-variance-box' }>;

interface Props {
  spec: BoxBuilderSpec;
  nodeId: string;
  onComplete?: () => void;
}

function numParam(
  params: Record<string, number | string>,
  keys: string[],
  fallback: number,
): number {
  for (const k of keys) {
    const val = params[k];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string') {
      const n = Number(val);
      if (Number.isFinite(n)) return n;
    }
  }
  return fallback;
}

export const CostAndVarianceBoxBuilder: React.FC<Props> = ({ spec, onComplete }) => {
  const isDark = useIsDark();
  const [processMethod, setProcessMethod] = useState<'avg' | 'fifo'>('avg');
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  const isGradeJointVariant =
    spec.variant === 'process-costing' &&
    ('gradeTotalCost' in spec.params || 'jointCost' in spec.params);

  // 1. Inventory-loss L-Box
  const invLossModel = useMemo(() => {
    const bookQty = numParam(spec.params, ['bookQty', 'bookQuantity', '帳簿数量'], 100);
    const actualQty = numParam(spec.params, ['actualQty', 'actualQuantity', '実地数量'], 92);
    const unitCost = numParam(
      spec.params,
      ['costPrice', 'unitCost', 'cost', 'costPerUnit', '原価'],
      1000,
    );
    const nrv = numParam(
      spec.params,
      ['marketPrice', 'nrv', 'netRealizableValue', '正味売却価額'],
      850,
    );
    const beginInventory = numParam(spec.params, ['beginInventory'], 0);
    const purchases = numParam(spec.params, ['purchases'], 0);
    const lossQty = Math.max(0, bookQty - actualQty);
    const priceDrop = Math.max(0, unitCost - nrv);
    const shrinkageLoss = lossQty * unitCost;
    const valuationLoss = actualQty * priceDrop;
    const endingVal = actualQty * Math.min(unitCost, nrv);
    const preLossCogs =
      beginInventory + purchases > 0 ? beginInventory + purchases - bookQty * unitCost : 0;
    return {
      bookQty,
      actualQty,
      unitCost,
      nrv,
      lossQty,
      priceDrop,
      shrinkageLoss,
      valuationLoss,
      endingVal,
      preLossCogs,
    };
  }, [spec.params]);

  // 2a. Standard Process Costing Box
  const processModel = useMemo(() => {
    const begQty = numParam(spec.params, ['bopQty', 'begQty', 'beginQty', '月初数量'], 200);
    const begProg = numParam(spec.params, ['bopPct', 'begProgress', 'begPct', '月初進捗度'], 50);
    const begMatCost = numParam(
      spec.params,
      ['bopMatCost', 'begMatCost', 'begMaterial', '月初材料費'],
      100000,
    );
    const begConvCost = numParam(
      spec.params,
      ['bopConvCost', 'begConvCost', 'begConversion', '月初加工費'],
      60000,
    );

    const inQty = numParam(spec.params, ['currInQty', 'inQty', 'inputQty', '投入数量'], 800);
    const inMatCost = numParam(
      spec.params,
      ['currMatCost', 'inMatCost', 'inMaterial', '当月材料費'],
      400000,
    );
    const inConvCost = numParam(
      spec.params,
      ['currConvCost', 'inConvCost', 'inConversion', '当月加工費'],
      510000,
    );

    const compQty = numParam(spec.params, ['completedQty', 'compQty', '完成数量'], 750);
    const spoilQty = numParam(spec.params, ['spoilageQty', 'spoilQty', '減損数量'], 0);
    const spoilProg = numParam(
      spec.params,
      ['spoilagePointPct', 'spoilProgress', '減損進捗度'],
      100,
    );
    const endQty = numParam(
      spec.params,
      ['eopQty', 'endQty', 'endingQty', '月末数量'],
      Math.max(0, begQty + inQty - compQty - spoilQty),
    );
    const endProg = numParam(spec.params, ['eopPct', 'endProgress', 'endPct', '月末進捗度'], 50);

    const begConvEq = Math.round((begQty * begProg) / 100);
    const endConvEq = Math.round((endQty * endProg) / 100);
    const spoilConvEq = Math.round((spoilQty * spoilProg) / 100);
    const totalOutConvEq = compQty + endConvEq + spoilConvEq;
    const inConvEq = Math.max(1, totalOutConvEq - begConvEq);

    // 度外視法ベース（投入または完成・月末按分）: 正常減損が度外視される場合も参考値として表示
    const avgMatUnit = (begMatCost + inMatCost) / Math.max(1, compQty + endQty);
    const avgConvUnit = (begConvCost + inConvCost) / Math.max(1, compQty + endConvEq);
    const avgEndCost = Math.round(endQty * avgMatUnit + endConvEq * avgConvUnit);
    const avgCompCost = begMatCost + inMatCost + begConvCost + inConvCost - avgEndCost;

    const fifoMatUnit = inMatCost / Math.max(1, compQty + endQty - begQty);
    const fifoConvUnit = inConvCost / Math.max(1, compQty + endConvEq - begConvEq);
    const fifoEndCost = Math.round(endQty * fifoMatUnit + endConvEq * fifoConvUnit);
    const fifoCompCost = begMatCost + inMatCost + begConvCost + inConvCost - fifoEndCost;

    return {
      begQty,
      begProg,
      begConvEq,
      begMatCost,
      begConvCost,
      inQty,
      inConvEq,
      inMatCost,
      inConvCost,
      compQty,
      spoilQty,
      spoilProg,
      spoilConvEq,
      endQty,
      endProg,
      endConvEq,
      avgEndCost,
      avgCompCost,
      fifoEndCost,
      fifoCompCost,
    };
  }, [spec.params]);

  // 2b. Grade & Joint Product Box
  const gradeJointModel = useMemo(() => {
    const gradeTotalCost = numParam(spec.params, ['gradeTotalCost'], 900000);
    const sCoeff = numParam(spec.params, ['sCoeff'], 1.0);
    const sQty = numParam(spec.params, ['sQty'], 200);
    const mCoeff = numParam(spec.params, ['mCoeff'], 1.5);
    const mQty = numParam(spec.params, ['mQty'], 200);
    const lCoeff = numParam(spec.params, ['lCoeff'], 2.0);
    const lQty = numParam(spec.params, ['lQty'], 200);
    const sEq = sCoeff * sQty;
    const mEq = mCoeff * mQty;
    const lEq = lCoeff * lQty;
    const totalEq = Math.max(1, sEq + mEq + lEq);

    const jointCost = numParam(spec.params, ['jointCost'], 600000);
    const aSales = numParam(spec.params, ['aSales'], 500000);
    const aExtra = numParam(spec.params, ['aExtraCost'], 100000);
    const bSales = numParam(spec.params, ['bSales'], 750000);
    const bExtra = numParam(spec.params, ['bExtraCost'], 150000);
    const aNrv = Math.max(0, aSales - aExtra);
    const bNrv = Math.max(0, bSales - bExtra);
    const totalNrv = Math.max(1, aNrv + bNrv);

    return {
      gradeTotalCost,
      sCoeff,
      sQty,
      sEq,
      sCost: Math.round((gradeTotalCost * sEq) / totalEq),
      mCoeff,
      mQty,
      mEq,
      mCost: Math.round((gradeTotalCost * mEq) / totalEq),
      lCoeff,
      lQty,
      lEq,
      lCost: Math.round((gradeTotalCost * lEq) / totalEq),
      totalEq,
      jointCost,
      aSales,
      aExtra,
      aNrv,
      aAlloc: Math.round((jointCost * aNrv) / totalNrv),
      bSales,
      bExtra,
      bNrv,
      bAlloc: Math.round((jointCost * bNrv) / totalNrv),
    };
  }, [spec.params]);

  // 3. Standard Cost Variance L-Boxes (Material + optional Labor)
  const stdModel = useMemo(() => {
    const stdPrice = numParam(spec.params, ['stdPrice', '標準単価'], 500);
    const actPrice = numParam(spec.params, ['actPrice', '実際単価'], 540);
    const stdQty = numParam(spec.params, ['stdQty', '標準数量'], 400);
    const actQty = numParam(spec.params, ['actQty', '実際数量'], 420);

    const matPriceVar = (stdPrice - actPrice) * actQty;
    const matQtyVar = stdPrice * (stdQty - actQty);

    const hasLabor = 'stdWageRate' in spec.params || 'stdHours' in spec.params;
    const stdWage = numParam(spec.params, ['stdWageRate', 'stdRate'], 0);
    const actWage = numParam(spec.params, ['actWageRate', 'actRate'], 0);
    const stdHours = numParam(spec.params, ['stdHours'], 0);
    const actHours = numParam(spec.params, ['actHours'], 0);

    const wageVar = (stdWage - actWage) * actHours;
    const hourVar = stdWage * (stdHours - actHours);

    return {
      stdPrice,
      actPrice,
      stdQty,
      actQty,
      matPriceVar,
      matQtyVar,
      hasLabor,
      stdWage,
      actWage,
      stdHours,
      actHours,
      wageVar,
      hourVar,
    };
  }, [spec.params]);

  const handleVerify = () => {
    setChecked(true);
    const ok = spec.questions.every(
      (q) => Math.round(parseNumericString(inputs[q.id] ?? '')) === Math.round(q.answer),
    );
    if (ok) {
      onComplete?.();
    }
  };

  const allCorrect =
    checked &&
    spec.questions.every(
      (q) => Math.round(parseNumericString(inputs[q.id] ?? '')) === Math.round(q.answer),
    );

  const cardBg = isDark
    ? 'bg-slate-900/90 border-slate-700 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';

  const renderStdBox = (
    title: string,
    stdP: number,
    actP: number,
    stdQ: number,
    actQ: number,
    priceVar: number,
    qtyVar: number,
    priceLabel: string,
    qtyLabel: string,
    unitSuffix: string,
  ) => {
    const totalVar = priceVar + qtyVar;
    return (
      <div
        className={`rounded-xl border p-3.5 space-y-2.5 ${
          isDark ? 'bg-slate-950/70 border-slate-700' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span>{title}</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] ${
              totalVar >= 0
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
            }`}
          >
            総差異: {formatYen(Math.abs(totalVar))} 円（{totalVar >= 0 ? '有利' : '不利'}）
          </span>
        </div>

        <div className="flex flex-col text-xs">
          <div className="rounded-t-lg border-2 border-rose-500 bg-rose-500/15 p-2 flex justify-between items-center gap-2">
            <div>
              <span className="font-bold">{priceLabel}:</span>{' '}
              <span className="font-mono-num">
                (標準{formatYen(stdP)} − 実際{formatYen(actP)}) × 実際{formatNumber(actQ)}
                {unitSuffix}
              </span>
            </div>
            <span className="font-mono-num font-bold shrink-0">
              {formatYen(Math.abs(priceVar))} 円 ({priceVar >= 0 ? '有利' : '不利'})
            </span>
          </div>
          <div className="flex items-stretch">
            <div className="flex-1 rounded-bl-lg border-2 border-t-0 border-blue-500 bg-blue-500/15 p-2.5">
              <div className="font-bold text-blue-700 dark:text-blue-300">標準（内側）</div>
              <div className="font-mono-num mt-0.5">
                {formatYen(stdP)} × {formatNumber(stdQ)}
                {unitSuffix} = <strong>{formatYen(stdP * stdQ)} 円</strong>
              </div>
            </div>
            <div className="w-44 rounded-br-lg border-2 border-t-0 border-l-0 border-amber-500 bg-amber-500/15 p-2.5 flex flex-col justify-center">
              <div className="font-bold text-amber-700 dark:text-amber-300">{qtyLabel}</div>
              <div className="font-mono-num font-bold">
                {formatYen(Math.abs(qtyVar))} 円 ({qtyVar >= 0 ? '有利' : '不利'})
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`rounded-xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-orange-600 text-white">
              {spec.variant === 'inventory-loss'
                ? '棚卸減耗・商品評価損ボックス'
                : isGradeJointVariant
                  ? '等級別・連産品 原価按分ボックス'
                  : spec.variant === 'process-costing'
                    ? '総合原価計算ボックス'
                    : '標準原価 差異分析L字ボックス'}
            </span>
            <h3 className="text-base font-bold">{spec.title}</h3>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {spec.scenario}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setInputs({});
            setChecked(false);
          }}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
            isDark
              ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
              : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <RotateCcw className="w-3.5 h-3.5" /> リセット
        </button>
      </div>

      {/* Variant 1: Inventory Loss L-Box */}
      {spec.variant === 'inventory-loss' && (
        <div
          className={`rounded-xl border p-4 space-y-3 ${
            isDark ? 'bg-slate-950/70 border-slate-700' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>面積ボックス図（縦＝単価 ／ 横＝数量 → 飛び出たL字部分が損失！）</span>
            {invLossModel.preLossCogs > 0 && (
              <span className="font-mono-num text-blue-600 dark:text-blue-400">
                減耗前 売上原価: {formatYen(invLossModel.preLossCogs)} 円
              </span>
            )}
          </div>
          <div className="flex flex-col">
            <div className="flex items-stretch">
              <div
                className="rounded-tl-lg border-2 border-purple-500 bg-purple-500/20 p-2.5 flex flex-col justify-center"
                style={{
                  width: `${Math.max(45, (invLossModel.actualQty / Math.max(1, invLossModel.bookQty)) * 100)}%`,
                  minHeight: '64px',
                }}
              >
                <div className="text-[11px] font-bold text-purple-700 dark:text-purple-300">
                  商品評価損
                </div>
                <div className="text-xs font-mono-num">
                  ({formatYen(invLossModel.unitCost)} − {formatYen(invLossModel.nrv)}) ×{' '}
                  {invLossModel.actualQty} ={' '}
                  <strong>{formatYen(invLossModel.valuationLoss)} 円</strong>
                </div>
              </div>
              <div
                className="rounded-tr-lg border-2 border-l-0 border-rose-500 bg-rose-500/20 p-2.5 flex-1 flex flex-col justify-center"
                style={{ minHeight: '64px' }}
              >
                <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                  棚卸減耗損（縦全部）
                </div>
                <div className="text-xs font-mono-num">
                  {formatYen(invLossModel.unitCost)} × {invLossModel.lossQty}
                </div>
              </div>
            </div>
            <div className="flex items-stretch">
              <div
                className="rounded-bl-lg border-2 border-t-0 border-blue-500 bg-blue-500/15 p-3 flex flex-col justify-center"
                style={{
                  width: `${Math.max(45, (invLossModel.actualQty / Math.max(1, invLossModel.bookQty)) * 100)}%`,
                  minHeight: '100px',
                }}
              >
                <div className="text-xs font-bold text-blue-700 dark:text-blue-300">
                  貸借対照表の期末商品（B/S資産）
                </div>
                <div className="text-xs font-mono-num mt-1">
                  実地 {invLossModel.actualQty} × 正味売却価額 {formatYen(invLossModel.nrv)}円 ={' '}
                  <strong className="text-sm">{formatYen(invLossModel.endingVal)} 円</strong>
                </div>
              </div>
              <div className="rounded-br-lg border-2 border-t-0 border-l-0 border-rose-500 bg-rose-500/20 p-2.5 flex-1 flex flex-col justify-center">
                <div className="text-xs font-mono-num font-bold text-rose-700 dark:text-rose-300">
                  計 {formatYen(invLossModel.shrinkageLoss)} 円
                </div>
                <div className="text-[10px] opacity-80">
                  (帳簿{invLossModel.bookQty} − 実地{invLossModel.actualQty})
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Variant 2a: Standard Process Costing Box */}
      {spec.variant === 'process-costing' && !isGradeJointVariant && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold">
              総合原価計算ボックス（カッコ内は加工進捗度換算量）
            </span>
            <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden text-xs font-bold">
              <button
                type="button"
                onClick={() => setProcessMethod('avg')}
                className={`px-3 py-1 ${
                  processMethod === 'avg'
                    ? 'bg-orange-600 text-white'
                    : isDark
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-white text-slate-700'
                }`}
              >
                平均法
              </button>
              <button
                type="button"
                onClick={() => setProcessMethod('fifo')}
                className={`px-3 py-1 ${
                  processMethod === 'fifo'
                    ? 'bg-orange-600 text-white'
                    : isDark
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-white text-slate-700'
                }`}
              >
                先入先出法
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 border-2 border-slate-500 dark:border-slate-400 rounded-xl overflow-hidden text-xs">
            <div className="divide-y-2 divide-slate-500 dark:divide-slate-400 border-r-2 border-slate-500 dark:border-slate-400">
              <div className={`p-3 ${isDark ? 'bg-blue-950/30' : 'bg-blue-50/70'}`}>
                <div className="font-bold text-blue-700 dark:text-blue-300">月初仕掛品</div>
                <div className="font-mono-num mt-1">
                  数量: <strong>{formatNumber(processModel.begQty)}個</strong>{' '}
                  <span className="text-orange-600 dark:text-orange-400">
                    ({formatNumber(processModel.begConvEq)}個 / {processModel.begProg}%)
                  </span>
                </div>
                <div className="text-[11px] font-mono-num opacity-85 mt-0.5">
                  材料 {formatYen(processModel.begMatCost)} / 加工 {formatYen(processModel.begConvCost)}
                </div>
              </div>
              <div className={`p-4 min-h-[110px] flex flex-col justify-center ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
                <div className="font-bold">当月投入</div>
                <div className="font-mono-num mt-1">
                  数量: <strong>{formatNumber(processModel.inQty)}個</strong>{' '}
                  <span className="text-orange-600 dark:text-orange-400">
                    ({formatNumber(processModel.inConvEq)}個)
                  </span>
                </div>
                <div className="text-[11px] font-mono-num opacity-85 mt-0.5">
                  材料 {formatYen(processModel.inMatCost)} / 加工 {formatYen(processModel.inConvCost)}
                </div>
              </div>
            </div>

            <div className="divide-y-2 divide-slate-500 dark:divide-slate-400">
              <div className={`p-4 min-h-[96px] flex flex-col justify-center ${isDark ? 'bg-emerald-950/30' : 'bg-emerald-50/70'}`}>
                <div className="font-bold text-emerald-700 dark:text-emerald-300">完成品</div>
                <div className="font-mono-num mt-1">
                  数量: <strong>{formatNumber(processModel.compQty)}個</strong>{' '}
                  <span>({formatNumber(processModel.compQty)}個 / 100%)</span>
                </div>
                <div className="text-[11px] font-mono-num font-bold mt-0.5">
                  完成品原価(度外視法目安):{' '}
                  {formatYen(
                    processMethod === 'avg' ? processModel.avgCompCost : processModel.fifoCompCost,
                  )}{' '}
                  円
                </div>
              </div>

              {processModel.spoilQty > 0 && (
                <div className={`p-2.5 ${isDark ? 'bg-rose-950/30' : 'bg-rose-50/70'}`}>
                  <div className="font-bold text-rose-700 dark:text-rose-300">正常仕損・減損</div>
                  <div className="font-mono-num">
                    {formatNumber(processModel.spoilQty)}個 ({formatNumber(processModel.spoilConvEq)}個 /{' '}
                    {processModel.spoilProg}%)
                  </div>
                </div>
              )}

              <div className={`p-3 ${isDark ? 'bg-amber-950/30' : 'bg-amber-50/70'}`}>
                <div className="font-bold text-amber-700 dark:text-amber-300">月末仕掛品</div>
                <div className="font-mono-num mt-1">
                  数量: <strong>{formatNumber(processModel.endQty)}個</strong>{' '}
                  <span className="text-orange-600 dark:text-orange-400">
                    ({formatNumber(processModel.endConvEq)}個 / {processModel.endProg}%)
                  </span>
                </div>
                <div className="text-[11px] font-mono-num font-bold mt-0.5">
                  月末評価額(度外視法目安):{' '}
                  {formatYen(
                    processMethod === 'avg' ? processModel.avgEndCost : processModel.fifoEndCost,
                  )}{' '}
                  円
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Variant 2b: Grade & Joint Product Cost Allocation Box */}
      {isGradeJointVariant && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div
            className={`rounded-xl border p-3 space-y-2 ${
              isDark ? 'bg-slate-950/70 border-slate-700' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="font-bold text-orange-600 dark:text-orange-400">
              ① 等級別総合原価計算（積数＝等価係数×完成品数量）
            </div>
            <div className="font-mono-num text-[11px] opacity-80">
              総原価 {formatYen(gradeJointModel.gradeTotalCost)} 円 ÷ 積数計{' '}
              {formatNumber(gradeJointModel.totalEq)}
            </div>
            <div className="space-y-1.5 font-mono-num">
              {[
                {
                  name: 'S等級',
                  coeff: gradeJointModel.sCoeff,
                  qty: gradeJointModel.sQty,
                  eq: gradeJointModel.sEq,
                  cost: gradeJointModel.sCost,
                },
                {
                  name: 'M等級',
                  coeff: gradeJointModel.mCoeff,
                  qty: gradeJointModel.mQty,
                  eq: gradeJointModel.mEq,
                  cost: gradeJointModel.mCost,
                },
                {
                  name: 'L等級',
                  coeff: gradeJointModel.lCoeff,
                  qty: gradeJointModel.lQty,
                  eq: gradeJointModel.lEq,
                  cost: gradeJointModel.lCost,
                },
              ].map((g) => (
                <div
                  key={g.name}
                  className="flex justify-between rounded border border-slate-300/60 dark:border-slate-700 px-2.5 py-1.5"
                >
                  <span>
                    {g.name}: {g.coeff} × {g.qty}個 = 積数 {g.eq}
                  </span>
                  <strong className="text-blue-600 dark:text-blue-400">
                    {formatYen(g.cost)} 円
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 space-y-2 ${
              isDark ? 'bg-slate-950/70 border-slate-700' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="font-bold text-purple-600 dark:text-purple-400">
              ② 連産品の原価按分（正常市価＝最終売価−分離後加工費）
            </div>
            <div className="font-mono-num text-[11px] opacity-80">
              結合原価 {formatYen(gradeJointModel.jointCost)} 円 を正常市価比で按分
            </div>
            <div className="space-y-1.5 font-mono-num">
              <div className="rounded border border-slate-300/60 dark:border-slate-700 px-2.5 py-1.5 flex justify-between">
                <span>
                  製品A: {formatYen(gradeJointModel.aSales)} − {formatYen(gradeJointModel.aExtra)} ={' '}
                  {formatYen(gradeJointModel.aNrv)}
                </span>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  配分 {formatYen(gradeJointModel.aAlloc)} 円
                </strong>
              </div>
              <div className="rounded border border-slate-300/60 dark:border-slate-700 px-2.5 py-1.5 flex justify-between">
                <span>
                  製品B: {formatYen(gradeJointModel.bSales)} − {formatYen(gradeJointModel.bExtra)} ={' '}
                  {formatYen(gradeJointModel.bNrv)}
                </span>
                <strong className="text-emerald-600 dark:text-emerald-400">
                  配分 {formatYen(gradeJointModel.bAlloc)} 円
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Variant 3: Standard Cost Variance L-Box */}
      {spec.variant === 'std-variance' && (
        <div className="space-y-3">
          {renderStdBox(
            '直接材料費 差異L字ボックス',
            stdModel.stdPrice,
            stdModel.actPrice,
            stdModel.stdQty,
            stdModel.actQty,
            stdModel.matPriceVar,
            stdModel.matQtyVar,
            '価格差異',
            '数量差異',
            'kg',
          )}
          {stdModel.hasLabor &&
            renderStdBox(
              '直接労務費 差異L字ボックス',
              stdModel.stdWage,
              stdModel.actWage,
              stdModel.stdHours,
              stdModel.actHours,
              stdModel.wageVar,
              stdModel.hourVar,
              '賃率差異',
              '作業時間差異',
              'h',
            )}
        </div>
      )}

      {/* Interactive Questions */}
      <div className="space-y-2">
        <div className="text-xs font-bold">計算問題（各ボックスから金額を算出しよう）:</div>
        {spec.questions.map((q) => {
          const raw = inputs[q.id] ?? '';
          const parsed = Math.round(parseNumericString(raw));
          const ok = checked && parsed === Math.round(q.answer);
          const ng = checked && parsed !== Math.round(q.answer);

          return (
            <div
              key={q.id}
              className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                ok
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : ng
                    ? 'border-rose-500 bg-rose-500/10'
                    : isDark
                      ? 'bg-slate-800/60 border-slate-700'
                      : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{q.label}</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="数値"
                    value={raw}
                    onChange={(e) => {
                      setInputs((p) => ({ ...p, [q.id]: e.target.value }));
                      setChecked(false);
                    }}
                    className={`w-32 rounded border px-2 py-1 text-right font-mono-num ${
                      isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                    }`}
                  />
                  {q.unit && <span className="font-semibold opacity-80">{q.unit}</span>}
                </div>
              </div>
              {checked && (
                <div className="text-[11px] opacity-90 pt-1 border-t border-slate-300/40 dark:border-slate-700">
                  {ok ? '✓ 正解！ ' : '✗ 解説: '}
                  {q.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleVerify}
          className="px-4 py-1.5 rounded-lg text-xs font-bold bg-orange-600 text-white hover:bg-orange-700 shadow-sm"
        >
          計算結果を判定する
        </button>
      </div>

      {checked && (
        <div
          className={`rounded-lg border p-2.5 text-xs flex items-center gap-2 ${
            allCorrect
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
          }`}
        >
          {allCorrect ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>全問正解！ボックス図の面積イメージで計算できました。</span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 shrink-0" />
              <span>赤枠の問題の解説を読んで再計算してみましょう。</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
