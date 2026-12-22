import { useEffect, useState } from 'preact/hooks';
import {
  deleteConfession,
  submitConfession,
  subscribeConfessions,
  updateConfessionText,
} from '../services/confessions';
import { timeAgo } from '../data/admin';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { ConfessionDoc, UserProfile } from '../types';

interface ConfessionHallModalProps {
  user: UserProfile;
  isAdmin: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const MOODS = ['Secret', 'Crush', 'Campus Tea', 'Gratitude', '3 AM Thought'];

export function ConfessionHallModal({
  user,
  isAdmin,
  onClose,
  onNotify,
}: ConfessionHallModalProps) {
  const [tab, setTab] = useState<'read' | 'write'>('read');
  const [confessions, setConfessions] = useState<ConfessionDoc[]>([]);
  const [text, setText] = useState('');
  const [mood, setMood] = useState('Secret');
  const [alias, setAlias] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  useEffect(() => {
    const unsub = subscribeConfessions(
      setConfessions,
      (err) => onNotify(err.message, 'error')
    );
    return unsub;
  }, []);

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      await submitConfession(user.uid, text, mood, alias);
      setText('');
      setAlias('');
      hapticSuccess();
      sound.pop();
      onNotify('Confession posted! It will vanish in 24 hours.', 'success');
      setTab('read');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not post confession.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await updateConfessionText(id, editDraft);
      setEditingId(null);
      onNotify('Confession updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    sound.tap();
    try {
      await deleteConfession(id);
      onNotify('Confession deleted.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete.', 'error');
    }
  };

  return (
    <div class="absolute inset-0 z-40 flex flex-col bg-[#FFF2F8] safe-pt">
      {/* Bright Pink Header */}
      <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#FF1E8A] px-4 py-3 text-white">
        <div>
          <h2 class="text-[17px] font-black tracking-tight">Confession Hall</h2>
          <p class="text-[11px] font-bold text-[#FFE2F0]">
            Confessions auto-delete after 24 hours
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            onClose();
          }}
          class="rounded-full border-2 border-[#2d2424] bg-white px-3 py-1 text-[12px] font-extrabold text-bark active:scale-95"
        >
          Close ✕
        </button>
      </div>

      {/* Mode Switcher */}
      <div class="flex gap-2 border-b border-[#F4C4DC] bg-white px-4 py-2.5">
        <button
          type="button"
          onClick={() => {
            sound.tap();
            hapticTap();
            setTab('read');
          }}
          class={`flex-1 rounded-xl border-2 py-2 text-[12.5px] font-extrabold transition ${
            tab === 'read'
              ? 'border-[#2d2424] bg-[#FF1E8A] text-white'
              : 'border-[#F4C4DC] bg-[#FFF5FA] text-bark'
          }`}
        >
          Read Confessions ({confessions.length})
        </button>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            hapticTap();
            setTab('write');
          }}
          class={`flex-1 rounded-xl border-2 py-2 text-[12.5px] font-extrabold transition ${
            tab === 'write'
              ? 'border-[#2d2424] bg-[#FF1E8A] text-white'
              : 'border-[#F4C4DC] bg-[#FFF5FA] text-bark'
          }`}
        >
          Confess
        </button>
      </div>

      {/* Body */}
      <div class="scroll-y flex-1 space-y-3 px-4 pb-8 pt-3">
        {tab === 'write' ? (
          <form onSubmit={handleSubmit} class="space-y-3 rounded-2xl border-2 border-[#2d2424] bg-white p-4 shadow-sm">
            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#B01863]">
                Mood Tag
              </label>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    class={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                      mood === m
                        ? 'border-[#2d2424] bg-[#FF1E8A] text-white'
                        : 'border-[#F2C9DD] bg-[#FFF6FA] text-bark'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#B01863]">
                Your Confession
              </label>
              <textarea
                rows={4}
                maxLength={400}
                value={text}
                onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
                placeholder="Spill your secret, crush, or 3 AM thought..."
                class="mt-1 w-full resize-none rounded-xl border border-[#E5B8CE] bg-[#FFFBFD] p-3 text-[13px] font-medium text-bark outline-none focus:border-[#FF1E8A]"
              />
              <p class="mt-0.5 text-right text-[10px] font-semibold text-bark-soft">
                {text.length}/400 • Deletes in 24h
              </p>
            </div>

            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#B01863]">
                Alias (optional)
              </label>
              <input
                type="text"
                maxLength={24}
                value={alias}
                onInput={(e) => setAlias((e.target as HTMLInputElement).value)}
                placeholder="Leave blank for Anonymous Villager"
                class="mt-1 w-full rounded-xl border border-[#E5B8CE] bg-[#FFFBFD] px-3 py-2 text-[12.5px] font-bold text-bark outline-none focus:border-[#FF1E8A]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || text.trim().length < 3}
              class="w-full rounded-xl border-2 border-[#2d2424] bg-[#FF1E8A] py-2.5 text-[13.5px] font-black text-white shadow-sm active:scale-95 disabled:opacity-50"
            >
              {submitting ? 'Posting...' : 'Post Confession'}
            </button>
          </form>
        ) : confessions.length === 0 ? (
          <div class="rounded-2xl border-2 border-dashed border-[#E8B5CE] bg-white/80 p-6 text-center">
            <p class="text-[14px] font-extrabold text-bark">No active confessions right now</p>
            <p class="mt-1 text-[12px] text-bark-soft">
              Confessions automatically vanish after 24 hours. Be the first to confess!
            </p>
          </div>
        ) : (
          confessions.map((c) => {
            const hrsLeft = Math.max(1, Math.ceil((c.expiresAt - Date.now()) / 3600000));
            const canDelete = isAdmin || c.uid === user.uid;
            return (
              <div key={c.id} class="rounded-2xl border-2 border-[#2d2424] bg-white p-3.5 shadow-sm">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5">
                    <span class="rounded-full bg-[#FFE2F0] px-2.5 py-0.5 text-[10px] font-black text-[#B01863]">
                      {c.mood}
                    </span>
                    <span class="text-[11px] font-extrabold text-bark">{c.alias}</span>
                  </div>
                  <span class="text-[10px] font-bold text-bark-soft">
                    {timeAgo(c.createdAt)} • {hrsLeft}h left
                  </span>
                </div>

                {editingId === c.id ? (
                  <div class="mt-2 space-y-2">
                    <textarea
                      rows={3}
                      maxLength={400}
                      value={editDraft}
                      onInput={(e) => setEditDraft((e.target as HTMLTextAreaElement).value)}
                      class="w-full rounded-lg border border-[#E5B8CE] p-2 text-[12.5px] text-bark"
                    />
                    <div class="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(c.id)}
                        class="rounded-lg bg-[#FF1E8A] px-3 py-1 text-[11px] font-extrabold text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        class="rounded-lg border border-[#D8C5A0] px-3 py-1 text-[11px] font-bold text-bark"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p class="mt-2 whitespace-pre-wrap text-[13px] font-medium leading-relaxed text-bark">
                    {c.text}
                  </p>
                )}

                {canDelete && editingId !== c.id && (
                  <div class="mt-2 flex justify-end gap-2">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(c.id);
                          setEditDraft(c.text);
                        }}
                        class="rounded-lg border border-[#D8C5A0] bg-[#FAF3E4] px-2.5 py-0.5 text-[10.5px] font-bold text-bark"
                      >
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      class="rounded-lg border border-[#E2B8AE] bg-[#FFF2EE] px-2.5 py-0.5 text-[10.5px] font-bold text-[#9A2A22]"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
