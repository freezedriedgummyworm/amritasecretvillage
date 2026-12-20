import { useState } from 'preact/hooks';
import {
  MCQ_QUESTIONS,
  getArtistOptionsForGenre,
  getOptionLabel,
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

  const current = MCQ_QUESTIONS[stepIndex];
  const isArtistStep = current.key === 'artist';
  const options = isArtistStep
    ? getArtistOptionsForGenre(answers.language)
    : current.options;
  const selectedValue = answers[current.key];
  const isLast = stepIndex === MCQ_QUESTIONS.length - 1;

  const handlePick = (val: string) => {
    sound.unlock();
    sound.select();
    hapticTap();
    setAnswers((prev) => {
      if (current.key === 'language' && prev.language !== val) {
        return { ...prev, language: val, artist: undefined };
      }
      return { ...prev, [current.key]: val };
    });
  };

  const handleNext = () => {
    if (!selectedValue) return;
    sound.unlock();
    if (isLast) {
      sound.claimFanfare();
      hapticSuccess();
      onComplete(answers as McqAnswers);
      return;
    }
    sound.pop();
    hapticTap();
    setStepIndex((i) => i + 1);
  };

  const subtitle = isArtistStep && answers.language
    ? `Top ${getOptionLabel('language', answers.language)} artists — pick your favourite.`
    : current.subtitle;

  return (
    <div class="flex h-full w-full flex-col bg-cream text-bark safe-pt safe-pb">
      {/* Top Progress Bar */}
      <div class="flex items-center gap-3 px-4 pb-2 pt-2">
        <button
          type="button"
          onClick={() => {
            if (stepIndex > 0) {
              sound.tap();
              setStepIndex((i) => i - 1);
            }
          }}
          disabled={stepIndex === 0}
          class="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6D6BC] bg-white shadow-card disabled:opacity-35"
          aria-label="Previous question"
        >
          <IconBack size={18} />
        </button>

        <div class="flex flex-1 gap-1.5">
          {MCQ_QUESTIONS.map((q, idx) => (
            <div
              key={q.key}
              class={`h-2 flex-1 rounded-full transition-colors ${
                idx <= stepIndex ? 'bg-golden' : 'bg-[#EADDC6]'
              }`}
            />
          ))}
        </div>

        <span class="text-[12px] font-extrabold text-bark-soft">
          {stepIndex + 1}/{MCQ_QUESTIONS.length}
        </span>
      </div>

      {/* Avatar Badge */}
      <div class="mt-2 flex items-center justify-center gap-2 px-5">
        <FruitAvatar fruitId={fruitId} paletteId={paletteId} size={42} />
        <div class="rounded-full border border-[#EAD5AE] bg-[#FDF1D6] px-3 py-1 text-[12px] font-bold text-bark">
          Placing <span class="font-extrabold">{avatarLabel}</span>
        </div>
      </div>

      {/* Question Card */}
      <div class="mt-3 px-5 text-center">
        <h2 class="text-[20px] font-extrabold leading-tight text-bark">
          {current.title}
        </h2>
        <p class="mt-1 text-[12.5px] text-bark-soft">{subtitle}</p>
      </div>

      {/* Options */}
      <div class="scroll-y mt-3 flex-1 px-4 pb-3">
        <div class="grid grid-cols-2 gap-2">
          {options.map((opt) => {
            const active = selectedValue === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handlePick(opt.value)}
                class={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left text-[12.5px] font-bold transition-all active:scale-[0.97] ${
                  active
                    ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark shadow-sm'
                    : 'border-[#EDE1CC] bg-white text-bark-soft shadow-card'
                }`}
              >
                <span class="shrink-0 text-[16px] leading-none">{opt.emoji}</span>
                <span class="leading-tight">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Continue CTA */}
      <div class="px-5 pb-3 pt-2">
        <button
          type="button"
          onClick={handleNext}
          disabled={!selectedValue}
          class="btn-golden w-full rounded-2xl px-6 py-3.5 text-[16px] font-extrabold text-white disabled:opacity-45"
        >
          {isLast ? 'Find My Lane & Neighbours →' : 'Next Question →'}
        </button>
      </div>
    </div>
  );
}
