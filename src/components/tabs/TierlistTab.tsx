import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  Move,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useWikiTranslator } from '../../hooks/useWikiTranslator';
import { getText } from '../../lib/i18n';
import {
  getTierColorPreset,
  RARITY_RING_COLOR,
  TIER_COLOR_KEYS,
  TIER_COLOR_PRESETS,
} from '../../lib/rarityStyles';
import type { TierColorKey, TierlistMode, TierRowConfig, WikiUnit } from '../../types/wiki';
import { AssetArtwork } from '../AssetArtwork';

interface TierlistTabProps {
  units: WikiUnit[];
  tierRows: TierRowConfig[];
  tierUnitOrder: string[];
  onSelectUnit: (unit: WikiUnit) => void;
  onSaveTierRows: (rows: TierRowConfig[]) => Promise<void>;
  onMoveUnitTier: (unit: WikiUnit, nextTier: string, nextOrder: string[]) => Promise<void>;
  onSwapUnits: (
    unitA: WikiUnit,
    unitB: WikiUnit,
    nextOrder: string[],
    nextTierA: string,
    nextTierB: string,
  ) => Promise<void>;
  onAdminQuickRank: () => void;
}

const MODES: TierlistMode[] = ['Overall Meta', 'Infinite Mode', 'Boss Raids', 'Beginner'];

export function TierlistTab({
  units,
  tierRows,
  tierUnitOrder,
  onSelectUnit,
  onSaveTierRows,
  onMoveUnitTier,
  onSwapUnits,
  onAdminQuickRank,
}: TierlistTabProps) {
  const { isAdmin } = useAuth();
  const { lang } = useLanguage();
  const { tr } = useWikiTranslator();
  const t = getText(lang);
  const [mode, setMode] = useState<TierlistMode>('Overall Meta');

  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState<TierColorKey>('coral');
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editColor, setEditColor] = useState<TierColorKey>('yellow');
  const [busy, setBusy] = useState(false);
  const [dragUnitId, setDragUnitId] = useState<string | null>(null);
  const [dragOverRowId, setDragOverRowId] = useState<string | null>(null);
  const [dragOverUnitId, setDragOverUnitId] = useState<string | null>(null);
  const [touchReorderMode, setTouchReorderMode] = useState(false);
  const [touchGhost, setTouchGhost] = useState<{ unit: WikiUnit; x: number; y: number } | null>(
    null,
  );
  const [barFeedback, setBarFeedback] = useState<string | null>(null);

  const touchPendingRef = useRef<{
    unit: WikiUnit;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    timerId: number | null;
    active: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const orderedUnits = useMemo(() => {
    if (tierUnitOrder.length === 0) return units;
    const orderIndex = new Map<string, number>();
    tierUnitOrder.forEach((id, idx) => orderIndex.set(id, idx));
    const origIndex = new Map<string, number>();
    units.forEach((u, idx) => origIndex.set(u.id, idx));

    return [...units].sort((a, b) => {
      const idxA = orderIndex.get(a.id);
      const idxB = orderIndex.get(b.id);
      if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
      if (idxA !== undefined) return -1;
      if (idxB !== undefined) return 1;
      return (origIndex.get(a.id) ?? 0) - (origIndex.get(b.id) ?? 0);
    });
  }, [units, tierUnitOrder]);

  const { groupedByRowId, unmatchedUnits, rowByUnitId } = useMemo(() => {
    const map: Record<string, WikiUnit[]> = {};
    for (const row of tierRows) {
      map[row.id] = [];
    }
    const unmatched: WikiUnit[] = [];
    const byUnit: Record<string, TierRowConfig | null> = {};

    for (const unit of orderedUnits) {
      const rank = (unit.tierByMode?.[mode] ?? unit.tier).trim();
      const matchedRow = tierRows.find(
        (r) =>
          r.id.toLowerCase() === rank.toLowerCase() ||
          r.label.toLowerCase() === rank.toLowerCase(),
      );
      if (matchedRow) {
        map[matchedRow.id].push(unit);
        byUnit[unit.id] = matchedRow;
      } else {
        unmatched.push(unit);
        byUnit[unit.id] = null;
      }
    }

    return { groupedByRowId: map, unmatchedUnits: unmatched, rowByUnitId: byUnit };
  }, [orderedUnits, tierRows, mode]);

  const makeRowId = (label: string) => {
    const base = label
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const prefix = base || 'tier';
    if (!tierRows.some((r) => r.id === prefix)) return prefix;
    return `${prefix}_${Date.now().toString(36)}`;
  };

  const handleAddRow = async () => {
    const trimmed = newLabel.trim();
    if (!trimmed || busy) return;
    if (tierRows.length >= 25) {
      setBarFeedback('สร้างแท่ง Tier ได้สูงสุด 25 แท่ง');
      return;
    }
    if (tierRows.some((r) => r.label.toLowerCase() === trimmed.toLowerCase())) {
      setBarFeedback(`มีแท่ง Tier "${trimmed}" อยู่แล้ว`);
      return;
    }
    setBusy(true);
    setBarFeedback(null);
    try {
      const next: TierRowConfig[] = [
        ...tierRows,
        { id: makeRowId(trimmed), label: trimmed.slice(0, 40), color: newColor },
      ];
      await onSaveTierRows(next);
      setNewLabel('');
      setBarFeedback(`เพิ่มแท่ง "${trimmed}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRow = async (row: TierRowConfig) => {
    if (tierRows.length <= 1 || busy) return;
    setBusy(true);
    setBarFeedback(null);
    try {
      const next = tierRows.filter((r) => r.id !== row.id);
      await onSaveTierRows(next);
      if (editingRowId === row.id) setEditingRowId(null);
      setBarFeedback(`ลบแท่ง "${row.label}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const handleMoveRow = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= tierRows.length || busy) return;
    setBusy(true);
    setBarFeedback(null);
    try {
      const next = [...tierRows];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      await onSaveTierRows(next);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEditRow = async (row: TierRowConfig) => {
    const trimmed = editLabel.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setBarFeedback(null);
    try {
      const next = tierRows.map((r) =>
        r.id === row.id ? { ...r, label: trimmed.slice(0, 40), color: editColor } : r,
      );
      await onSaveTierRows(next);
      setEditingRowId(null);
      setBarFeedback(`อัปเดตแท่ง "${trimmed}" เรียบร้อยแล้ว`);
    } finally {
      setBusy(false);
    }
  };

  const executeDropOnRow = useCallback(
    async (sourceUnitId: string, row: TierRowConfig) => {
      setDragOverRowId(null);
      setDragOverUnitId(null);
      setDragUnitId(null);
      if (!isAdmin || busy) return;
      const draggedUnit = orderedUnits.find((u) => u.id === sourceUnitId);
      if (!draggedUnit) return;

      const currentRow = rowByUnitId[draggedUnit.id];
      const rowUnits = groupedByRowId[row.id] ?? [];
      const alreadyLastInSameRow =
        currentRow?.id === row.id && rowUnits[rowUnits.length - 1]?.id === draggedUnit.id;
      if (alreadyLastInSameRow) return;

      const nextOrder = orderedUnits.map((u) => u.id).filter((id) => id !== draggedUnit.id);
      nextOrder.push(draggedUnit.id);

      setBusy(true);
      setBarFeedback(null);
      try {
        await onMoveUnitTier(draggedUnit, row.label, nextOrder);
        setBarFeedback(
          currentRow?.id === row.id
            ? `ย้าย ${draggedUnit.name} ไปท้ายแท่ง ${row.label} แล้ว`
            : `ย้าย ${draggedUnit.name} ไปอยู่แท่ง ${row.label} แล้ว`,
        );
      } finally {
        setBusy(false);
      }
    },
    [busy, groupedByRowId, isAdmin, onMoveUnitTier, orderedUnits, rowByUnitId],
  );

  const executeDropOnUnit = useCallback(
    async (sourceUnitId: string, targetUnit: WikiUnit) => {
      setDragOverRowId(null);
      setDragOverUnitId(null);
      setDragUnitId(null);
      if (!isAdmin || busy) return;
      const draggedUnit = orderedUnits.find((u) => u.id === sourceUnitId);
      if (!draggedUnit || draggedUnit.id === targetUnit.id) return;

      const nextOrder = orderedUnits.map((u) => u.id);
      const idxA = nextOrder.indexOf(draggedUnit.id);
      const idxB = nextOrder.indexOf(targetUnit.id);
      if (idxA === -1 || idxB === -1) return;
      [nextOrder[idxA], nextOrder[idxB]] = [nextOrder[idxB], nextOrder[idxA]];

      const draggedRow = rowByUnitId[draggedUnit.id];
      const targetRow = rowByUnitId[targetUnit.id];
      const sameRow = (draggedRow?.id ?? null) === (targetRow?.id ?? null);

      const nextTierA = sameRow
        ? draggedUnit.tier
        : targetRow
          ? targetRow.label
          : targetUnit.tier;
      const nextTierB = sameRow
        ? targetUnit.tier
        : draggedRow
          ? draggedRow.label
          : draggedUnit.tier;

      setBusy(true);
      setBarFeedback(null);
      try {
        await onSwapUnits(draggedUnit, targetUnit, nextOrder, nextTierA, nextTierB);
        setBarFeedback(`สลับช่อง ${draggedUnit.name} ↔ ${targetUnit.name} แล้ว`);
      } finally {
        setBusy(false);
      }
    },
    [busy, isAdmin, onSwapUnits, orderedUnits, rowByUnitId],
  );

  const handleDropOnRow = async (row: TierRowConfig) => {
    if (!dragUnitId) return;
    await executeDropOnRow(dragUnitId, row);
  };

  const handleDropOnUnit = async (targetUnit: WikiUnit) => {
    if (!dragUnitId) return;
    await executeDropOnUnit(dragUnitId, targetUnit);
  };

  const resolveTouchDropTarget = useCallback(
    (clientX: number, clientY: number, sourceUnitId: string) => {
      const el = document.elementFromPoint(clientX, clientY);
      const unitEl = el?.closest('[data-tier-unit-id]') as HTMLElement | null;
      const unitId = unitEl?.dataset.tierUnitId;
      if (unitId && unitId !== sourceUnitId) {
        return { kind: 'unit' as const, unitId };
      }
      const rowEl = el?.closest('[data-tier-row-id]') as HTMLElement | null;
      const rowId = rowEl?.dataset.tierRowId;
      if (rowId) {
        return { kind: 'row' as const, rowId };
      }
      return null;
    },
    [],
  );

  const touchStateRef = useRef({
    touchReorderMode,
    orderedUnits,
    tierRows,
    executeDropOnRow,
    executeDropOnUnit,
    resolveTouchDropTarget,
  });
  touchStateRef.current = {
    touchReorderMode,
    orderedUnits,
    tierRows,
    executeDropOnRow,
    executeDropOnUnit,
    resolveTouchDropTarget,
  };

  useEffect(() => {
    if (!isAdmin) return;

    const handleWindowTouchMove = (ev: TouchEvent) => {
      const pending = touchPendingRef.current;
      if (!pending || ev.touches.length === 0) return;

      const touch = ev.touches[0];
      pending.lastX = touch.clientX;
      pending.lastY = touch.clientY;

      if (!pending.active) {
        const dx = Math.abs(touch.clientX - pending.startX);
        const dy = Math.abs(touch.clientY - pending.startY);
        if (touchStateRef.current.touchReorderMode) {
          if (dx > 4 || dy > 4) {
            ev.preventDefault();
            pending.active = true;
            setDragUnitId(pending.unit.id);
            setTouchGhost({ unit: pending.unit, x: touch.clientX, y: touch.clientY });
          }
        } else if (dx > 8 || dy > 8) {
          if (pending.timerId !== null) window.clearTimeout(pending.timerId);
          touchPendingRef.current = null;
        }
        return;
      }

      ev.preventDefault();
      setTouchGhost({ unit: pending.unit, x: touch.clientX, y: touch.clientY });

      if (touch.clientY < 76) {
        window.scrollBy(0, -10);
      } else if (touch.clientY > window.innerHeight - 76) {
        window.scrollBy(0, 10);
      }

      const target = touchStateRef.current.resolveTouchDropTarget(
        touch.clientX,
        touch.clientY,
        pending.unit.id,
      );
      if (target?.kind === 'unit') {
        setDragOverUnitId((prev) => (prev === target.unitId ? prev : target.unitId));
        setDragOverRowId((prev) => (prev === null ? prev : null));
      } else if (target?.kind === 'row') {
        setDragOverRowId((prev) => (prev === target.rowId ? prev : target.rowId));
        setDragOverUnitId((prev) => (prev === null ? prev : null));
      } else {
        setDragOverUnitId((prev) => (prev === null ? prev : null));
        setDragOverRowId((prev) => (prev === null ? prev : null));
      }
    };

    const handleWindowTouchEnd = (ev: TouchEvent) => {
      const pending = touchPendingRef.current;
      if (!pending) return;
      if (pending.timerId !== null) window.clearTimeout(pending.timerId);
      touchPendingRef.current = null;

      if (!pending.active) return;

      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 320);

      const touch = ev.changedTouches[0];
      const dropX = touch ? touch.clientX : pending.lastX;
      const dropY = touch ? touch.clientY : pending.lastY;

      setTouchGhost(null);
      setDragUnitId(null);
      setDragOverUnitId(null);
      setDragOverRowId(null);

      const target = touchStateRef.current.resolveTouchDropTarget(dropX, dropY, pending.unit.id);
      if (target?.kind === 'unit') {
        const targetUnit = touchStateRef.current.orderedUnits.find((u) => u.id === target.unitId);
        if (targetUnit) {
          void touchStateRef.current.executeDropOnUnit(pending.unit.id, targetUnit);
        }
      } else if (target?.kind === 'row') {
        const targetRow = touchStateRef.current.tierRows.find((r) => r.id === target.rowId);
        if (targetRow) {
          void touchStateRef.current.executeDropOnRow(pending.unit.id, targetRow);
        }
      }
    };

    window.addEventListener('touchmove', handleWindowTouchMove, { passive: false });
    window.addEventListener('touchend', handleWindowTouchEnd);
    window.addEventListener('touchcancel', handleWindowTouchEnd);
    return () => {
      if (
        touchPendingRef.current?.timerId !== null &&
        touchPendingRef.current?.timerId !== undefined
      ) {
        window.clearTimeout(touchPendingRef.current.timerId);
      }
      touchPendingRef.current = null;
      window.removeEventListener('touchmove', handleWindowTouchMove);
      window.removeEventListener('touchend', handleWindowTouchEnd);
      window.removeEventListener('touchcancel', handleWindowTouchEnd);
    };
  }, [isAdmin]);

  const handleTileTouchStart = (e: React.TouchEvent, unit: WikiUnit) => {
    if (!isAdmin || busy || e.touches.length !== 1) return;
    if (touchPendingRef.current?.timerId !== null && touchPendingRef.current?.timerId !== undefined) {
      window.clearTimeout(touchPendingRef.current.timerId);
    }
    const touch = e.touches[0];
    const pending: {
      unit: WikiUnit;
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      timerId: number | null;
      active: boolean;
    } = {
      unit,
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastY: touch.clientY,
      timerId: null,
      active: false,
    };

    if (!touchReorderMode) {
      pending.timerId = window.setTimeout(() => {
        if (touchPendingRef.current !== pending || pending.active) return;
        pending.active = true;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(20);
        }
        setDragUnitId(unit.id);
        setTouchGhost({ unit, x: pending.lastX, y: pending.lastY });
      }, 180);
    }

    touchPendingRef.current = pending;
  };

  const handleTileClick = (unit: WikiUnit) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onSelectUnit(unit);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold font-display text-[var(--pr-text)]">
            {t.tierlistTitle}
          </h2>
          <p className="text-xs text-[var(--pr-muted)] mt-0.5">{t.tierlistDesc}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-xl overflow-x-auto w-fit">
            {MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  mode === m
                    ? 'bg-[#3B82F6] text-white font-semibold shadow-sm'
                    : 'text-[var(--pr-muted)] hover:text-[var(--pr-text)] hover:bg-[var(--pr-card)]'
                }`}
              >
                {tr(m)}
              </button>
            ))}
          </div>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setTouchReorderMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                  touchReorderMode
                    ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                    : 'bg-[var(--pr-card)] hover:bg-[var(--pr-secondary)] text-[var(--pr-text)] border-[var(--pr-border)]'
                }`}
              >
                <Move className="w-3.5 h-3.5" />
                {touchReorderMode ? 'โหมดลากสลับช่อง: เปิด' : 'โหมดลากมือถือ'}
              </button>
              <button
                type="button"
                onClick={onAdminQuickRank}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[var(--pr-card)] hover:bg-[var(--pr-secondary)] text-[var(--pr-text)] border border-[var(--pr-border)] rounded-xl transition-colors whitespace-nowrap"
              >
                <Award className="w-3.5 h-3.5 text-[#3B82F6]" />
                จัดอันดับทั้งหมด
              </button>
            </>
          )}
        </div>
      </div>

      {isAdmin && (
        <div className="bg-[var(--pr-sidebar)] border border-[var(--pr-border)] rounded-2xl p-4 space-y-2.5">
          <div className="flex flex-col md:flex-row md:items-center gap-2.5">
            <input
              type="text"
              value={newLabel}
              maxLength={40}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleAddRow();
                }
              }}
              placeholder="เพิ่มแท่ง Tier ใหม่ (เช่น SSS, Meta, Fram) · ลากตัวละครสลับช่องหรือย้ายแท่งได้"
              className="flex-1 px-3.5 py-2 text-xs bg-[#0B1020] border border-[var(--pr-border)] rounded-xl text-[var(--pr-text)] placeholder:text-[var(--pr-muted)]/60 focus:outline-none focus:border-[#3B82F6]"
            />

            <div className="flex items-center gap-1.5 flex-wrap">
              {TIER_COLOR_KEYS.map((key) => {
                const preset = TIER_COLOR_PRESETS[key];
                const selected = newColor === key;
                return (
                  <button
                    key={key}
                    type="button"
                    title={preset.name}
                    aria-label={`เลือกสี ${preset.name}`}
                    onClick={() => setNewColor(key)}
                    className={`w-5 h-5 rounded-full ${preset.dotBg} transition-transform ${
                      selected
                        ? 'ring-2 ring-[var(--pr-text)] ring-offset-2 ring-offset-[var(--pr-sidebar)] scale-110'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              disabled={busy || !newLabel.trim()}
              onClick={() => void handleAddRow()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-xl disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มแท่ง Tier
            </button>
          </div>

          <p className="text-[11px] text-[var(--pr-muted)]">
            {touchReorderMode
              ? 'โหมดลากมือถือเปิดอยู่: แตะที่รูปตัวละครแล้วลากสลับช่องหรือย้ายแท่งได้ทันที'
              : 'บนมือถือ: กดค้างที่รูปตัวละครสักครู่แล้วลากเพื่อสลับช่อง (หรือเปิด "โหมดลากมือถือ" ด้านบน)'}
          </p>

          {barFeedback && (
            <p className="text-xs text-emerald-300 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 shrink-0" />
              {barFeedback}
            </p>
          )}
        </div>
      )}

      {/* TierMaker Rows */}
      <div className="border border-[var(--pr-border)] rounded-2xl overflow-hidden divide-y divide-[var(--pr-border)] bg-[var(--pr-sidebar)] shadow-lg">
        {tierRows.map((row, idx) => {
          const list = groupedByRowId[row.id] ?? [];
          const preset = getTierColorPreset(row.color);
          const isEditingThis = editingRowId === row.id;
          const isDragOver = dragOverRowId === row.id;

          return (
            <div
              key={row.id}
              data-tier-row-id={row.id}
              onDragOver={(e) => {
                if (!isAdmin || !dragUnitId) return;
                e.preventDefault();
                if (dragOverRowId !== row.id) setDragOverRowId(row.id);
              }}
              onDragLeave={() => {
                if (dragOverRowId === row.id) setDragOverRowId(null);
              }}
              onDrop={(e) => {
                if (!isAdmin) return;
                e.preventDefault();
                void handleDropOnRow(row);
              }}
              className={`flex flex-col sm:flex-row items-stretch transition-colors ${
                isDragOver ? 'ring-2 ring-inset ring-[#3B82F6]' : ''
              }`}
            >
              {/* Colored Tier Label Column */}
              <div
                className={`sm:w-32 lg:w-36 px-3 py-3 flex flex-col items-center justify-center gap-1.5 border-b sm:border-b-0 sm:border-r border-black/30 shrink-0 ${preset.barBg} ${preset.barText}`}
              >
                {isEditingThis ? (
                  <div className="w-full space-y-2">
                    <input
                      type="text"
                      value={editLabel}
                      maxLength={40}
                      autoFocus
                      onChange={(e) => setEditLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleSaveEditRow(row);
                        }
                        if (e.key === 'Escape') setEditingRowId(null);
                      }}
                      className="w-full px-2 py-1 text-xs font-bold text-center bg-white/90 text-slate-950 rounded border border-black/20 focus:outline-none"
                    />
                    <div className="flex flex-wrap justify-center gap-1">
                      {TIER_COLOR_KEYS.map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setEditColor(key)}
                          className={`w-3.5 h-3.5 rounded-full border border-black/30 ${TIER_COLOR_PRESETS[key].dotBg} ${
                            editColor === key ? 'ring-2 ring-slate-950 scale-110' : ''
                          }`}
                          aria-label={TIER_COLOR_PRESETS[key].name}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        disabled={busy || !editLabel.trim()}
                        onClick={() => void handleSaveEditRow(row)}
                        className="p-1 rounded bg-slate-950 text-white hover:bg-slate-800"
                        aria-label="บันทึก"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRowId(null)}
                        className="p-1 rounded bg-black/20 text-slate-950 hover:bg-black/30"
                        aria-label="ยกเลิก"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="text-base sm:text-lg font-extrabold font-display text-center leading-tight break-words">
                      {row.label}
                    </span>

                    {isAdmin && (
                      <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-black/15">
                        <button
                          type="button"
                          disabled={busy || idx === 0}
                          onClick={() => void handleMoveRow(idx, -1)}
                          title="เลื่อนขึ้น"
                          aria-label={`เลื่อนแท่ง ${row.label} ขึ้น`}
                          className="p-1 rounded hover:bg-black/15 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busy || idx === tierRows.length - 1}
                          onClick={() => void handleMoveRow(idx, 1)}
                          title="เลื่อนลง"
                          aria-label={`เลื่อนแท่ง ${row.label} ลง`}
                          className="p-1 rounded hover:bg-black/15 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setEditingRowId(row.id);
                            setEditLabel(row.label);
                            setEditColor(row.color);
                          }}
                          title="แก้ไขชื่อ/สี"
                          aria-label={`แก้ไขแท่ง ${row.label}`}
                          className="p-1 rounded hover:bg-black/15"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={busy || tierRows.length <= 1}
                          onClick={() => void handleDeleteRow(row)}
                          title={tierRows.length <= 1 ? 'ต้องมีอย่างน้อย 1 แท่ง' : `ลบแท่ง ${row.label}`}
                          aria-label={`ลบแท่ง ${row.label}`}
                          className="p-1 rounded hover:bg-rose-600 hover:text-white disabled:opacity-30 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Character Tiles */}
              <div
                className={`flex-1 p-2.5 sm:p-3 flex flex-wrap items-start content-start gap-2 min-h-[88px] transition-colors ${
                  isDragOver ? 'bg-[#3B82F6]/12' : 'bg-[var(--pr-card)]'
                }`}
              >
                {list.length === 0 ? (
                  <div className="w-full min-h-[64px] flex items-center px-2 text-xs text-[var(--pr-muted)]">
                    {isAdmin
                      ? `ยังไม่มีตัวละครในแท่ง ${row.label} — ลากตัวละครมาวางที่นี่หรือตั้งค่าใน Admin`
                      : lang === 'th'
                        ? `ยังไม่มีตัวละครในแท่ง ${row.label}`
                        : `No units ranked in ${row.label}.`}
                  </div>
                ) : (
                  list.map((unit) => {
                    const isDraggingThis = dragUnitId === unit.id;
                    const isDropTarget = dragOverUnitId === unit.id;
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        data-tier-unit-id={unit.id}
                        draggable={isAdmin}
                        onTouchStart={(e) => handleTileTouchStart(e, unit)}
                        onContextMenu={(e) => {
                          if (isAdmin) e.preventDefault();
                        }}
                        onDragStart={(e) => {
                          if (!isAdmin) return;
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', unit.id);
                          setDragUnitId(unit.id);
                        }}
                        onDragEnd={() => {
                          setDragUnitId(null);
                          setDragOverRowId(null);
                          setDragOverUnitId(null);
                        }}
                        onDragOver={(e) => {
                          if (!isAdmin || !dragUnitId || dragUnitId === unit.id) return;
                          e.preventDefault();
                          e.stopPropagation();
                          if (dragOverRowId !== null) setDragOverRowId(null);
                          if (dragOverUnitId !== unit.id) setDragOverUnitId(unit.id);
                        }}
                        onDragLeave={(e) => {
                          if (!isAdmin) return;
                          e.stopPropagation();
                          if (dragOverUnitId === unit.id) setDragOverUnitId(null);
                        }}
                        onDrop={(e) => {
                          if (!isAdmin) return;
                          e.preventDefault();
                          e.stopPropagation();
                          void handleDropOnUnit(unit);
                        }}
                        onClick={() => handleTileClick(unit)}
                        title={
                          isAdmin
                            ? `${unit.name} · ${lang === 'th' ? 'คลิกดูข้อมูล หรือลากสลับช่องกับตัวละครอื่น' : 'Click for info or drag to swap'}`
                            : `${unit.name} · ${unit.rarity} · ${t.cost} ${unit.deployCost.toLocaleString()} (${lang === 'th' ? 'คลิกเพื่อดูข้อมูล' : 'Click for info'})`
                        }
                        className={`group w-[68px] sm:w-[74px] flex flex-col items-center gap-1 p-1 rounded-xl border transition-all duration-150 select-none [-webkit-touch-callout:none] ${
                          isAdmin
                            ? `cursor-grab active:cursor-grabbing ${touchReorderMode ? 'touch-none' : ''}`
                            : 'cursor-pointer'
                        } ${
                          isDraggingThis
                            ? 'opacity-45 scale-95 bg-[#0B1020] border-[#3B82F6]/60'
                            : isDropTarget
                              ? 'ring-2 ring-[#3B82F6] bg-[#3B82F6]/20 border-[#3B82F6] scale-105 z-10 shadow-lg'
                              : 'bg-[var(--pr-sidebar)] hover:bg-[var(--pr-secondary)] border-[var(--pr-border)] hover:border-[#3B82F6]/70 hover:-translate-y-0.5'
                        }`}
                      >
                        <AssetArtwork
                          imageUrl={unit.imageUrl}
                          svgKey={unit.svgKey}
                          alt={unit.name}
                          rarity={unit.rarity}
                          className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg border ${RARITY_RING_COLOR[unit.rarity]} shrink-0`}
                        />
                        <span className="w-full text-[10px] sm:text-[11px] font-medium text-[var(--pr-text)] group-hover:text-[#60A5FA] truncate text-center leading-tight px-0.5">
                          {unit.name}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}

        {unmatchedUnits.length > 0 && (
          <div className="flex flex-col sm:flex-row items-stretch">
            <div className="sm:w-32 lg:w-36 px-3 py-3 flex items-center justify-center bg-[var(--pr-secondary)] text-[var(--pr-text)] border-b sm:border-b-0 sm:border-r border-[var(--pr-border)] shrink-0">
              <span className="text-sm font-bold text-center">Unranked</span>
            </div>
            <div className="flex-1 p-2.5 sm:p-3 flex flex-wrap items-start gap-2 bg-[var(--pr-card)] min-h-[88px]">
              {unmatchedUnits.map((unit) => {
                const isDraggingThis = dragUnitId === unit.id;
                const isDropTarget = dragOverUnitId === unit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    data-tier-unit-id={unit.id}
                    draggable={isAdmin}
                    onTouchStart={(e) => handleTileTouchStart(e, unit)}
                    onContextMenu={(e) => {
                      if (isAdmin) e.preventDefault();
                    }}
                    onDragStart={(e) => {
                      if (!isAdmin) return;
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', unit.id);
                      setDragUnitId(unit.id);
                    }}
                    onDragEnd={() => {
                      setDragUnitId(null);
                      setDragOverRowId(null);
                      setDragOverUnitId(null);
                    }}
                    onDragOver={(e) => {
                      if (!isAdmin || !dragUnitId || dragUnitId === unit.id) return;
                      e.preventDefault();
                      e.stopPropagation();
                      if (dragOverRowId !== null) setDragOverRowId(null);
                      if (dragOverUnitId !== unit.id) setDragOverUnitId(unit.id);
                    }}
                    onDragLeave={(e) => {
                      if (!isAdmin) return;
                      e.stopPropagation();
                      if (dragOverUnitId === unit.id) setDragOverUnitId(null);
                    }}
                    onDrop={(e) => {
                      if (!isAdmin) return;
                      e.preventDefault();
                      e.stopPropagation();
                      void handleDropOnUnit(unit);
                    }}
                    onClick={() => handleTileClick(unit)}
                    title={
                      isAdmin
                        ? `${unit.name} · ${lang === 'th' ? 'คลิกดูข้อมูล หรือลากสลับช่องกับตัวละครอื่น' : 'Click for info or drag to swap'}`
                        : `${unit.name} · ${unit.rarity} (${lang === 'th' ? 'คลิกเพื่อดูข้อมูล' : 'Click for info'})`
                    }
                    className={`group w-[68px] sm:w-[74px] flex flex-col items-center gap-1 p-1 rounded-xl border transition-all duration-150 select-none [-webkit-touch-callout:none] ${
                      isAdmin
                        ? `cursor-grab active:cursor-grabbing ${touchReorderMode ? 'touch-none' : ''}`
                        : 'cursor-pointer'
                    } ${
                      isDraggingThis
                        ? 'opacity-45 scale-95 bg-[#0B1020] border-[#3B82F6]/60'
                        : isDropTarget
                          ? 'ring-2 ring-[#3B82F6] bg-[#3B82F6]/20 border-[#3B82F6] scale-105 z-10 shadow-lg'
                          : 'bg-[var(--pr-sidebar)] hover:bg-[var(--pr-secondary)] border-[var(--pr-border)] hover:border-[#3B82F6]/70'
                    }`}
                  >
                    <AssetArtwork
                      imageUrl={unit.imageUrl}
                      svgKey={unit.svgKey}
                      alt={unit.name}
                      rarity={unit.rarity}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg border ${RARITY_RING_COLOR[unit.rarity]} shrink-0`}
                    />
                    <span className="w-full text-[10px] sm:text-[11px] font-medium text-[var(--pr-text)] group-hover:text-[#60A5FA] truncate text-center leading-tight px-0.5">
                      {unit.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {touchGhost && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-1/2 w-[74px] flex flex-col items-center gap-1 p-1 rounded-xl bg-[var(--pr-sidebar)]/95 border-2 border-[#3B82F6] shadow-2xl scale-105"
          style={{ left: touchGhost.x, top: touchGhost.y }}
          aria-hidden="true"
        >
          <AssetArtwork
            imageUrl={touchGhost.unit.imageUrl}
            svgKey={touchGhost.unit.svgKey}
            alt={touchGhost.unit.name}
            rarity={touchGhost.unit.rarity}
            className={`w-14 h-14 rounded-lg border ${RARITY_RING_COLOR[touchGhost.unit.rarity]} shrink-0`}
          />
          <span className="w-full text-[10px] font-semibold text-[#60A5FA] truncate text-center leading-tight px-0.5">
            {touchGhost.unit.name}
          </span>
        </div>
      )}

    </section>
  );
}
