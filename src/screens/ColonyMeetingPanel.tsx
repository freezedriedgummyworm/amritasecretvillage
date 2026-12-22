import { useEffect, useMemo, useState } from 'preact/hooks';
import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { COLONY_LAWS, WEEKLY_THEMES } from '../data/loops';
import { db, isFirebaseConfigured } from '../services/firebase';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { LaneDoc, UserProfile } from '../types';

interface ColonyMeetingPanelProps {
  user: UserProfile;
  lane: LaneDoc;
  onPradhanElected: (uid: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

interface MeetingVoteDoc {
  uid: string;
  theme: string;
  law: string;
  pradhanUid: string;
  week: string;
  votedAt: number;
}

function isoWeekKey(now = Date.now()): string {
  const d = new Date(now + 5.5 * 3600000);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function ColonyMeetingPanel({
  user,
  lane,
  onPradhanElected,
  onNotify,
}: ColonyMeetingPanelProps) {
  const week = useMemo(() => isoWeekKey(), []);
  const [votes, setVotes] = useState<MeetingVoteDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [theme, setTheme] = useState(WEEKLY_THEMES[0]);
  const [law, setLaw] = useState(COLONY_LAWS[0]);
  const [pradhan, setPradhan] = useState(lane.residents[0]?.uid ?? user.uid);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setLoading(false);
      setError('Firestore is not configured.');
      return;
    }
    setLoading(true);
    setError(null);
    return onSnapshot(
      collection(db, 'colonies', lane.id, 'meeting_votes'),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as MeetingVoteDoc)
          .filter((v) => v.week === week);
        setVotes(list);
        const mine = list.find((v) => v.uid === user.uid);
        if (mine) {
          setTheme(mine.theme);
          setLaw(mine.law);
          setPradhan(mine.pradhanUid);
        }
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, [lane.id, user.uid, week]);

  const myVote = useMemo(() => votes.find((v) => v.uid === user.uid), [votes, user.uid]);

  const tallies = useMemo(() => {
    const themeCounts: Record<string, number> = {};
    const lawCounts: Record<string, number> = {};
    const pradhanCounts: Record<string, number> = {};
    const sorted = [...votes].sort((a, b) => a.votedAt - b.votedAt);
    for (const v of sorted) {
      themeCounts[v.theme] = (themeCounts[v.theme] ?? 0) + 1;
      lawCounts[v.law] = (lawCounts[v.law] ?? 0) + 1;
      pradhanCounts[v.pradhanUid] = (pradhanCounts[v.pradhanUid] ?? 0) + 1;
    }
    let topPradhan = '';
    let topPradhanCount = 0;
    for (const [uid, c] of Object.entries(pradhanCounts)) {
      if (c > topPradhanCount) {
        topPradhanCount = c;
        topPradhan = uid;
      }
    }
    return { themeCounts, lawCounts, pradhanCounts, topPradhan };
  }, [votes]);

  useEffect(() => {
    if (tallies.topPradhan) onPradhanElected(tallies.topPradhan);
  }, [tallies.topPradhan]);

  const handleVoteMeeting = async () => {
    if (!db || saving) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'colonies', lane.id, 'meeting_votes', user.uid), {
        uid: user.uid,
        theme,
        law,
        pradhanUid: pradhan,
        week,
        votedAt: Date.now(),
      });
      sound.claimFanfare();
      hapticSuccess();
      onNotify('Colony Meeting vote saved! Pradhan tally updated 👑', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not save vote.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div class="space-y-2.5" aria-busy="true">
        <div class="h-20 animate-pulse rounded-2xl bg-[#EFE3CB]" />
        <div class="h-28 animate-pulse rounded-2xl bg-[#EFE3CB]" />
      </div>
    );
  }

  if (error) {
    return (
      <div class="rounded-2xl border border-[#E0B4A8] bg-[#FFF1EC] p-4 text-center text-[12px] font-bold text-[#A53127]">
        Could not load Colony Meeting votes: {error}
      </div>
    );
  }

  return (
    <div class="space-y-3">
      <div class="parchment-note rounded-2xl p-3.5">
        <p class="text-[10.5px] font-black uppercase tracking-wider text-[#A56F26]">
          Weekly Colony Meeting • {week}
        </p>
        <p class="mt-0.5 text-[15px] font-extrabold text-bark">{lane.name} Weekly Vote</p>
        <p class="text-[11.5px] text-bark-soft">
          {votes.length === 0
            ? 'No votes yet this week — be the first to cast yours!'
            : `${votes.length} villager${votes.length === 1 ? '' : 's'} voted this week.`}
        </p>
      </div>

      <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card">
        <p class="text-[12px] font-extrabold text-bark">1. Weekly Colour Theme</p>
        <div class="mt-2 grid grid-cols-2 gap-2">
          {WEEKLY_THEMES.map((t) => {
            const count = tallies.themeCounts[t] ?? 0;
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  sound.tap();
                  hapticTap();
                  setTheme(t);
                }}
                class={`flex items-center justify-between rounded-xl border-2 px-2.5 py-2 text-[12px] font-bold ${
                  theme === t ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark' : 'border-[#EDE1CC] text-bark-soft'
                }`}
              >
                <span class="truncate">{t}</span>
                <span class="ml-1 rounded-full bg-white/80 px-1.5 text-[10px] font-black text-bark">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card">
        <p class="text-[12px] font-extrabold text-bark">2. Goofy Colony Law</p>
        <div class="mt-2 space-y-1.5">
          {COLONY_LAWS.map((l) => {
            const count = tallies.lawCounts[l] ?? 0;
            return (
              <button
                key={l}
                type="button"
                onClick={() => {
                  sound.tap();
                  hapticTap();
                  setLaw(l);
                }}
                class={`flex w-full items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-[11.5px] font-bold ${
                  law === l ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark' : 'border-[#EDE1CC] text-bark-soft'
                }`}
              >
                <span>“{l}”</span>
                <span class="shrink-0 rounded-full bg-white/80 px-1.5 text-[10px] font-black text-bark">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card">
        <p class="text-[12px] font-extrabold text-bark">3. Weekly Colony Pradhan 👑</p>
        {lane.residents.length === 0 ? (
          <p class="mt-2 text-[11.5px] text-bark-soft">No residents in this lane yet.</p>
        ) : (
          <div class="mt-2 flex flex-wrap gap-1.5">
            {lane.residents.map((r) => {
              const count = tallies.pradhanCounts[r.uid] ?? 0;
              return (
                <button
                  key={r.uid}
                  type="button"
                  onClick={() => {
                    sound.tap();
                    hapticTap();
                    setPradhan(r.uid);
                  }}
                  class={`rounded-full border-2 px-3 py-1.5 text-[11.5px] font-extrabold ${
                    pradhan === r.uid
                      ? 'border-[#C99B3B] bg-[#FFE17D] text-bark'
                      : 'border-[#EDE1CC] bg-white text-bark-soft'
                  }`}
                >
                  {r.uid === user.uid ? 'Me!' : r.displayName} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={saving}
        onClick={handleVoteMeeting}
        class="btn-coral w-full rounded-2xl py-3 text-[14.5px] font-extrabold text-white disabled:opacity-60"
      >
        {saving ? 'Saving Vote…' : myVote ? 'Update Meeting Vote ✓' : 'Submit Colony Meeting Vote'}
      </button>
    </div>
  );
}
