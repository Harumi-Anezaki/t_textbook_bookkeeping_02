import { memo, useState } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import { Trash2 } from 'lucide-react';
import type { StickyNote, StickyNoteColor } from '../../types/curriculum';
import { useStudyStore } from '../../store/useStudyStore';

export type StickyNoteNodeData = {
  note: StickyNote;
};

export type StickyNoteFlowNode = Node<StickyNoteNodeData, 'stickyNote'>;

const COLOR_STYLES: Record<
  StickyNoteColor,
  { bg: string; border: string; text: string; dot: string }
> = {
  yellow: {
    bg: 'bg-amber-100',
    border: 'border-amber-300',
    text: 'text-amber-950',
    dot: '#f59e0b',
  },
  pink: {
    bg: 'bg-pink-100',
    border: 'border-pink-300',
    text: 'text-pink-950',
    dot: '#ec4899',
  },
  blue: {
    bg: 'bg-sky-100',
    border: 'border-sky-300',
    text: 'text-sky-950',
    dot: '#0ea5e9',
  },
  green: {
    bg: 'bg-emerald-100',
    border: 'border-emerald-300',
    text: 'text-emerald-950',
    dot: '#10b981',
  },
};

export const StickyNoteNode = memo(function StickyNoteNode({
  data,
}: NodeProps<StickyNoteFlowNode>) {
  const { note } = data;
  const updateStickyNote = useStudyStore((s) => s.updateStickyNote);
  const deleteStickyNote = useStudyStore((s) => s.deleteStickyNote);
  const [editing, setEditing] = useState(false);

  const style = COLOR_STYLES[note.color];

  return (
    <div
      className={`w-52 rounded-xl border-2 shadow-lg p-2.5 ${style.bg} ${style.border} ${style.text}`}
    >
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <div className="flex items-center gap-1 nodrag">
          {(['yellow', 'pink', 'blue', 'green'] as StickyNoteColor[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => updateStickyNote(note.id, { color: c })}
              style={{ backgroundColor: COLOR_STYLES[c].dot }}
              className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${
                note.color === c ? 'ring-2 ring-slate-800 border-white' : 'border-black/20'
              }`}
              aria-label={`付箋色 ${c}`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => deleteStickyNote(note.id)}
          className="nodrag p-0.5 rounded hover:bg-black/10 text-rose-700 cursor-pointer"
          aria-label="付箋を削除"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {editing ? (
        <textarea
          autoFocus
          rows={4}
          value={note.text}
          onChange={(e) => updateStickyNote(note.id, { text: e.target.value })}
          onBlur={() => setEditing(false)}
          placeholder="ここに覚えるメモを入力..."
          className="nodrag w-full text-xs bg-white/70 rounded-lg p-1.5 border border-black/15 outline-none resize-none"
        />
      ) : (
        <div
          onClick={() => setEditing(true)}
          className="nodrag min-h-[64px] text-xs whitespace-pre-wrap leading-relaxed cursor-text rounded p-1 hover:bg-black/5"
        >
          {note.text.trim() ? note.text : 'クリックしてメモを入力...'}
        </div>
      )}
    </div>
  );
});
