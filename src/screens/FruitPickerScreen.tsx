import { useMemo, useState } from 'preact/hooks';
import {
  FRUITS,
  PALETTES,
  TOTAL_COMBOS,
  formatComboLabel,
  makeComboId,
} from '../data/fruits';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AnonymousTwinPoster } from '../svg/AnonymousTwinPoster';
import { IconBack, IconCheck, IconLock } from '../svg/VillageIcons';
import type { AvatarClaim, FruitId } from '../types';
import { isReservedVisibleName } from '../data/admin';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticSuccess, hapticTap, hapticWarning } from '../utils/haptics';

interface FruitPickerScreenProps {
  claims: Record<string, AvatarClaim>;
  onBack: () => void;
  onConfirm: (
    fruitId: FruitId,
    paletteId: string,
    visibleName: string
  ) => Promise<{ ok: boolean; reason?: string }>;
}

export function FruitPickerScreen({ claims, onBack, onConfirm }: FruitPickerScreenProps) {
  const [selectedFruit, setSelectedFruit] = useState<FruitId>('mango');
  const [selectedPalette, setSelectedPalette] = useState<string>('golden');
  const [lockedNote, setLockedNote] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [visibleName, setVisibleName] = useState('');
  const cleanName = visibleName.trim().replace(/\s+/g, ' ');
  const nameReserved = isReservedVisibleName(cleanName);
  const nameValid = cleanName.length >= 2 && cleanName.length <= 20 && !nameReserved;

  const claimedCount = useMemo(() => Object.keys(claims).length, [claims]);
  const availableCount = Math.max(0, TOTAL_COMBOS - claimedCount);

  const activeComboId = makeComboId(selectedFruit, selectedPalette);
  const activeClaim = claims[activeComboId];
  const previewLabel = formatComboLabel(selectedFruit, selectedPalette);

  const handleSelectFruit = (fruitId: FruitId, defaultPaletteId: string) => {
    sound.unlock();
    sound.tap();
    hapticTap();
    setSelectedFruit(fruitId);
    setLockedNote(null);

    const combo = makeComboId(fruitId, selectedPalette);
    if (claims[combo]) {
      const defCombo = makeComboId(fruitId, defaultPaletteId);
      if (!claims[defCombo]) {
        setSelectedPalette(defaultPaletteId);
      } else {
        const firstFree = PALETTES.find((p) => !claims[makeComboId(fruitId, p.id)]);
        if (firstFree) setSelectedPalette(firstFree.id);
      }
    }
  };

  const handleSelectPalette = (paletteId: string) => {
    sound.unlock();
    const combo = makeComboId(selectedFruit, paletteId);
    const existing = claims[combo];
    if (existing) {
      sound.locked();
      hapticWarning();
      setLockedNote(`Claimed by a resident of ${existing.laneName}`);
      return;
    }
    sound.select();
    hapticTap();
    setLockedNote(null);
    setSelectedPalette(paletteId);
  };

  const handleConfirm = async () => {
    if (claiming || activeClaim) return;
    if (!nameValid) {
      sound.locked();
      hapticWarning();
      setLockedNote(
        nameReserved ? 'That name is reserved — pick another!' : 'Enter a visible name (2–20 characters).'
      );
      return;
    }
    sound.unlock();
    hapticMedium();
    setClaiming(true);
    try {
      const res = await onConfirm(selectedFruit, selectedPalette, cleanName);
      if (res.ok) {
        sound.claimFanfare();
        hapticSuccess();
      } else {
        sound.locked();
        hapticWarning();
        setLockedNote(res.reason ?? 'Combo just claimed — pick another colour!');
      }
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div class="flex h-full w-full flex-col bg-cream text-bark safe-pt safe-pb">
      {/* Header */}
      <div class="flex items-center justify-between px-4 pb-2 pt-2">
        <button
          type="button"
          onClick={() => {
            sound.tap();
            onBack();
          }}
          class="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6D6BC] bg-white shadow-card active:scale-95"
          aria-label="Go back"
        >
          <IconBack size={18} />
        </button>

        <div class="rounded-full border border-[#EAD5AE] bg-[#FDF1D6] px-3 py-1 text-[10.5px] font-extrabold tracking-wide text-bark">
          AMRITA&apos;S SECRET VILLAGE
        </div>

        <div class="w-9" />
      </div>

      <div class="px-5 text-center">
        <h1 class="text-[24px] font-extrabold tracking-tight text-[#A56F26]">
          Claim Your Fruit
        </h1>
        <p class="mt-0.5 text-[12.5px] text-bark-soft">
          Pick a fruit and an available colour. No two villagers can have the same combo!
        </p>
        <div class="mt-2 inline-block rounded-full border border-[#E7D3B1] bg-[#F5E8CE] px-3 py-0.5 text-[11.5px] font-bold text-bark">
          {availableCount} / {TOTAL_COMBOS} Combos Available
        </div>
      </div>

      <div class="scroll-y mt-2 flex-1 px-4 pb-2">
        <div class="mb-3">
          <AnonymousTwinPoster />
        </div>
        <div class="grid grid-cols-3 gap-2.5">
          {FRUITS.map((fruit) => {
            const isSelected = fruit.id === selectedFruit;
            const previewPalette = isSelected ? selectedPalette : fruit.defaultPaletteId;
            return (
              <button
                key={fruit.id}
                type="button"
                onClick={() => handleSelectFruit(fruit.id, fruit.defaultPaletteId)}
                class={`relative flex flex-col items-center justify-center rounded-2xl border-2 px-1 py-2.5 transition-transform active:scale-95 ${
                  isSelected
                    ? 'border-[#C99B3B] border-dashed bg-[#FDF4DC] shadow-sm'
                    : 'border-[#ECE0CC] bg-white shadow-card'
                }`}
              >
                {isSelected && (
                  <span class="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#C99B3B]">
                    <IconCheck size={10} />
                  </span>
                )}
                <FruitAvatar
                  fruitId={fruit.id}
                  paletteId={previewPalette}
                  size={48}
                  className={isSelected ? 'anim-fruit-bounce' : ''}
                />
                <span class="mt-1 text-[11.5px] font-bold text-bark">{fruit.name}</span>
                {isSelected && (
                  <span class="mt-0.5 rounded-full bg-[#E6C56F] px-2 py-0.5 text-[8.5px] font-extrabold tracking-wider text-bark">
                    SELECTED
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Palette + Confirm Dock */}
      <div class="border-t border-[#ECDFCA] bg-[#FFFDF8] px-4 pb-3 pt-3 shadow-[0_-6px_18px_rgba(75,46,30,0.06)]">
        <div class="text-center">
          <p class="text-[12.5px] font-extrabold text-bark">Choose Colour Palette</p>
          <p class="flex items-center justify-center gap-1 text-[10.5px] text-bark-soft">
            <IconLock size={11} color="#8D7666" />
            locked swatches are already claimed
          </p>
        </div>

        {/* Horizontal scrollable swatches (32 palettes) */}
        <div class="scroll-y mt-2.5 flex max-h-[82px] flex-wrap items-center justify-center gap-2 pb-1">
          {PALETTES.map((palette) => {
            const comboId = makeComboId(selectedFruit, palette.id);
            const isClaimed = Boolean(claims[comboId]);
            const isSelected = palette.id === selectedPalette && !isClaimed;

            return (
              <button
                key={palette.id}
                type="button"
                onClick={() => handleSelectPalette(palette.id)}
                title={
                  isClaimed
                    ? `Claimed by a resident of ${claims[comboId].laneName}`
                    : palette.name
                }
                class={`relative flex h-8 w-8 items-center justify-center rounded-full transition-transform active:scale-90 ${
                  isClaimed
                    ? 'border border-[#C9BBAE] bg-[#E5DDD5] opacity-65'
                    : isSelected
                    ? 'ring-2 ring-bark ring-offset-2'
                    : 'border border-black/15'
                }`}
                style={!isClaimed ? { backgroundColor: palette.fill } : undefined}
                aria-label={palette.name}
              >
                {isClaimed ? (
                  <IconLock size={13} color="#6E5A4E" />
                ) : isSelected ? (
                  <IconCheck size={14} color="#FFFFFF" />
                ) : null}
              </button>
            );
          })}
        </div>

        {lockedNote && (
          <p class="mt-1.5 rounded-lg bg-[#FCE7E4] px-2.5 py-1 text-center text-[11px] font-bold text-[#A53127]">
            {lockedNote}
          </p>
        )}

        <div class="mt-2.5">
          <label class="block text-center text-[12.5px] font-extrabold text-bark" for="visible-name">
            Your Visible Name
          </label>
          <input
            id="visible-name"
            type="text"
            value={visibleName}
            maxLength={20}
            autoComplete="off"
            placeholder="e.g. Asha, Chai Lover…"
            onInput={(e) => setVisibleName((e.target as HTMLInputElement).value)}
            class="mt-1 w-full rounded-xl border border-[#E6D6BC] bg-white px-3 py-2 text-center text-[14px] font-bold text-bark outline-none focus:border-[#C99B3B]"
          />
          <p class="mt-0.5 text-center text-[10.5px] text-bark-soft">
            {nameReserved ? (
              <span class="font-bold text-[#A53127]">That name is reserved — please pick another.</span>
            ) : (
              'Permanent once confirmed (cannot be changed or deleted).'
            )}
          </p>
        </div>

        <div class="mt-2.5 text-center text-[12px] text-bark-soft">
          {activeClaim ? (
            <span class="font-bold text-[#A53127]">Pick an unlocked colour to continue</span>
          ) : (
            <>
              Combination Unique! Claim:{' '}
              <span class="font-extrabold text-bark">{previewLabel}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={claiming || Boolean(activeClaim) || !nameValid}
          class="btn-coral mt-2.5 w-full rounded-2xl px-6 py-3 text-[15.5px] font-extrabold text-white disabled:opacity-55"
        >
          {claiming ? 'Locking your 1-of-1 avatar…' : '✨ Confirm Avatar'}
        </button>

        <p class="mt-1.5 text-center text-[10.5px] text-bark-soft">
          Once confirmed, this combination is yours forever.
        </p>
      </div>
    </div>
  );
}
