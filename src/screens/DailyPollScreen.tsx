import { useEffect, useState } from 'preact/hooks';
import { Tabs } from '../components/Ui';
import { COLONY_LAWS, WEEKLY_THEMES } from '../data/loops';
import {
  getLoopsState,
  submitDailyPoll,
  subscribeLoops,
  voteColonyMeeting,
} from '../services/villageLoops';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { LaneDoc, UserProfile } from '../types';

interface DailyPollScreenProps {
  user: UserProfile;
  lane: LaneDoc;
  onImposterResult: (isImposter: boolean) => void;
  onStartVibeShift: () => void;
  onPradhanElected: (uid: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function DailyPollScreen({
  user,
  lane,
  onImposterResult,
  onStartVibeShift,
  onPradhanElected,
  onNotify,
}: DailyPollScreenProps) {
  const [sub, setSub] = useState<'poll' | 'meeting' | 'shift'>('poll');
  const [, setTick] = useState(0);
  const [picks, setPicks] = useState<Array<number | null>>([null, null, null]);

  const state = getLoopsState();
  const [theme, setTheme] = useState(state.meeting.weeklyTheme);
  const [law, setLaw] = useState(state.meeting.colonyLaw);
  const [pradhan, setPradhan] = useState(state.meeting.pradhanUid);

  useEffect(() => subscribeLoops(() => setTick((t) => t + 1)), []);

  const poll = state.poll;
  const voted = Boolean(poll.userVotes);

  const handleSubmitPoll = () => {
    if (picks.some((p) => p === null)) return;
    const res = submitDailyPoll(user.uid, picks as number[]);
    sound.claimFanfare();
    hapticSuccess();
    onImposterResult(res.isImposter);
    onNotify(
      res.isImposter
        ? '😈 Lone contrarian! You got the 24h IMPOSTER roof tag!'
        : 'Votes locked in! +10 Vibe Coins 🎉',
      'success'
    );
  };

  const handleVoteMeeting = () => {
    voteColonyMeeting(theme, law, pradhan);
    onPradhanElected(pradhan);
    sound.claimFanfare();
    hapticSuccess();
    onNotify('Colony Meeting vote counted! Pradhan crown updated 👑', 'success');
  };

  return (
    <div class="flex h-full flex-col bg-cream">
      <div class="px-4 pb-2 pt-3">
        <h2 class="text-[17px] font-extrabold text-bark">📊 Village Polls & Meetings</h2>
        <p class="text-[11px] font-semibold text-bark-soft">Under 2 mins/day • zero burden</p>
      </div>

      <Tabs<'poll' | 'meeting' | 'shift'>
        active={sub}
        onChange={(t) => {
          sound.tap();
          setSub(t);
        }}
        tabs={[
          { id: 'poll', label: '9 PM Poll' },
          { id: 'meeting', label: 'Colony Meeting' },
          { id: 'shift', label: 'Vibe Shift' },
        ]}
      />

      <div class="scroll-y mt-3 flex-1 space-y-3 px-4 pb-6">
        {/* ---------- 9 PM Daily Village Poll ---------- */}
        {sub === 'poll' && (
          <>
            {poll.questions.map((q, idx) => {
              const colTotal = Math.max(1, q.colonyVotesA + q.colonyVotesB);
              const allTotal = Math.max(1, q.collegeVotesA + q.collegeVotesB);
              const colPctA = Math.round((q.colonyVotesA / colTotal) * 100);
              const allPctA = Math.round((q.collegeVotesA / allTotal) * 100);
              const chosen = voted ? poll.userVotes![idx] : picks[idx];

              return (
                <div key={q.id} class="rounded-2xl border border-[#E6DBC6] bg-white p-3.5 shadow-card">
                  <p class="text-[10.5px] font-black uppercase tracking-wider text-[#A56F26]">
                    Question {idx + 1} of 3
                  </p>
                  <p class="mt-0.5 text-[14px] font-extrabold text-bark">{q.prompt}</p>

                  <div class="mt-2.5 grid grid-cols-2 gap-2">
                    {[q.optionA, q.optionB].map((label, optIdx) => {
                      const active = chosen === optIdx;
                      return (
                        <button
                          key={label}
                          type="button"
                          disabled={voted}
                          onClick={() => {
                            sound.select();
                            hapticTap();
                            setPicks((prev) => prev.map((v, i) => (i === idx ? optIdx : v)));
                          }}
                          class={`rounded-xl border-2 px-3 py-2.5 text-[12px] font-extrabold transition-all ${
                            active
                              ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark'
                              : 'border-[#EDE1CC] bg-[#FFFDF9] text-bark-soft'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {voted && (
                    <div class="mt-3 space-y-1.5 border-t border-[#F0E6D6] pt-2.5 text-[10.5px]">
                      <div>
                        <div class="flex justify-between font-bold text-bark">
                          <span>Your Colony ({lane.name})</span>
                          <span>
                            {colPctA}% / {100 - colPctA}%
                          </span>
                        </div>
                        <div class="mt-1 flex h-2 overflow-hidden rounded-full bg-[#EFE5D2]">
                          <div class="bg-golden" style={{ width: `${colPctA}%` }} />
                          <div class="bg-hot-pink" style={{ width: `${100 - colPctA}%` }} />
                        </div>
                      </div>
                      <div>
                        <div class="flex justify-between font-bold text-bark-soft">
                          <span>Whole College</span>
                          <span>
                            {allPctA}% / {100 - allPctA}%
                          </span>
                        </div>
                        <div class="mt-1 flex h-2 overflow-hidden rounded-full bg-[#EFE5D2]">
                          <div class="bg-[#5BA4E6]" style={{ width: `${allPctA}%` }} />
                          <div class="bg-[#A37CE6]" style={{ width: `${100 - allPctA}%` }} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {!voted ? (
              <button
                type="button"
                disabled={picks.some((p) => p === null)}
                onClick={handleSubmitPoll}
                class="btn-golden w-full rounded-2xl py-3.5 text-[15px] font-extrabold text-white disabled:opacity-45"
              >
                Cast 9 PM Village Votes →
              </button>
            ) : (
              <div class="rounded-2xl border border-[#DCE8C8] bg-[#F3F8EA] p-3 text-center text-[12px] font-bold text-[#496935]">
                {poll.imposterUid === user.uid
                  ? '😈 You voted against your whole lane — check your roof on the Map for the IMPOSTER tag!'
                  : '✓ You voted in today’s 9 PM Poll! Come back tomorrow at 9 PM.'}
              </div>
            )}
          </>
        )}

        {/* ---------- 5-Minute Weekly Colony Meeting ---------- */}
        {sub === 'meeting' && (
          <div class="space-y-3">
            <div class="parchment-note rounded-2xl p-3.5">
              <p class="text-[10.5px] font-black uppercase tracking-wider text-[#A56F26]">
                Sunday 10 PM • 5-Min Colony Meeting
              </p>
              <p class="mt-0.5 text-[15px] font-extrabold text-bark">{lane.name} Weekly Vote</p>
              <p class="text-[11.5px] text-bark-soft">
                Pick this week&apos;s lane colour theme, goofy Colony Law, and weekly Colony Pradhan!
              </p>
            </div>

            <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card">
              <p class="text-[12px] font-extrabold text-bark">1. Weekly Colour Theme</p>
              <div class="mt-2 grid grid-cols-2 gap-2">
                {WEEKLY_THEMES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTheme(t)}
                    class={`rounded-xl border-2 px-2.5 py-2 text-[12px] font-bold ${
                      theme === t ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark' : 'border-[#EDE1CC] text-bark-soft'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card">
              <p class="text-[12px] font-extrabold text-bark">2. Goofy Colony Law</p>
              <div class="mt-2 space-y-1.5">
                {COLONY_LAWS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLaw(l)}
                    class={`w-full rounded-xl border-2 px-3 py-2 text-left text-[11.5px] font-bold ${
                      law === l ? 'border-[#C99B3B] bg-[#FDF1D1] text-bark' : 'border-[#EDE1CC] text-bark-soft'
                    }`}
                  >
                    “{l}”
                  </button>
                ))}
              </div>
            </div>

            <div class="rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card">
              <p class="text-[12px] font-extrabold text-bark">3. Weekly Colony Pradhan 👑</p>
              <div class="mt-2 flex flex-wrap gap-1.5">
                {lane.residents.map((r) => (
                  <button
                    key={r.uid}
                    type="button"
                    onClick={() => setPradhan(r.uid)}
                    class={`rounded-full border-2 px-3 py-1.5 text-[11.5px] font-extrabold ${
                      pradhan === r.uid
                        ? 'border-[#C99B3B] bg-[#FFE17D] text-bark'
                        : 'border-[#EDE1CC] bg-white text-bark-soft'
                    }`}
                  >
                    {r.uid === user.uid ? 'Me!' : r.displayName}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleVoteMeeting}
              class="btn-coral w-full rounded-2xl py-3 text-[14.5px] font-extrabold text-white"
            >
              {state.meeting.voted ? 'Update Meeting Vote ✓' : 'Submit Colony Meeting Vote'}
            </button>
          </div>
        )}

        {/* ---------- Bi-Weekly Vibe Shift ---------- */}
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
                🔄 Retake Vibe Quiz & Explore Lanes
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
