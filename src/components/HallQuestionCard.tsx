import { useEffect, useState } from 'preact/hooks';
import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../services/firebase';
import { getQuestionsForHall, shuffleQuestions, type HallQuestionDef } from '../data/hallQuestions';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface HallAnswerDoc {
  uid: string;
  optionIndex: number;
  answeredAt: number;
}

interface HallQuestionCardProps {
  hallId: string;
  uid: string;
  accent: string;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function HallQuestionCard({ hallId, uid, accent, onNotify }: HallQuestionCardProps) {
  const [deck, setDeck] = useState<HallQuestionDef[]>(() =>
    shuffleQuestions(getQuestionsForHall(hallId))
  );
  const [deckIdx, setDeckIdx] = useState(0);
  const [answers, setAnswers] = useState<HallAnswerDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDeck(shuffleQuestions(getQuestionsForHall(hallId)));
    setDeckIdx(0);
  }, [hallId]);

  const question = deck[deckIdx] ?? deck[0];

  useEffect(() => {
    if (!question || !isFirebaseConfigured || !db) {
      setLoading(false);
      return;
    }
    setLoading(true);
    return onSnapshot(
      collection(db, 'halls', hallId, 'questions', question.id, 'answers'),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Partial<HallAnswerDoc>)
          .filter((a) => typeof a.optionIndex === 'number' && typeof a.uid === 'string')
          .map((a) => ({
            uid: a.uid as string,
            optionIndex: a.optionIndex as number,
            answeredAt: Number(a.answeredAt ?? 0),
          }));
        setAnswers(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        onNotify(`Hall question error: ${err.message}`, 'error');
      }
    );
  }, [hallId, question?.id]);

  if (!question) return null;

  const myAnswer = answers.find((a) => a.uid === uid)?.optionIndex;
  const counts = question.options.map((_, i) => answers.filter((a) => a.optionIndex === i).length);
  const totalAnswers = counts.reduce((a, b) => a + b, 0);

  const handleVote = async (optionIndex: number) => {
    if (!db || saving) return;
    sound.select();
    hapticTap();
    setSaving(true);
    try {
      await setDoc(doc(db, 'halls', hallId, 'questions', question.id, 'answers', uid), {
        uid,
        optionIndex,
        answeredAt: Date.now(),
      });
      sound.claimFanfare();
      hapticSuccess();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save hall answer.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleNextQuestion = () => {
    sound.tap();
    hapticTap();
    if (deckIdx + 1 < deck.length) {
      setDeckIdx(deckIdx + 1);
    } else {
      setDeck(shuffleQuestions(getQuestionsForHall(hallId), question.id));
      setDeckIdx(0);
    }
  };

  return (
    <div class="rounded-2xl border-2 border-[#2d2424] bg-[#FFFDF8] p-3.5 shadow-card">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[10.5px] font-black uppercase tracking-wider" style={{ color: accent }}>
          💬 Hall Question
        </span>
        <div class="flex items-center gap-2">
          <span class="text-[10.5px] font-bold text-bark-soft">
            {totalAnswers === 0
              ? 'No answers yet'
              : `${totalAnswers} vote${totalAnswers === 1 ? '' : 's'}`}
          </span>
          <button
            type="button"
            onClick={handleNextQuestion}
            class="rounded-full border border-[#2d2424] bg-[#FFE8A3] px-2.5 py-0.5 text-[10px] font-black text-bark active:scale-95"
          >
            Next ↻
          </button>
        </div>
      </div>

      <p class="mt-1 text-[13.5px] font-extrabold text-bark">{question.prompt}</p>

      {loading ? (
        <div class="mt-2.5 h-16 animate-pulse rounded-xl bg-[#EFE3CB]" />
      ) : (
        <div class="mt-2.5 space-y-1.5">
          {question.options.map((opt, idx) => {
            const count = counts[idx] ?? 0;
            const pct = totalAnswers === 0 ? 0 : Math.round((count / totalAnswers) * 100);
            const picked = myAnswer === idx;
            return (
              <button
                key={`${question.id}-${idx}`}
                type="button"
                disabled={saving}
                onClick={() => void handleVote(idx)}
                class={`relative w-full overflow-hidden rounded-xl border-2 px-3 py-2 text-left transition-all ${
                  picked ? 'border-[#2d2424] bg-[#FFF4D6]' : 'border-[#E6DBC6] bg-white'
                }`}
              >
                <div
                  class="pointer-events-none absolute inset-y-0 left-0 bg-[#FFE49A]/55 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
                <div class="relative flex items-center justify-between gap-2 text-[12px] font-extrabold text-bark">
                  <span>
                    {picked ? '✓ ' : ''}
                    {opt}
                  </span>
                  <span class="shrink-0 text-[11px] font-black text-bark-soft">
                    {count} {count === 1 ? 'vote' : 'votes'} ({pct}%)
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
