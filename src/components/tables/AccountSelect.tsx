import React from 'react';
import {
  ELEMENT_META,
  ELEMENT_ORDER,
  GROUPED_ACCOUNTS,
  getElementBadge,
  useIsDark,
} from './tableUtils';
import { ACCOUNT_NAMES_SET } from '../../constants/accountsMaster';

interface AccountSelectProps {
  value: string;
  onChange: (account: string) => void;
  hintAccounts?: string[];
  extraAccounts?: string[];
  disabled?: boolean;
  ariaLabel?: string;
}

export const AccountSelect: React.FC<AccountSelectProps> = ({
  value,
  onChange,
  hintAccounts = [],
  extraAccounts = [],
  disabled = false,
  ariaLabel = '勘定科目を選択',
}) => {
  const isDark = useIsDark();
  const badge = value ? getElementBadge(value) : null;
  const customExtras = Array.from(new Set(extraAccounts)).filter(
    (name) => name && !ACCOUNT_NAMES_SET.has(name),
  );

  return (
    <div className="flex items-center gap-1.5 min-w-0 flex-1">
      {badge ? (
        <span
          className={`shrink-0 px-1.5 py-0.5 text-[10px] font-bold rounded border ${badge.badgeCls}`}
          title={badge.isContra ? `${badge.label}（評価・控除勘定）` : badge.label}
        >
          {ELEMENT_META[badge.element].shortLabel}
          {badge.isContra ? '△' : ''}
        </span>
      ) : (
        <span
          className={`shrink-0 px-1.5 py-0.5 text-[10px] font-bold rounded border ${
            isDark
              ? 'bg-slate-800 text-slate-400 border-slate-700'
              : 'bg-slate-100 text-slate-400 border-slate-200'
          }`}
        >
          －
        </span>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-label={ariaLabel}
        className={`w-full min-w-0 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          isDark
            ? 'bg-slate-900 border-slate-700 text-slate-100 disabled:opacity-60'
            : 'bg-white border-slate-300 text-slate-900 disabled:bg-slate-100'
        }`}
      >
        <option value="">-- 勘定科目を選択 --</option>
        {hintAccounts.length > 0 && (
          <optgroup label="★ この問題の候補科目">
            {Array.from(new Set(hintAccounts)).map((acc) => (
              <option key={`hint-${acc}`} value={acc}>
                {acc}
              </option>
            ))}
          </optgroup>
        )}
        {customExtras.length > 0 && (
          <optgroup label="特殊科目">
            {customExtras.map((acc) => (
              <option key={`extra-${acc}`} value={acc}>
                {acc}
              </option>
            ))}
          </optgroup>
        )}
        {ELEMENT_ORDER.map((el) => (
          <optgroup key={el} label={`【${ELEMENT_META[el].label}】`}>
            {GROUPED_ACCOUNTS[el].map((a) => (
              <option key={a.name} value={a.name}>
                {a.name}
                {a.isContra ? ' (控除)' : ''}
                {a.revision2027 === 'new-2027'
                  ? ' [2027新]'
                  : a.revision2027 === 'legacy-only'
                    ? ' [旧基準]'
                    : ''}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
};
