import { useEffect, useState } from 'preact/hooks';
import { FruitAvatar } from '../svg/FruitAvatar';
import {
  acceptArenaMatch,
  claimArenaPoints,
  declineArenaMatch,
  inviteRandomPlayer,
  quitArenaMatch,
  submitArenaMove,
  subscribeMyArenaMatches,
  subscribeOnlinePlayers,
  type ArenaMatchDoc,
  type ArenaMove,
  type OnlinePlayer,
} from '../services/fightingRink';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { UserProfile } from '../types';

interface FightingRinkModalProps {
  user: UserProfile;
  onClose: () => void;
  onUserUpdate: (u: UserProfile) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const MOVES: Array<{ id: ArenaMove; label: string; beats: string; icon: string }> = [
  { id: 'strike', label: 'Strike', beats: 'Beats Counter', icon: '⚡' },
  { id: 'shield', label: 'Shield', beats: 'Beats Strike', icon: '🛡️' },
  { id: 'counter', label: 'Counter', beats: 'Beats Shield', icon: '🥊' },
];

export function FightingRinkModal({
  user,
  onClose,
  onUserUpdate,
  onNotify,
}: FightingRinkModalProps) {
  const [totalOnline, setTotalOnline] = useState(1);
  const [others, setOthers] = useState<OnlinePlayer[]>([]);
  const [matches, setMatches] = useState<ArenaMatchDoc[]>([]);
  const [inviting, setInviting] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  useEffect(() => {
    const unsub1 = subscribeOnlinePlayers(user.uid, (data) => {
      setTotalOnline(data.totalOnline);
      setOthers(data.others);
    });
    const unsub2 = subscribeMyArenaMatches(user.uid, setMatches);
    return () => {
      unsub1();
      unsub2();
    };
  }, [user.uid]);

  const activeMatch = matches.find((m) => m.status === 'active') ?? null;
  const incomingInvite = matches.find(
    (m) => m.status === 'pending' && m.player2Uid === user.uid
  );
  const outgoingInvite = matches.find(
    (m) => m.status === 'pending' && m.player1Uid === user.uid
  );
  const finishedUnclaimed = matches.find(
    (m) => m.status === 'finished' && !(m.rewardClaimedBy ?? []).includes(user.uid)
  );

  const handleInviteRandom = async () => {
    sound.pop();
    hapticTap();
    setInviting(true);
    try {
      const m = await inviteRandomPlayer(user, others);
      onNotify(`Invited ${m.player2Name} to the Fighting Rink!`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not invite player.', 'error');
    } finally {
      setInviting(false);
    }
  };

  const handleClaim = async (m: ArenaMatchDoc) => {
    setClaimingId(m.id);
    try {
      const res = await claimArenaPoints(m, user);
      onUserUpdate(res.user);
      hapticSuccess();
      sound.coin();
      onNotify(`Earned +${res.points} Game Points!`, 'success');
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div class="absolute inset-0 z-40 flex flex-col bg-[#FDF6E3] safe-pt">
      {/* Header */}
      <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#EC1E79] px-4 py-3 text-white">
        <div>
          <h2 class="text-[17px] font-black tracking-tight">🥊 Online Arena</h2>
          <p class="text-[11px] font-bold text-[#FFE2F0]">
            2-Player Arena Clash • Win +30 Game Points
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

      {/* Online Bar */}
      <div class="flex items-center justify-between border-b border-[#D8C59E] bg-white px-4 py-2.5">
        <div class="flex items-center gap-2">
          <span class="h-2.5 w-2.5 rounded-full bg-[#20C957]" />
          <span class="text-[12.5px] font-black text-bark">
            {totalOnline} {totalOnline === 1 ? 'Player' : 'Players'} Online
          </span>
        </div>
        <button
          type="button"
          disabled={inviting || others.length === 0 || Boolean(activeMatch || outgoingInvite)}
          onClick={handleInviteRandom}
          class="rounded-xl border-2 border-[#2d2424] bg-[#FFC832] px-3 py-1.5 text-[11.5px] font-black text-bark shadow-[0_2px_0_#2d2424] active:translate-y-0.5 disabled:opacity-50"
        >
          {inviting ? 'Inviting...' : '🎲 Invite Random Player'}
        </button>
      </div>

      {/* Body */}
      <div class="scroll-y flex-1 space-y-3.5 px-4 pb-8 pt-3">
        {/* Finished match reward card */}
        {finishedUnclaimed && (
          <div class="rounded-2xl border-2 border-[#2d2424] bg-[#FFF8DC] p-4 text-center shadow-sm">
            <p class="text-[15px] font-black text-bark">
              {finishedUnclaimed.winnerUid === user.uid ? '🏆 Victory!' : '🥊 Good Fight!'}
            </p>
            <p class="mt-1 text-[12px] font-bold text-bark-soft">
              {finishedUnclaimed.player1Name} ({finishedUnclaimed.p1Score}) vs{' '}
              {finishedUnclaimed.player2Name} ({finishedUnclaimed.p2Score})
            </p>
            <p class="mt-0.5 text-[11px] font-semibold text-bark-soft">
              {finishedUnclaimed.lastResult}
            </p>
            <button
              type="button"
              disabled={claimingId === finishedUnclaimed.id}
              onClick={() => handleClaim(finishedUnclaimed)}
              class="mt-3 w-full rounded-xl border-2 border-[#2d2424] bg-[#20C957] py-2.5 text-[13px] font-black text-white"
            >
              Claim +{finishedUnclaimed.winnerUid === user.uid ? 30 : 10} Game Points
            </button>
          </div>
        )}

        {/* Incoming Invite */}
        {incomingInvite && (
          <div class="rounded-2xl border-2 border-[#2d2424] bg-[#FFE8F3] p-4 shadow-sm">
            <div class="flex items-center gap-2.5">
              <FruitAvatar
                fruitId={incomingInvite.player1Fruit}
                paletteId={incomingInvite.player1Palette}
                size={38}
              />
              <div>
                <p class="text-[13.5px] font-black text-bark">
                  {incomingInvite.player1Name} challenged you!
                </p>
                <p class="text-[11px] font-semibold text-bark-soft">
                  Best-of-3 Arena Clash • Earn Game Points
                </p>
              </div>
            </div>
            <div class="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => acceptArenaMatch(incomingInvite.id)}
                class="flex-1 rounded-xl border-2 border-[#2d2424] bg-[#20C957] py-2 text-[12.5px] font-black text-white"
              >
                Accept &amp; Fight
              </button>
              <button
                type="button"
                onClick={() => declineArenaMatch(incomingInvite.id)}
                class="rounded-xl border-2 border-[#2d2424] bg-white px-4 py-2 text-[12px] font-extrabold text-bark"
              >
                Decline
              </button>
            </div>
          </div>
        )}

        {/* Outgoing pending invite */}
        {outgoingInvite && (
          <div class="rounded-2xl border-2 border-[#2d2424] bg-white p-4 text-center">
            <p class="text-[13.5px] font-extrabold text-bark">
              Waiting for {outgoingInvite.player2Name} to accept...
            </p>
            <button
              type="button"
              onClick={() => declineArenaMatch(outgoingInvite.id)}
              class="mt-2 rounded-lg border border-[#D8C59E] px-3 py-1 text-[11px] font-bold text-bark-soft"
            >
              Cancel Invite
            </button>
          </div>
        )}

        {/* Active 2-Player Arena Clash */}
        {activeMatch ? (
          (() => {
            const isP1 = activeMatch.player1Uid === user.uid;
            const myMove = isP1 ? activeMatch.p1Move : activeMatch.p2Move;
            return (
              <div class="space-y-3 rounded-2xl border-2 border-[#2d2424] bg-white p-4 shadow-sm">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-2">
                    <FruitAvatar
                      fruitId={activeMatch.player1Fruit}
                      paletteId={activeMatch.player1Palette}
                      size={34}
                    />
                    <div>
                      <p class="text-[12px] font-black text-bark">{activeMatch.player1Name}</p>
                      <p class="text-[15px] font-black text-[#EC1E79]">{activeMatch.p1Score}</p>
                    </div>
                  </div>
                  <div class="text-center">
                    <span class="rounded-full bg-[#FFE8A3] px-2.5 py-0.5 text-[10.5px] font-black text-bark">
                      Round {activeMatch.round}
                    </span>
                    <p class="mt-0.5 text-[11px] font-black text-bark-soft">VS</p>
                  </div>
                  <div class="flex items-center gap-2 text-right">
                    <div>
                      <p class="text-[12px] font-black text-bark">{activeMatch.player2Name}</p>
                      <p class="text-[15px] font-black text-[#00B4FF]">{activeMatch.p2Score}</p>
                    </div>
                    <FruitAvatar
                      fruitId={activeMatch.player2Fruit}
                      paletteId={activeMatch.player2Palette}
                      size={34}
                    />
                  </div>
                </div>

                <p class="rounded-xl bg-[#FDF6E3] px-3 py-1.5 text-center text-[11.5px] font-bold text-bark">
                  {activeMatch.lastResult}
                </p>

                {myMove ? (
                  <div class="rounded-xl border border-[#D8C59E] bg-[#F5F8FC] p-3 text-center">
                    <p class="text-[12.5px] font-extrabold text-bark">
                      You locked in <span class="uppercase text-[#EC1E79]">{myMove}</span>!
                    </p>
                    <p class="mt-0.5 text-[11px] text-bark-soft">Waiting for opponent&apos;s move...</p>
                  </div>
                ) : (
                  <div class="grid grid-cols-3 gap-2">
                    {MOVES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          sound.pop();
                          hapticTap();
                          submitArenaMove(activeMatch.id, user.uid, m.id);
                        }}
                        class="flex flex-col items-center rounded-2xl border-2 border-[#2d2424] bg-[#FDF6E3] p-2.5 active:scale-95"
                      >
                        <span class="text-[22px]">{m.icon}</span>
                        <span class="mt-1 text-[12px] font-black text-bark">{m.label}</span>
                        <span class="text-[9.5px] font-bold text-bark-soft">{m.beats}</span>
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    sound.tap();
                    await quitArenaMatch(activeMatch, user.uid, user.displayName);
                    onNotify('You quit the match.', 'info');
                  }}
                  class="w-full rounded-xl border border-[#E2B8AE] bg-[#FFF2EE] py-2 text-[11.5px] font-extrabold text-[#9A2A22] active:scale-95"
                >
                  Quit Match
                </button>
              </div>
            );
          })()
        ) : (
          <div class="space-y-2">
            <h3 class="text-[12px] font-black uppercase tracking-wider text-bark-soft">
              Online Players ({others.length} available)
            </h3>
            {others.length === 0 ? (
              <div class="rounded-2xl border-2 border-dashed border-[#BFA882] bg-white p-5 text-center">
                <p class="text-[13px] font-extrabold text-bark">No other players online right now</p>
                <p class="mt-1 text-[11.5px] text-bark-soft">
                  When another villager opens the app, tap &ldquo;Invite Random Player&rdquo; to play 2-player Arena Clash!
                </p>
              </div>
            ) : (
              others.map((p) => (
                <div
                  key={p.uid}
                  class="flex items-center justify-between rounded-2xl border border-[#D8C59E] bg-white px-3 py-2"
                >
                  <div class="flex items-center gap-2.5">
                    <FruitAvatar fruitId={p.fruitId} paletteId={p.paletteId} size={32} />
                    <span class="text-[13px] font-extrabold text-bark">{p.displayName}</span>
                  </div>
                  <span class="rounded-full bg-[#E8F8E2] px-2.5 py-0.5 text-[10.5px] font-black text-[#2B6E3B]">
                    ● Online
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
