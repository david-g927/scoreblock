import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_QUICK_BUTTONS, PLAYER_COLORS } from '../../data/games';
import { makeId, useStore } from '../../store/useStore';
import type { CategoryDef, CustomTemplate, QuickButtonDef, WinCondition } from '../../types/game';
import { Modal } from '../common/Modal';

interface TemplateEditorModalProps {
  open: boolean;
  initial?: CustomTemplate;
  onClose: () => void;
  onSaved?: (tpl: CustomTemplate) => void;
}

export function TemplateEditorModal({
  open,
  initial,
  onClose,
  onSaved,
}: TemplateEditorModalProps) {
  const saveTemplate = useStore((s) => s.saveTemplate);

  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [mode, setMode] = useState<'rounds' | 'categories'>(initial?.mode ?? 'rounds');
  const [winCondition, setWinCondition] = useState<WinCondition>(initial?.winCondition ?? 'highest');
  const [targetScore, setTargetScore] = useState<string>(
    initial?.targetScore ? String(initial.targetScore) : '',
  );
  const [color, setColor] = useState(initial?.color ?? PLAYER_COLORS[0]);

  const [quickButtons, setQuickButtons] = useState<QuickButtonDef[]>(
    initial?.quickButtons?.length ? initial.quickButtons : DEFAULT_QUICK_BUTTONS,
  );
  const [newBtnOp, setNewBtnOp] = useState<'add' | 'mul' | 'set'>('add');
  const [newBtnVal, setNewBtnVal] = useState('25');

  const [categories, setCategories] = useState<CategoryDef[]>(
    initial?.categories?.length
      ? initial.categories
      : [
          { id: makeId('cat'), name: 'Karten / Punkte', multiplier: 1 },
          { id: makeId('cat'), name: 'Bonus', multiplier: 1 },
          { id: makeId('cat'), name: 'Abzüge', multiplier: 1, negative: true },
        ],
  );
  const [newCatName, setNewCatName] = useState('');

  const handleAddQuickButton = () => {
    const val = Number(newBtnVal);
    if (Number.isNaN(val)) return;
    const label =
      newBtnOp === 'mul'
        ? `×${val}`
        : newBtnOp === 'set'
          ? `=${val}`
          : val >= 0
            ? `+${val}`
            : `${val}`;
    setQuickButtons((prev) => [...prev, { id: makeId('qb'), label, op: newBtnOp, value: val }]);
  };

  const handleAddCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    setCategories((prev) => [...prev, { id: makeId('cat'), name: trimmed, multiplier: 1 }]);
    setNewCatName('');
  };

  const handleSave = () => {
    if (!name.trim()) return;
    const saved = saveTemplate({
      id: initial?.id,
      name: name.trim(),
      description: description.trim() || undefined,
      mode,
      winCondition,
      targetScore: targetScore ? Number(targetScore) : undefined,
      quickButtons,
      categories: mode === 'categories' ? categories : undefined,
      color,
    });
    onSaved?.(saved);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Vorlage bearbeiten' : 'Eigene Spielvorlage erstellen'}
      subtitle="Für rundenbasierte Spiele oder Brettspiel-Endwertungen"
      footer={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
          >
            Abbrechen
          </button>
          <button
            type="button"
            disabled={!name.trim() || (mode === 'categories' && categories.length === 0)}
            onClick={handleSave}
            className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white disabled:opacity-40"
          >
            Vorlage speichern
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Spielname</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="z.B. 7 Wonders, Flügelschlag, Ligretto..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">
            Kurzbeschreibung (optional)
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="z.B. Endwertung mit 7 Kategorien"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        {/* Mode */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-500">Block-Typ</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('rounds')}
              className={`rounded-xl border p-3 text-left transition ${
                mode === 'rounds'
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold">Rundentabelle</div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Runde für Runde Punkte eintragen
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMode('categories')}
              className={`rounded-xl border p-3 text-left transition ${
                mode === 'categories'
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="text-xs font-bold">Kategorien-Block</div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Endwertung (wie 7 Wonders, Flügelschlag)
              </div>
            </button>
          </div>
        </div>

        {/* Win Condition & Color */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setWinCondition('highest')}
            className={`rounded-xl border py-2 text-xs font-bold ${
              winCondition === 'highest'
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 text-slate-500 dark:border-slate-700'
            }`}
          >
            Höchste gewinnt
          </button>
          <button
            type="button"
            onClick={() => setWinCondition('lowest')}
            className={`rounded-xl border py-2 text-xs font-bold ${
              winCondition === 'lowest'
                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                : 'border-slate-200 text-slate-500 dark:border-slate-700'
            }`}
          >
            Niedrigste gewinnt
          </button>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-500">Akzentfarbe</label>
          <div className="flex flex-wrap gap-2">
            {PLAYER_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={`h-7 w-7 rounded-full transition ${
                  color === c ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {mode === 'rounds' ? (
          <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Zielpunktzahl (optional)
              </label>
              <input
                type="number"
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
                placeholder="z.B. 100"
                className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-right text-sm font-bold dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">
                Schnell-Buttons bei der Eingabe
              </label>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {quickButtons.map((btn) => (
                  <span
                    key={btn.id}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold dark:bg-slate-800"
                  >
                    {btn.label}
                    <button
                      type="button"
                      onClick={() => setQuickButtons((p) => p.filter((b) => b.id !== btn.id))}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5">
                <select
                  value={newBtnOp}
                  onChange={(e) => setNewBtnOp(e.target.value as 'add' | 'mul' | 'set')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="add">+ / −</option>
                  <option value="mul">× Mal</option>
                  <option value="set">= Fest</option>
                </select>
                <input
                  type="number"
                  value={newBtnVal}
                  onChange={(e) => setNewBtnVal(e.target.value)}
                  className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-right text-xs font-bold dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={handleAddQuickButton}
                  className="flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white dark:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Button
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
            <label className="block text-xs font-semibold text-slate-500">
              Wertungskategorien
            </label>
            <div className="space-y-1.5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
                >
                  <span className="flex-1 text-sm font-medium">{cat.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setCategories((prev) =>
                        prev.map((c) => (c.id === cat.id ? { ...c, negative: !c.negative } : c)),
                      )
                    }
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                      cat.negative
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                    }`}
                  >
                    {cat.negative ? 'Abzug (−)' : 'Plus (+)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategories((prev) => prev.filter((c) => c.id !== cat.id))}
                    className="p-1 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                placeholder="Neue Kategorie (z.B. Militär, Münzen)..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
