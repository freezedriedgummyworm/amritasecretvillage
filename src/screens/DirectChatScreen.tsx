import { useEffect, useRef, useState } from 'preact/hooks';
import { ChatComposer, ScreenHeader } from '../components/Ui';
import { FruitAvatar } from '../svg/FruitAvatar';
import { fetchPrivateProfile, sendDm, subscribeDm } from '../services/chat';
import { sound } from '../audio/soundEngine';
import { hapticTap } from '../utils/haptics';
import type { DmMessage, PrivateProfile, UserProfile, VillagerPreview } from '../types';

interface DirectChatScreenProps {
  user: UserProfile;
  neighbour: VillagerPreview;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function DirectChatScreen({ user, neighbour, onClose, onNotify }: DirectChatScreenProps) {
  const [msgs, setMsgs] = useState<DmMessage[]>([]);
  const [profile, setProfile] = useState<PrivateProfile | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribeDm(user.uid, neighbour.uid, setMsgs), [user.uid, neighbour.uid]);

  useEffect(() => {
    fetchPrivateProfile(neighbour.uid).then(setProfile);
  }, [neighbour.uid]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [msgs.length]);

  const handleSend = async (text: string) => {
    sound.unlock();
    sound.pop();
    hapticTap();
    try {
      await sendDm(user, neighbour.uid, text);
    } catch {
      onNotify('Message blocked — two players must interact 5 days in a row to chat with each other.', 'error');
    }
  };

  return (
    <div class="absolute inset-0 z-30 flex flex-col bg-cream safe-pt">
      <ScreenHeader
        onBack={onClose}
        title={
          <div class="flex items-center gap-2">
            <FruitAvatar fruitId={neighbour.fruitId} paletteId={neighbour.paletteId} size={38} />
            <div class="min-w-0">
              <p class="truncate text-[14px] font-extrabold text-bark">
                {profile?.realName ?? neighbour.displayName}
              </p>
              <p class="truncate text-[10.5px] font-semibold text-bark-soft">
                {neighbour.displayName} • House #{neighbour.houseIndex + 1}
              </p>
            </div>
          </div>
        }
      />

      {/* Unlocked vibe profile */}
      <div class="mx-4 mb-2 rounded-2xl border border-[#DCE8C8] bg-[#F3F8EA] px-3 py-2">
        <p class="text-[10.5px] font-extrabold uppercase tracking-wide text-[#496935]">
          🔓 Vibe profile unlocked
        </p>
        {profile?.bio && <p class="mt-0.5 text-[12px] text-bark">{profile.bio}</p>}
        <div class="mt-1 flex flex-wrap gap-1">
          {neighbour.sharedTags.map((t) => (
            <span key={t} class="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#496935]">
              {t}
            </span>
          ))}
        </div>
      </div>

      <div class="scroll-y flex-1 space-y-2 px-4 pb-3">
        {msgs.length === 0 && (
          <p class="mt-8 text-center text-[12.5px] text-bark-soft">
            Say hi to your neighbour 👋 Messages show the latest 30.
          </p>
        )}
        {msgs.map((m) => {
          const mine = m.senderUid === user.uid;
          return (
            <div key={m.id} class={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                class={`max-w-[78%] rounded-2xl px-3 py-2 text-[13px] leading-snug ${
                  mine
                    ? 'rounded-br-md bg-[#FFE3C2] text-bark'
                    : 'rounded-bl-md border border-[#EADFCB] bg-white text-bark'
                }`}
              >
                {m.text}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <ChatComposer placeholder={`Message ${neighbour.displayName}…`} onSend={handleSend} />
    </div>
  );
}
