import { useEffect, useState } from 'preact/hooks';
import { Tabs } from '../components/Ui';
import { AdminPollManager } from '../components/AdminPollManager';
import { ColonyMeetingPanel } from './ColonyMeetingPanel';
import {
  castVote,
  isPollOpen,
  subscribePolls,
  subscribeVotes,
  tallyVotes,
} from '../services/polls';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { LaneDoc, PollDoc, PollVote, UserProfile } from '../types';

interface DailyPollScreenProps {
  user: UserProfile;
  lane: LaneDoc;
  isAdmin: boolean;
  onStartVibeShift: () => void;
  onPradhanElected: (uid: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

function RealPollCard({
  poll,
  uid,
  onNotify,
}: {
  poll: PollDoc;
  uid: string;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}) {
  const [votes, setVotes] = useState<PollVote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [voting, setVoting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    return subscribeVotes(
      poll.id,
      (list) => {
        setVotes(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, [poll.id]);

  const open = isPollOpen(poll);
  const myVote = votes.find((v) => v.uid === uid)?.optionIndex;
  const tally = tallyVotes(poll.options.length, votes);

  const handleVote = async (optionIndex: number) => {
    if (!open || voting) return;
    sound.select();
    hapticTap();
    setVoting(true);
    try {
      await castVote(poll.id, uid, optionIndex);
      sound.claimFanfare();
      hapticSuccess();
      onNotify(myVote !== undefined ? 'Vote updated!' : 'Vote recorded!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not cast vote.', 'error');
    } finally {
      setVoting(false);
    }
  };

  return (
    <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
      <div class="flex items-start justify-between gap-2">
        <div>
          <span
            class={`inline-block rounded-full px-2 py-0.5 text-[9.5px] font-black ${
              open ? 'bg-[#E5F6DF] text-[#2B6E3B]' : 'bg-[#EFE5D2] text-bark-soft'
            }`}
          >
            {open ? 'LIVE POLL' : 'CLOSED'}
          </span>
          <p class="mt-1 text-[14.5px] font-extrabold text-bark">{poll.question}</p>
        </div>
        <span class="shrink-0 text-[11px] font-bold text-bark-soft">
          {tally.total === 0 ? 'No votes yet' : `${tally.total} vote${tally.total === 1 ? '' : 's'}`}
        </span>
      </div>
      {open && myVote === undefined && (
        <p class="mt-1.5 rounded-lg bg-[#FFF4D6] px-2.5 py-1 text-[11px] font-extrabold text-[#9A6708]">
          📊 answer this new poll
        </p>
      )}

      {loading ? (
        <div class="mt-3 h-20 animate-pulse rounded-xl bg-[#F4EAD6]" />
      ) : error ? (
        <p class="mt-2 text-[11.5px] font-bold text-[#A53127]">Could not load votes: {error}</p>
      ) : (
        <div class="mt-2.5 space-y-2">
          {poll.options.map((label, idx) => {
            const picked = myVote === idx;
            const count = tally.counts[idx] ?? 0;
            const pct = tally.percents[idx] ?? 0;
            return (
              <button
                key={`${poll.id}-${idx}`}
                type="button"
                disabled={!open || voting}
                onClick={() => handleVote(idx)}
                class={`relative w-full overflow-hidden rounded-xl border-2 px-3 py-2 text-left transition-all ${
                  picked
                    ? 'border-[#C99B3B] bg-[#FFF8E4]'
                    : 'border-[#EDE1CC] bg-[#FFFDF9] hover:border-[#D9C7A3]'
                } disabled:cursor-default`}
              >
                <div
                  class="pointer-events-none absolute inset-y-0 left-0 bg-[#FFE49A]/55 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
                <div class="relative flex items-center justify-between gap-2 text-[12.5px] font-extrabold text-bark">
                  <span>
                    {picked ? '✓ ' : ''}
                    {label}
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

export function DailyPollScreen({
  user,
  lane,
  isAdmin,
  onStartVibeShift,
  onPradhanElected,
  onNotify,
}: DailyPollScreenProps) {
  const [sub, setSub] = useState<'poll' | 'meeting' | 'shift'>('poll');
  const [polls, setPolls] = useState<PollDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(null);
    return subscribePolls(
      (list) => {
        setPolls(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
  }, [retryTick]);

  return (
    <div class="flex h-full flex-col bg-cream">
      <div class="px-4 pb-2 pt-3">
        <h2 class="text-[17px] font-extrabold text-bark">📊 Village Polls &amp; Meetings</h2>
        <p class="text-[11px] font-semibold text-bark-soft">Live campus votes • 100% real tallies</p>
      </div>

      <Tabs<'poll' | 'meeting' | 'shift'>
        active={sub}
        onChange={(t) => {
          sound.tap();
          setSub(t);
        }}
        tabs={[
          { id: 'poll', label: 'Village Polls' },
          { id: 'meeting', label: 'Colony Meeting' },
          { id: 'shift', label: 'Vibe Shift' },
        ]}
      />

      <div class="scroll-y mt-3 flex-1 space-y-3 px-4 pb-6">
        {sub === 'poll' && (
          <>
            {loading ? (
              <div class="space-y-2.5">
                <div class="h-32 animate-pulse rounded-2xl bg-[#EFE3CB]" />
                <div class="h-32 animate-pulse rounded-2xl bg-[#EFE3CB]" />
              </div>
            ) : error ? (
              <div class="rounded-2xl border border-[#E0B4A8] bg-[#FFF1EC] p-4 text-center">
                <p class="text-[12px] font-extrabold text-[#A53127]">Could not load polls: {error}</p>
                <button
                  type="button"
                  onClick={() => setRetryTick((t) => t + 1)}
                  class="mt-2 rounded-full bg-[#FFD23F] px-4 py-1 text-[11px] font-black text-bark"
                >
                  Retry
                </button>
              </div>
            ) : polls.length === 0 ? (
              <div class="parchment-note rounded-2xl p-4 text-center">
                <p class="text-[14px] font-extrabold text-bark">No polls yet</p>
                <p class="mt-1 text-[12px] text-bark-soft">
                  {isAdmin
                    ? 'Create the first live poll below!'
                    : 'Check back soon — admin will post a new village poll!'}
                </p>
              </div>
            ) : (
              polls.map((p) => (
                <RealPollCard key={p.id} poll={p} uid={user.uid} onNotify={onNotify} />
              ))
            )}

            {isAdmin && <AdminPollManager adminUid={user.uid} onNotify={onNotify} />}
          </>
        )}

        {sub === 'meeting' && (
          <ColonyMeetingPanel
            user={user}
            lane={lane}
            onPradhanElected={onPradhanElected}
            onNotify={onNotify}
          />
        )}

        {sub === 'shift' && (
          <div class="parchment-note rounded-2xl p-4 text-center">
            <p class="text-[11px] font-black uppercase tracking-wider text-[#A56F26]">
              Bi-Weekly Vibe Shift
            </p>
            <h3 class="mt-1 text-[18px] font-extrabold text-bark">Stay Loyal or Move Lanes?</h3>
            <p class="mt-1.5 text-[12.5px] leading-snug text-bark-soft">
              Every two weeks you can retake the vibe quiz to discover a brand-new lane — or stay loyal to{' '}
              <span class="font-extrabold text-bark">{lane.name}</span> and keep your house!
            </p>
            <div class="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.pop();
                  onStartVibeShift();
                }}
                class="btn-golden w-full rounded-2xl py-3 text-[14px] font-extrabold text-white"
              >
                🔄 Retake Vibe Quiz &amp; Explore Lanes
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.coin();
                  onNotify(`Staying loyal to ${lane.name}! 🏡`, 'success');
                }}
                class="rounded-2xl border border-[#D4B98C] bg-white py-2.5 text-[13px] font-extrabold text-bark"
              >
                Stay Loyal to {lane.name}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
