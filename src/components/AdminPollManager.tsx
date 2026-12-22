import { useEffect, useState } from 'preact/hooks';
import {
  createPoll,
  deletePoll,
  isPollOpen,
  reopenPoll,
  setPollActive,
  subscribePolls,
} from '../services/polls';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { PollDoc } from '../types';

interface AdminPollManagerProps {
  adminUid: string;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminPollManager({ adminUid, onNotify }: AdminPollManagerProps) {
  const [polls, setPolls] = useState<PollDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [durationHours, setDurationHours] = useState<number | null>(24);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    return subscribePolls(
      (list) => {
        setPolls(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        onNotify(err.message, 'error');
      }
    );
  }, []);

  const handleCreate = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const closesAt = durationHours === null ? null : Date.now() + durationHours * 3_600_000;
      await createPoll(adminUid, {
        question,
        options,
        closesAt,
        isActive: true,
      });
      sound.claimFanfare();
      hapticSuccess();
      setQuestion('');
      setOptions(['', '']);
      onNotify('Poll published: "answer this new poll"', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create poll.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="space-y-3">
      <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
        <p class="text-[12px] font-black uppercase tracking-wider text-[#A56F26]">
          👑 admin • Create Live Poll
        </p>
        <input
          type="text"
          value={question}
          maxLength={200}
          placeholder="Ask the village a question…"
          onInput={(e) => setQuestion((e.target as HTMLInputElement).value)}
          class="mt-2 w-full rounded-xl border border-[#E6D6BC] bg-[#FFFDF9] px-3 py-2 text-[13px] font-bold text-bark outline-none focus:border-[#C99B3B]"
        />

        <div class="mt-2 space-y-1.5">
          {options.map((opt, idx) => (
            <div key={idx} class="flex items-center gap-1.5">
              <input
                type="text"
                value={opt}
                maxLength={80}
                placeholder={`Option ${idx + 1}`}
                onInput={(e) => {
                  const val = (e.target as HTMLInputElement).value;
                  setOptions((prev) => prev.map((o, i) => (i === idx ? val : o)));
                }}
                class="flex-1 rounded-xl border border-[#E6D6BC] bg-[#FFFDF9] px-3 py-1.5 text-[12px] font-semibold text-bark outline-none focus:border-[#C99B3B]"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                  class="rounded-lg bg-[#FCE7E4] px-2 py-1 text-[11px] font-black text-[#A53127]"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>

        <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
          {options.length < 6 && (
            <button
              type="button"
              onClick={() => {
                sound.tap();
                setOptions((prev) => [...prev, '']);
              }}
              class="rounded-full border border-[#D4B98C] bg-[#FDF5E2] px-3 py-1 text-[11px] font-extrabold text-bark"
            >
              + Add Option
            </button>
          )}
          <select
            value={durationHours === null ? 'none' : String(durationHours)}
            onChange={(e) => {
              const v = (e.target as HTMLSelectElement).value;
              setDurationHours(v === 'none' ? null : Number(v));
            }}
            class="rounded-xl border border-[#E6D6BC] bg-white px-2.5 py-1 text-[11px] font-bold text-bark"
          >
            <option value="24">Closes in 24h</option>
            <option value="48">Closes in 48h</option>
            <option value="168">Closes in 7d</option>
            <option value="none">No auto-close</option>
          </select>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleCreate}
          class="btn-golden mt-3 w-full rounded-xl py-2.5 text-[13px] font-extrabold text-white disabled:opacity-55"
        >
          {busy ? 'Publishing…' : 'Publish Active Poll'}
        </button>
      </div>

      {/* Existing polls management */}
      <div class="space-y-2">
        <p class="px-1 text-[11px] font-black uppercase tracking-wider text-bark-soft">
          Manage Polls ({polls.length})
        </p>
        {loading ? (
          <div class="h-16 animate-pulse rounded-2xl bg-[#EFE3CB]" />
        ) : polls.length === 0 ? (
          <p class="rounded-2xl bg-white p-3 text-center text-[12px] font-bold text-bark-soft">
            No polls yet. Publish one above!
          </p>
        ) : (
          polls.map((p) => {
            const open = isPollOpen(p);
            return (
              <div key={p.id} class="rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card">
                <div class="flex items-start justify-between gap-2">
                  <p class="text-[12.5px] font-extrabold text-bark">{p.question}</p>
                  <span
                    class={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-black ${
                      open ? 'bg-[#E5F6DF] text-[#2B6E3B]' : 'bg-[#EFE5D2] text-bark-soft'
                    }`}
                  >
                    {open ? 'ACTIVE' : 'CLOSED'}
                  </span>
                </div>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  {open ? (
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setPollActive(p.id, false).catch((e) => onNotify(e.message, 'error'));
                      }}
                      class="rounded-lg border border-[#E6D6BC] bg-[#FFF8E7] px-2.5 py-1 text-[11px] font-extrabold text-bark"
                    >
                      Close Poll
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap();
                        reopenPoll(p.id, 24).catch((e) => onNotify(e.message, 'error'));
                      }}
                      class="rounded-lg border border-[#5B8E44] bg-[#E5F6DF] px-2.5 py-1 text-[11px] font-extrabold text-[#2B6E3B]"
                    >
                      Activate (24h)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      deletePoll(p.id).catch((e) => onNotify(e.message, 'error'));
                    }}
                    class="rounded-lg bg-[#FCE7E4] px-2.5 py-1 text-[11px] font-extrabold text-[#A53127]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
