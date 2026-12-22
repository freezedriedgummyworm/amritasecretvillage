import { useEffect, useRef, useState } from 'preact/hooks';
import { ChatComposer, Tabs } from '../components/Ui';
import { AdminBadge } from '../components/AdminBits';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar, MiniCrown } from '../svg/AdminAvatar';
import { IconLock } from '../svg/VillageIcons';
import { CHAT_UNLOCK_STREAK, hasChatUnlocked, timeAgo } from '../data/admin';
import { getLoopsState, sendColonyMessage, subscribeLoops } from '../services/villageLoops';
import { sound } from '../audio/soundEngine';
import { hapticTap } from '../utils/haptics';
import type { AdminPublicProfile, LaneDoc, UserProfile, VillagerPreview } from '../types';

interface ColonyChatScreenProps {
  user: UserProfile;
  lane: LaneDoc;
  isAdmin: boolean;
  adminProfile: AdminPublicProfile;
  onOpenNeighbour: (r: VillagerPreview) => void;
  onOpenPostbox: () => void;
}

export function ColonyChatScreen({
  user,
  lane,
  isAdmin,
  adminProfile,
  onOpenNeighbour,
  onOpenPostbox,
}: ColonyChatScreenProps) {
  const [sub, setSub] = useState<'colony' | 'neighbours'>('colony');
  const [, setTick] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeLoops(() => setTick((t) => t + 1)), []);

  const state = getLoopsState();
  const messages = state.colonyMessages.filter((m) => m.laneId === lane.id || lane.id === 'lane-maggi-1');
  const unlocked = hasChatUnlocked(user.streak);
  const streakShown = Math.min(user.streak, CHAT_UNLOCK_STREAK);

  useEffect(() => {
    if (sub === 'colony') endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, sub]);

  const handleSendColony = (text: string) => {
    sound.unlock();
    sound.pop();
    hapticTap();
    sendColonyMessage(lane.id, user, isAdmin, text);
  };

  return (
    <div class="flex h-full flex-col bg-cream">
      <div class="px-4 pb-2 pt-3">
        <h2 class="text-[17px] font-extrabold text-bark">💬 {lane.name} Chat</h2>
        <p class="text-[11px] font-semibold text-bark-soft">
          {lane.themeTag} • {lane.residents.length} resident{lane.residents.length === 1 ? '' : 's'}
        </p>
      </div>

      <Tabs<'colony' | 'neighbours'>
        active={sub}
        onChange={(t) => {
          sound.tap();
          setSub(t);
        }}
        tabs={[
          { id: 'colony', label: 'Colony Hangout' },
          { id: 'neighbours', label: `1-on-1 DMs (${streakShown}/10)` },
        ]}
      />

      {sub === 'colony' ? (
        <>
          <div class="scroll-y mt-2 flex-1 space-y-2.5 px-4 pb-3">
            {messages.map((m) => {
              const mine = m.senderUid === user.uid;
              return (
                <div key={m.id} class={`flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
                  {m.isAdmin ? (
                    <AdminAvatar fruitId={m.fruitId} paletteId={m.paletteId} size={30} />
                  ) : (
                    <FruitAvatar fruitId={m.fruitId} paletteId={m.paletteId} size={30} />
                  )}
                  <div class={`max-w-[76%] ${mine ? 'items-end text-right' : ''}`}>
                    <div class={`mb-0.5 flex items-center gap-1 ${mine ? 'justify-end' : ''}`}>
                      <span class="text-[10.5px] font-extrabold text-bark">{m.senderLabel}</span>
                      {m.isAdmin && <AdminBadge small />}
                    </div>
                    <div
                      class={`rounded-2xl px-3 py-2 text-[13px] leading-snug text-bark ${
                        mine
                          ? 'rounded-br-md bg-[#FFE3C2]'
                          : 'rounded-bl-md border border-[#EADFCB] bg-white'
                      }`}
                    >
                      {m.text}
                    </div>
                    <p class="mt-0.5 text-[9px] text-bark-soft">{timeAgo(m.createdAt)}</p>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
          <ChatComposer placeholder={`Say hi to ${lane.name}…`} onSend={handleSendColony} />
        </>
      ) : (
        <div class="scroll-y mt-3 flex-1 space-y-2.5 px-4 pb-6">
          {/* Always-on admin card */}
          <button
            type="button"
            onClick={() => {
              sound.pop();
              hapticTap();
              onOpenPostbox();
            }}
            class="flex w-full items-center gap-3 rounded-2xl border-2 border-[#F19BC2] bg-[#FFF0F6] p-3 text-left shadow-card active:scale-[0.98]"
          >
            <AdminAvatar fruitId={adminProfile.fruitId} paletteId={adminProfile.paletteId} size={42} />
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <p class="truncate text-[13.5px] font-extrabold text-bark">{adminProfile.realName}</p>
                <AdminBadge small />
              </div>
              <p class="text-[11px] font-semibold text-[#A0215E]">
                Always unlocked (Day 1 Access) • Tap to chat
              </p>
            </div>
          </button>

          {/* 5-day streak gate status */}
          <div class="rounded-2xl border border-[#DFD2BA] bg-white p-3 shadow-card">
            <div class="flex items-center justify-between text-[12px] font-extrabold text-bark">
              <span>{unlocked ? '🔓 Player-to-Player Chat Unlocked!' : '🔒 5-Day Streak Gate'}</span>
              <span>{streakShown}/{CHAT_UNLOCK_STREAK}</span>
            </div>
            <p class="mt-0.5 text-[10.5px] font-semibold text-bark-soft">
              Two players must interact 5 days in a row to chat with each other.
            </p>
            <div class="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#F1E6D2]">
              <div
                class="h-full rounded-full bg-gradient-to-r from-[#FFB347] to-[#FF6A3D]"
                style={{ width: `${(streakShown / CHAT_UNLOCK_STREAK) * 100}%` }}
              />
            </div>
          </div>

          {/* Lane Neighbours */}
          {lane.residents
            .filter((r) => r.uid !== user.uid)
            .map((r) => (
              <div
                key={r.uid}
                class="flex items-center gap-3 rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card"
              >
                <FruitAvatar fruitId={r.fruitId} paletteId={r.paletteId} size={44} />
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5">
                    <p class="truncate text-[13px] font-extrabold text-bark">{r.displayName}</p>
                    {r.isPradhan && <MiniCrown size={12} />}
                  </div>
                  <div class="mt-1 flex flex-wrap gap-1">
                    {r.sharedTags.slice(0, 3).map((t) => (
                      <span key={t} class="rounded-full bg-[#F1F5E8] px-2 py-0.5 text-[9.5px] font-bold text-[#496935]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    sound.tap();
                    hapticTap();
                    onOpenNeighbour(r);
                  }}
                  class={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                    unlocked ? 'border-[#F19BC2] bg-[#FFF0F6]' : 'border-[#E2D6C3] bg-[#F5EFE6]'
                  }`}
                >
                  {unlocked ? '💬' : <IconLock size={15} color="#8D7666" />}
                </button>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
