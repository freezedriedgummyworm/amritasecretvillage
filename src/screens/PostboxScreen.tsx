import { useEffect, useRef, useState } from 'preact/hooks';
import { ChatComposer, ScreenHeader, Tabs } from '../components/Ui';
import { AdminBadge, AdminIdentity, CategoryTag, SenderChip } from '../components/AdminBits';
import { AdminAvatar } from '../svg/AdminAvatar';
import { FruitAvatar } from '../svg/FruitAvatar';
import { ADMIN_CATEGORIES, LETTER_CATEGORIES, timeAgo } from '../data/admin';
import {
  sendToAdmin,
  subscribeCorkboard,
  subscribeMyAdminThread,
  subscribeNoticeboard,
} from '../services/admin';
import { incrementLettersDropped } from '../services/villageLoops';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type {
  AdminCategory,
  AdminMessage,
  AdminPublicProfile,
  CorkboardPin,
  NoticeboardPost,
  UserProfile,
} from '../types';

type Tab = 'chat' | 'letter' | 'cork' | 'notice';

interface PostboxScreenProps {
  user: UserProfile;
  adminProfile: AdminPublicProfile;
  initialTab?: Tab;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function PostboxScreen({ user, adminProfile, initialTab = 'chat', onClose, onNotify }: PostboxScreenProps) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [thread, setThread] = useState<AdminMessage[]>([]);
  const [pins, setPins] = useState<CorkboardPin[]>([]);
  const [notices, setNotices] = useState<NoticeboardPost[]>([]);
  const [category, setCategory] = useState<AdminCategory>('change');
  const [letter, setLetter] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [sending, setSending] = useState(false);
  const [flying, setFlying] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Always-on DA ADMIN thread (capped at 30)
  useEffect(() => subscribeMyAdminThread(user.uid, setThread), [user.uid]);

  // Board listeners only live while their tab is visible (low RAM)
  useEffect(() => (tab === 'cork' ? subscribeCorkboard(setPins) : undefined), [tab]);
  useEffect(() => (tab === 'notice' ? subscribeNoticeboard(setNotices) : undefined), [tab]);

  useEffect(() => {
    if (tab === 'chat') endRef.current?.scrollIntoView({ block: 'end' });
  }, [thread.length, tab]);

  const switchTab = (t: Tab) => {
    sound.tap();
    hapticTap();
    setTab(t);
  };

  const handleChatSend = async (text: string) => {
    sound.unlock();
    sound.pop();
    hapticTap();
    try {
      await sendToAdmin(user, 'direct', text, false);
    } catch {
      onNotify('Could not reach DA ADMIN. Check your connection.', 'error');
    }
  };

  const handleLetterSend = async () => {
    const text = letter.trim();
    if (!text || sending) return;
    sound.unlock();
    setSending(true);
    try {
      await sendToAdmin(user, category, text, anonymous);
      incrementLettersDropped();
      sound.paperPlane();
      hapticSuccess();
      setFlying(true);
      window.setTimeout(() => {
        setFlying(false);
        setLetter('');
        if (anonymous) {
          onNotify('Anonymous letter dropped! Watch the Corkboard for DA ADMIN’s answer.', 'success');
        } else {
          onNotify('Letter delivered to DA ADMIN ✉️', 'success');
          setTab('chat');
        }
      }, 900);
    } catch {
      onNotify('Letter failed to send. Try again.', 'error');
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
            <p class="text-[15px] font-extrabold text-[#A0215E]">Giant Hot Pink Postbox</p>
            <p class="text-[10.5px] font-semibold text-bark-soft">Open 24/7 • even on Day 1</p>
          </div>
        }
      />

      <div class="mx-4 mb-2.5 rounded-2xl border border-[#F4C6DA] bg-white px-3 py-2 shadow-card">
        <AdminIdentity profile={adminProfile} avatarSize={40} compact subtitle="Reads every letter personally" />
      </div>

      <Tabs<Tab>
        active={tab}
        onChange={switchTab}
        tabs={[
          { id: 'chat', label: 'Admin Chat' },
          { id: 'letter', label: 'Write Letter' },
          { id: 'cork', label: 'Corkboard' },
          { id: 'notice', label: 'Noticeboard' },
        ]}
      />

      {/* ---------- Always-on Admin Chat ---------- */}
      {tab === 'chat' && (
        <>
          <div class="scroll-y mt-2 flex-1 space-y-2.5 px-4 pb-3">
            {thread.length === 0 && (
              <div class="mt-8 text-center">
                <p class="text-[13px] font-bold text-bark">Say hi to DA ADMIN 👋</p>
                <p class="mt-1 text-[11.5px] text-bark-soft">
                  No streak needed — DA ADMIN chat is always unlocked.
                </p>
              </div>
            )}
            {thread.map((m) =>
              m.direction === 'to_player' ? (
                <div key={m.id} class="flex items-end gap-1.5">
                  <AdminAvatar fruitId={adminProfile.fruitId} paletteId={adminProfile.paletteId} size={30} />
                  <div class="max-w-[76%]">
                    <div class="mb-0.5 flex items-center gap-1">
                      <span class="text-[10.5px] font-extrabold text-bark">{adminProfile.realName}</span>
                      <AdminBadge small />
                    </div>
                    <div class="rounded-2xl rounded-bl-md border border-[#F1D58A] bg-[#FFF9E3] px-3 py-2 text-[13px] leading-snug text-bark">
                      {m.text}
                    </div>
                    <p class="mt-0.5 text-[9.5px] text-bark-soft">{timeAgo(m.createdAt)}</p>
                  </div>
                </div>
              ) : (
                <div key={m.id} class="flex flex-col items-end">
                  {m.category !== 'direct' && (
                    <div class="mb-0.5">
                      <CategoryTag category={m.category} />
                    </div>
                  )}
                  <div class="max-w-[78%] rounded-2xl rounded-br-md bg-[#FFD9EA] px-3 py-2 text-[13px] leading-snug text-bark">
                    {m.text}
                  </div>
                  <p class="mt-0.5 text-[9.5px] text-bark-soft">{timeAgo(m.createdAt)}</p>
                </div>
              )
            )}
            <div ref={endRef} />
          </div>
          <ChatComposer placeholder="Message DA ADMIN…" onSend={handleChatSend} />
        </>
      )}

      {/* ---------- Write a Letter ---------- */}
      {tab === 'letter' && (
        <div class="scroll-y relative mt-3 flex-1 px-4 pb-6">
          <p class="mb-2 text-[12px] font-extrabold text-bark">What&apos;s this letter about?</p>
          <div class="grid grid-cols-2 gap-2">
            {LETTER_CATEGORIES.map((c) => {
              const meta = ADMIN_CATEGORIES[c];
              const active = c === category;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    sound.select();
                    setCategory(c);
                  }}
                  class={`rounded-xl border-2 px-2 py-2.5 text-[12px] font-extrabold transition-transform active:scale-95 ${
                    active ? 'border-current shadow-sm' : 'border-transparent'
                  }`}
                  style={{ color: meta.text, backgroundColor: meta.bg }}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          <div class="parchment-note relative mt-3 rounded-xl p-3">
            <textarea
              value={letter}
              onInput={(e) => setLetter((e.currentTarget as HTMLTextAreaElement).value)}
              maxLength={1000}
              rows={6}
              placeholder={
                category === 'community'
                  ? 'Dear DA ADMIN, we want a new hall for…'
                  : category === 'poll'
                  ? 'My 9 PM poll idea: …'
                  : category === 'bug'
                  ? 'Something feels off when…'
                  : 'Dear DA ADMIN, please change…'
              }
              class="w-full resize-none bg-transparent font-serif text-[14px] leading-relaxed text-bark outline-none placeholder:text-[#B79F82]"
            />
            <p class="text-right text-[10px] text-bark-soft">{letter.length}/1000</p>
            {flying && (
              <svg class="anim-send-plane pointer-events-none absolute bottom-6 left-6" width="44" height="30" viewBox="0 0 22 15">
                <path d="M0 0 L22 7 L0 15 L6 7 Z" fill="#FFFFFF" stroke="#C0396F" stroke-width="1.2" stroke-linejoin="round" />
              </svg>
            )}
          </div>

          <label class="mt-3 flex items-start gap-2.5 rounded-xl border border-[#EADDC8] bg-white p-3">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous((e.currentTarget as HTMLInputElement).checked)}
              class="mt-0.5 h-4 w-4 accent-[#E83E8C]"
            />
            <span class="text-[11.5px] leading-snug text-bark-soft">
              <span class="font-extrabold text-bark">Send anonymously.</span> Your fruit stays hidden. DA ADMIN
              can&apos;t reply privately, but may answer publicly on the Corkboard.
            </span>
          </label>

          <div class="mt-3 flex items-center gap-2 text-[11px] text-bark-soft">
            Signed as:
            {anonymous ? (
              <SenderChip avatar={null} size={24} />
            ) : user.avatar ? (
              <span class="flex items-center gap-1 font-bold text-bark">
                <FruitAvatar fruitId={user.avatar.fruitId} paletteId={user.avatar.paletteId} size={24} />
                {user.avatar.label}
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleLetterSend}
            disabled={!letter.trim() || sending || flying}
            class="mt-4 w-full rounded-2xl bg-hot-pink px-6 py-3.5 text-[15px] font-extrabold text-white shadow-[0_4px_0_#A81B57] active:translate-y-0.5 disabled:opacity-50"
          >
            {sending ? 'Posting…' : '✉️ Drop in the Postbox'}
          </button>
        </div>
      )}

      {/* ---------- Postbox Corkboard (public replies) ---------- */}
      {tab === 'cork' && (
        <div class="scroll-y mt-3 flex-1 space-y-3 px-4 pb-6">
          {pins.length === 0 && <p class="mt-8 text-center text-[12.5px] text-bark-soft">No public replies pinned yet.</p>}
          {pins.map((p, i) => (
            <div
              key={p.id}
              class="rounded-xl border border-[#D9B98A] bg-[#FFFBEA] p-3 shadow-card"
              style={{ transform: `rotate(${i % 2 === 0 ? -0.6 : 0.6}deg)` }}
            >
              <div class="flex items-center justify-between gap-2">
                <SenderChip avatar={p.askedBy} size={24} />
                <CategoryTag category={p.category} />
              </div>
              <p class="mt-1.5 text-[12.5px] italic text-bark-soft">“{p.question}”</p>
              <div class="mt-2 rounded-lg border border-[#F1D58A] bg-white p-2">
                <div class="mb-1 flex items-center gap-1.5">
                  <AdminAvatar fruitId={adminProfile.fruitId} paletteId={adminProfile.paletteId} size={22} />
                  <span class="text-[11px] font-extrabold text-bark">{adminProfile.realName}</span>
                  <AdminBadge small />
                </div>
                <p class="text-[12.5px] leading-snug text-bark">{p.reply}</p>
              </div>
              <p class="mt-1 text-right text-[9.5px] text-bark-soft">{timeAgo(p.createdAt)}</p>
            </div>
          ))}
        </div>
      )}

      {/* ---------- Village Noticeboard ---------- */}
      {tab === 'notice' && (
        <div class="scroll-y mt-3 flex-1 space-y-3 px-4 pb-6">
          {notices.length === 0 && <p class="mt-8 text-center text-[12.5px] text-bark-soft">The noticeboard is empty.</p>}
          {notices.map((n) => (
            <div key={n.id} class="parchment-note rounded-xl p-3">
              <p class="text-[14px] font-extrabold text-bark">📌 {n.title}</p>
              <p class="mt-1 text-[12.5px] leading-snug text-bark">{n.body}</p>
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-1.5">
                  <AdminAvatar fruitId={adminProfile.fruitId} paletteId={adminProfile.paletteId} size={20} />
                  <span class="text-[10.5px] font-extrabold text-bark">{adminProfile.realName}</span>
                  <AdminBadge small />
                </div>
                {(n.suggestedBy || n.suggestedAnon) && (
                  <span class="flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-bark-soft">
                    Suggested by
                    {n.suggestedBy ? (
                      <>
                        <FruitAvatar fruitId={n.suggestedBy.fruitId} paletteId={n.suggestedBy.paletteId} size={16} />
                        <span class="text-bark">{n.suggestedBy.label}</span>
                      </>
                    ) : (
                      <span class="text-bark">Anonymous</span>
                    )}
                  </span>
                )}
              </div>
              <p class="mt-1 text-right text-[9.5px] text-bark-soft">{timeAgo(n.createdAt)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
