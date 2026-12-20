import { useEffect, useState } from 'preact/hooks';
import { ScreenHeader } from '../components/Ui';
import { AdminBadge, AdminIdentity, CategoryTag, SenderChip } from '../components/AdminBits';
import { AdminAvatar } from '../svg/AdminAvatar';
import { FruitAvatar } from '../svg/FruitAvatar';
import { ADMIN_CATEGORIES, LETTER_CATEGORIES, timeAgo } from '../data/admin';
import { sendToAdmin, subscribeMyAdminThread } from '../services/admin';
import { incrementLettersDropped } from '../services/villageLoops';
import { sound } from '../audio/soundEngine';
import { hapticSuccess } from '../utils/haptics';
import type { AdminCategory, AdminMessage, AdminPublicProfile, UserProfile } from '../types';

interface PostboxScreenProps {
  user: UserProfile;
  adminProfile: AdminPublicProfile;
  initialTab?: string;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

/**
 * Non-admin Postbox view: players ONLY get the option to send a message to DA ADMIN
 * (plus see replies DA ADMIN sent back to them).
 */
export function PostboxScreen({ user, adminProfile, onClose, onNotify }: PostboxScreenProps) {
  const [thread, setThread] = useState<AdminMessage[]>([]);
  const [category, setCategory] = useState<AdminCategory>('direct');
  const [message, setMessage] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [sending, setSending] = useState(false);
  const [flying, setFlying] = useState(false);

  useEffect(() => subscribeMyAdminThread(user.uid, setThread), [user.uid]);

  const categories: AdminCategory[] = ['direct', ...LETTER_CATEGORIES];

  const handleSend = async () => {
    const text = message.trim();
    if (!text || sending) return;
    sound.unlock();
    setSending(true);
    try {
      await sendToAdmin(user, category, text, anonymous && category !== 'direct');
      incrementLettersDropped();
      sound.paperPlane();
      hapticSuccess();
      setFlying(true);
      window.setTimeout(() => {
        setFlying(false);
        setMessage('');
        onNotify('Message sent to DA ADMIN ✉️', 'success');
      }, 850);
    } catch {
      onNotify('Could not send message. Please try again.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div class="absolute inset-0 z-30 flex flex-col bg-[#FFF4F8] safe-pt">
      <ScreenHeader
        onBack={onClose}
        title={
          <div>
            <p class="text-[15px] font-extrabold text-[#A0215E]">Send Message to DA ADMIN</p>
            <p class="text-[10.5px] font-semibold text-bark-soft">Giant Hot Pink Postbox • Always Open</p>
          </div>
        }
      />

      <div class="mx-4 mb-2 rounded-2xl border border-[#F4C6DA] bg-white px-3 py-2 shadow-card">
        <AdminIdentity profile={adminProfile} avatarSize={40} compact subtitle="Direct line to DA ADMIN" />
      </div>

      <div class="scroll-y flex-1 px-4 pb-6">
        {/* Category selector */}
        <p class="mt-1 text-[11.5px] font-extrabold text-bark">Topic</p>
        <div class="mt-1.5 flex flex-wrap gap-1.5">
          {categories.map((c) => {
            const meta = ADMIN_CATEGORIES[c];
            const active = c === category;
            return (
              <button
                key={c}
                type="button"
                onClick={() => {
                  sound.select();
                  setCategory(c);
                  if (c === 'direct') setAnonymous(false);
                }}
                class={`rounded-xl border-2 px-2.5 py-1.5 text-[11px] font-extrabold transition-transform active:scale-95 ${
                  active ? 'border-current shadow-sm' : 'border-transparent opacity-80'
                }`}
                style={{ color: meta.text, backgroundColor: meta.bg }}
              >
                {meta.label}
              </button>
            );
          })}
        </div>

        {/* Message Box */}
        <div class="parchment-note relative mt-3 rounded-xl p-3">
          <textarea
            value={message}
            onInput={(e) => setMessage((e.currentTarget as HTMLTextAreaElement).value)}
            maxLength={300}
            rows={4}
            placeholder="Write your message to DA ADMIN…"
            class="w-full resize-none bg-transparent font-serif text-[14px] leading-relaxed text-bark outline-none placeholder:text-[#B79F82]"
          />
          <p class="text-right text-[10px] text-bark-soft">{message.length}/300</p>
          {flying && (
            <svg class="anim-send-plane pointer-events-none absolute bottom-5 left-5" width="44" height="30" viewBox="0 0 22 15">
              <path d="M0 0 L22 7 L0 15 L6 7 Z" fill="#FFFFFF" stroke="#C0396F" stroke-width="1.2" stroke-linejoin="round" />
            </svg>
          )}
        </div>

        {category !== 'direct' && (
          <label class="mt-2.5 flex items-center gap-2 rounded-xl border border-[#EADDC8] bg-white px-3 py-2">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous((e.currentTarget as HTMLInputElement).checked)}
              class="h-4 w-4 accent-[#E83E8C]"
            />
            <span class="text-[11.5px] font-bold text-bark-soft">Send Anonymously</span>
          </label>
        )}

        <div class="mt-2.5 flex items-center justify-between text-[11px] text-bark-soft">
          <span class="flex items-center gap-1.5">
            From:
            {anonymous && category !== 'direct' ? (
              <SenderChip avatar={null} size={22} />
            ) : user.avatar ? (
              <span class="flex items-center gap-1 font-bold text-bark">
                <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={22} />
                {user.avatar.label}
              </span>
            ) : null}
          </span>
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={!message.trim() || sending || flying}
          class="mt-3 w-full rounded-2xl bg-hot-pink px-6 py-3.5 text-[15px] font-extrabold text-white shadow-[0_4px_0_#A81B57] active:translate-y-0.5 disabled:opacity-50"
        >
          {sending ? 'Sending…' : '✉️ Send Message to DA ADMIN'}
        </button>

        {/* Your Sent Messages & DA ADMIN Replies */}
        {thread.length > 0 && (
          <div class="mt-5 space-y-2.5 border-t border-[#F1D2E2] pt-3">
            <p class="text-[11.5px] font-extrabold text-bark">Your Messages & Replies</p>
            {thread.map((m) =>
              m.direction === 'to_player' ? (
                <div key={m.id} class="flex items-end gap-1.5">
                  <AdminAvatar fruitId={adminProfile.fruitId} paletteId={adminProfile.paletteId} size={28} />
                  <div class="max-w-[78%]">
                    <div class="mb-0.5 flex items-center gap-1">
                      <span class="text-[10.5px] font-extrabold text-bark">{adminProfile.realName}</span>
                      <AdminBadge small />
                    </div>
                    <div class="rounded-2xl rounded-bl-md border border-[#F1D58A] bg-[#FFF9E3] px-3 py-2 text-[12.5px] text-bark">
                      {m.text}
                    </div>
                    <p class="mt-0.5 text-[9px] text-bark-soft">{timeAgo(m.createdAt)}</p>
                  </div>
                </div>
              ) : (
                <div key={m.id} class="flex flex-col items-end">
                  <CategoryTag category={m.category} />
                  <div class="mt-0.5 max-w-[80%] rounded-2xl rounded-br-md bg-[#FFD9EA] px-3 py-2 text-[12.5px] text-bark">
                    {m.text}
                  </div>
                  <p class="mt-0.5 text-[9px] text-bark-soft">{timeAgo(m.createdAt)}</p>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
