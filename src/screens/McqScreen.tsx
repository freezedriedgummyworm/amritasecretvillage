import { useMemo, useState } from 'preact/hooks';
import {
  MCQ_QUESTIONS,
  getArtistOptionsForGenre,
  getOptionLabel,
  matchesOptionQuery,
  normalizeAnswer,
} from '../data/questions';
import { FruitAvatar } from '../svg/FruitAvatar';
import { IconBack } from '../svg/VillageIcons';
import type { FruitId, McqAnswers } from '../types';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface McqScreenProps {
  fruitId: FruitId;
  paletteId: string;
  avatarLabel: string;
  onComplete: (answers: McqAnswers) => void;
}

export function McqScreen({ fruitId, paletteId, avatarLabel, onComplete }: McqScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<McqAnswers>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [browseAllArtists, setBrowseAllArtists] = useState(false);

  const current = MCQ_QUESTIONS[stepIndex];
  const isArtistStep = current.key === 'artist';
  const rawOptions = isArtistStep
    ? getArtistOptionsForGenre(answers.language, browseAllArtists)
    : current.options;

  const filteredOptions = useMemo(() => {
    if (!current.searchable || !searchQuery.trim()) return rawOptions;
    return rawOptions.filter((opt) => matchesOptionQuery(opt, searchQuery));
  }, [rawOptions, current.searchable, searchQuery]);

  const selectedValues = normalizeAnswer(answers[current.key]);
  const isLast = stepIndex === MCQ_QUESTIONS.length - 1;
  const pct = Math.round(((stepIndex + 1) / MCQ_QUESTIONS.length) * 100);

  const handlePick = (val: string) => {
    sound.unlock();
    sound.select();
    hapticTap();
    setAnswers((prev) => {
      const curr = normalizeAnswer(prev[current.key]);
      const exists = curr.includes(val);
      const next = exists ? curr.filter((x) => x !== val) : [...curr, val];
      if (current.key === 'language') {
        return { ...prev, language: next };
      }
      return { ...prev, [current.key]: next };
    });
  };

  const handleNext = () => {
    if (selectedValues.length === 0) return;
    sound.unlock();
    if (isLast) {
      sound.claimFanfare();
      hapticSuccess();
      onComplete(answers as McqAnswers);
      return;
    }
    sound.pop();
    hapticTap();
    setSearchQuery('');
    setStepIndex((i) => i + 1);
  };

  const handleBack = () => {
    if (stepIndex === 0) return;
    sound.tap();
    hapticTap();
    setSearchQuery('');
    setStepIndex((i) => i - 1);
  };

  const langList = normalizeAnswer(answers.language);
  const subtitle =
    isArtistStep && !browseAllArtists && langList.length > 0
      ? `Top ${getOptionLabel('language', langList[0])} artists — or tap Browse All.`
      : current.subtitle;

  return (
    <div class="flex h-full w-full flex-col bg-cream text-bark safe-pt safe-pb">
      {/* Top Progress Bar (X / 20) */}
      <div class="flex items-center gap-3 px-4 pb-2 pt-2">
        <button
          type="button"
          onClick={handleBack}
          disabled={stepIndex === 0}
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E6D6BC] bg-white shadow-card disabled:opacity-35"
          aria-label="Previous question"
        >
          <IconBack size={18} />
        </button>

        <div class="flex-1">
          <div class="h-2.5 w-full overflow-hidden rounded-full bg-[#EADDC6]">
            <div
              class="h-full rounded-full bg-gradient-to-r from-[#F5A623] to-[#F26A4B] transition-all duration-200"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <span class="shrink-0 text-[12px] font-extrabold text-bark-soft">
          {stepIndex + 1} / {MCQ_QUESTIONS.length}
        </span>
      </div>

      {/* Avatar Badge */}
      <div class="mt-1 flex items-center justify-center gap-2 px-5">
        <FruitAvatar fruitId={fruitId} paletteId={paletteId} size={38} />
        <div class="rounded-full border border-[#EAD5AE] bg-[#FDF1D6] px-3 py-1 text-[11.5px] font-bold text-bark">
          Placing <span class="font-extrabold">{avatarLabel}</span>
        </div>
      </div>

      {/* Question Header */}
      <div class="mt-2.5 px-5 text-center">
        <h2 class="text-[19px] font-extrabold leading-tight text-bark">{current.title}</h2>
        <p class="mt-0.5 text-[12px] text-bark-soft">{subtitle}</p>
        <p class="mt-1 inline-block rounded-full bg-[#F5E8CE] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#A56F26]">
          Select 1 or more ({selectedValues.length} picked)
        </p>
      </div>

      {/* Optional Search + Browse All Artists toggle (Q2 Artist & Q3 Favourite Food) */}
      {current.searchable && (
        <div class="mt-2.5 flex items-center gap-2 px-4">
          <input
            type="text"
            value={searchQuery}
            onInput={(e) => setSearchQuery((e.currentTarget as HTMLInputElement).value)}
            placeholder={
              isArtistStep ? 'Search artist (e.g. Anirudh, rosie, Seedhe Maut)…' : 'Search food (e.g. Biryani, Dosa, Momos)…'
            }
            class="min-w-0 flex-1 rounded-xl border border-[#DFCEB2] bg-white px-3 py-2 text-[12.5px] text-bark outline-none focus:border-[#C99B3B]"
          />
          {isArtistStep && (
            <button
              type="button"
              onClick={() => {
                sound.tap();
                hapticTap();
                setBrowseAllArtists((b) => !b);
              }}
              class={`shrink-0 rounded-xl border-2 px-2.5 py-2 text-[11px] font-extrabold transition-colors ${
                browseAllArtists
                  ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark'
                  : 'border-[#E6D6BC] bg-white text-bark-soft'
              }`}
            >
              {browseAllArtists ? 'All Artists ✓' : 'Browse All'}
            </button>
          )}
        </div>
      )}

      {/* Scrollable Pill/Chip Grid */}
      <div class="scroll-y mt-3 flex-1 px-4 pb-3">
        {filteredOptions.length === 0 ? (
          <p class="mt-8 text-center text-[12.5px] font-semibold text-bark-soft">
            No matches for “{searchQuery}”.
            {isArtistStep && !browseAllArtists && ' Try tapping Browse All!'}
          </p>
        ) : (
          <div class="grid grid-cols-2 gap-2">
            {filteredOptions.map((opt) => {
              const active = selectedValues.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handlePick(opt.value)}
                  class={`relative flex items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left text-[12px] font-bold transition-all active:scale-[0.97] ${
                    active
                      ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark shadow-sm'
                      : 'border-[#EDE1CC] bg-white text-bark-soft shadow-card'
                  }`}
                >
                  <span class="shrink-0 text-[15px] leading-none">{opt.emoji}</span>
                  <span class="flex-1 leading-tight">{opt.label}</span>
                  {active && (
                    <span class="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#C99B3B] text-[9px] font-black text-white">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Continue CTA */}
      <div class="px-5 pb-3 pt-2">
        <button
          type="button"
          onClick={handleNext}
          disabled={selectedValues.length === 0}
          class="btn-golden w-full rounded-2xl px-6 py-3.5 text-[15.5px] font-extrabold text-white disabled:opacity-45"
        >
          {isLast ? 'Reveal My Colony & Neighbours →' : 'Next Question →'}
        </button>
      </div>
    </div>
  );
}
