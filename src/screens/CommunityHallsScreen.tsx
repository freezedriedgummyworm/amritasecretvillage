import { useEffect, useState } from 'preact/hooks';
import { HALL_DISTRICTS } from '../data/halls';
import {
  addCustomHall,
  addHallEntry,
  getLoopsState,
  subscribeHallEntries,
  subscribeLoops,
  toggleHallEnabled,
  toggleHallEntryUpvote,
} from '../services/villageLoops';
import {
  deleteHallChatMessage,
  joinCommunityHall,
  leaveCommunityHall,
  markHallChatRead,
  sendHallChatMessage,
  subscribeHallChat,
  subscribeHallMembers,
  subscribeUnreadHallsMap,
  type HallChatMessage,
  type HallMember,
} from '../services/hallChat';
import { FruitAvatar } from '../svg/FruitAvatar';
import { AdminAvatar } from '../svg/AdminAvatar';
import { AdminBadge } from '../components/AdminBits';
import { BottomSheet, ScreenHeader } from '../components/Ui';
import { HallQuestionCard } from '../components/HallQuestionCard';
import { IconLock } from '../svg/VillageIcons';
import { timeAgo } from '../data/admin';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap, hapticWarning } from '../utils/haptics';
import type { HallDef, HallDistrict, UserProfile } from '../types';

interface CommunityHallsScreenProps {
  user: UserProfile;
  isAdmin: boolean;
  initialHallId?: string | null;
  onCloseDirect?: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function CommunityHallsScreen({
  user,
  isAdmin,
  initialHallId = null,
  onCloseDirect,
  onNotify,
}: CommunityHallsScreenProps) {
  const [, setTick] = useState(0);
  const [district, setDistrict] = useState<HallDistrict>('south-national');
  const [activeHallId, setActiveHallId] = useState<string | null>(initialHallId);
  const [hallTab, setHallTab] = useState<'chat' | 'board'>('chat');
  const [chatMessages, setChatMessages] = useState<HallChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [members, setMembers] = useState<HallMember[]>([]);
  const [joining, setJoining] = useState(false);
  const [unreadByHall, setUnreadByHall] = useState<Record<string, boolean>>({});
  const [postText, setPostText] = useState('');
  const [postLink, setPostLink] = useState('');
  const [showAddHall, setShowAddHall] = useState(false);
  const [newHallName, setNewHallName] = useState('');
  const [newHallTagline, setNewHallTagline] = useState('');
  const [newHallJukebox, setNewHallJukebox] = useState(true);

  useEffect(() => subscribeLoops(() => setTick((t) => t + 1)), []);

  useEffect(() => {
    return subscribeUnreadHallsMap(user.uid, user.joinedHalls ?? [], setUnreadByHall);
  }, [user.uid, (user.joinedHalls ?? []).join(',')]);

  useEffect(() => {
    if (!activeHallId) return;
    const unsubEntries = subscribeHallEntries(activeHallId);
    const unsubChat = subscribeHallChat(
      activeHallId,
      (msgs) => {
        setChatMessages(msgs);
        if (hallTab === 'chat') {
          markHallChatRead(user.uid, activeHallId);
        }
      },
      (err) => onNotify(err.message, 'error')
    );
    const unsubMembers = subscribeHallMembers(activeHallId, setMembers);
    return () => {
      unsubEntries();
      unsubChat();
      unsubMembers();
    };
  }, [activeHallId, hallTab]);

  const state = getLoopsState();
  const visibleHalls = state.halls.filter((h) => h.district === district);
  const activeHall: HallDef | null = state.halls.find((h) => h.id === activeHallId) ?? null;

  const handleOpenHall = (hall: HallDef) => {
    sound.unlock();
    if (!hall.enabled && !isAdmin) {
      sound.locked();
      hapticWarning();
      onNotify(`${hall.name} is currently locked. admin opens it during exams!`, 'info');
      return;
    }
    sound.pop();
    hapticTap();
    setActiveHallId(hall.id);
  };

  const handleSubmitEntry = (e: Event) => {
    e.preventDefault();
    if (!activeHall || !postText.trim()) return;
    const type = activeHall.hasJukebox
      ? 'song'
      : activeHall.specialMode === 'anime'
      ? 'hottake'
      : activeHall.specialMode === 'dance'
      ? 'choreo'
      : 'post';
    addHallEntry(activeHall.id, user, isAdmin, type, postText, postLink);
    sound.coin();
    hapticSuccess();
    setPostText('');
    setPostLink('');
    onNotify(activeHall.hasJukebox ? 'Added to Song of the Day Jukebox 🎵' : 'Posted to hall board!', 'success');
  };

  const handleAddCustomHall = () => {
    if (!newHallName.trim()) return;
    addCustomHall(newHallName, district, newHallTagline, newHallJukebox);
    sound.claimFanfare();
    hapticSuccess();
    setNewHallName('');
    setNewHallTagline('');
    setShowAddHall(false);
    onNotify('Brand-new Community Hall opened in Culture Plaza!', 'success');
  };

  const handleSendChat = async (e: Event) => {
    e.preventDefault();
    if (!activeHall || !chatInput.trim() || !user.avatar || sendingChat) return;
    setSendingChat(true);
    try {
      await sendHallChatMessage({
        hallId: activeHall.id,
        senderUid: user.uid,
        senderName: user.displayName,
        fruitId: user.avatar.fruitId,
        paletteId: user.avatar.paletteId,
        isAdmin,
        text: chatInput,
      });
      setChatInput('');
      sound.pop();
      hapticTap();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not send message.', 'error');
    } finally {
      setSendingChat(false);
    }
  };

  // ---------- Hall Interior View ----------
  if (activeHall) {
    const isMember =
      (user.joinedHalls ?? []).includes(activeHall.id) ||
      members.some((m) => m.uid === user.uid);

    const entries = state.hallEntries
      .filter((e) => e.hallId === activeHall.id)
      .sort((a, b) => b.upvotes - a.upvotes || b.createdAt - a.createdAt);

    const handleJoin = async () => {
      setJoining(true);
      try {
        await joinCommunityHall(activeHall.id, user);
        sound.claimFanfare();
        hapticSuccess();
        onNotify(`Joined ${activeHall.shortName}!`, 'success');
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Could not join community.', 'error');
      } finally {
        setJoining(false);
      }
    };

    const handleLeave = async () => {
      setJoining(true);
      try {
        await leaveCommunityHall(activeHall.id, user);
        sound.tap();
        onNotify(`Left ${activeHall.shortName}.`, 'info');
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Could not leave community.', 'error');
      } finally {
        setJoining(false);
      }
    };

    return (
      <div class="flex h-full flex-col bg-cream">
        <ScreenHeader
          onBack={() => {
            if (onCloseDirect) onCloseDirect();
            else setActiveHallId(null);
          }}
          title={
            <div>
              <p class="truncate text-[15px] font-extrabold text-bark">{activeHall.name}</p>
              <p class="truncate text-[10.5px] font-semibold text-bark-soft">{activeHall.tagline}</p>
            </div>
          }
          right={
            isAdmin && (
              <button
                type="button"
                onClick={() => {
                  toggleHallEnabled(activeHall.id);
                  onNotify(activeHall.enabled ? 'Hall locked by admin' : 'Hall unlocked by admin!', 'info');
                }}
                class="rounded-full bg-[#3A1F0D] px-2.5 py-1 text-[10px] font-extrabold text-[#FFD76A]"
              >
                {activeHall.enabled ? 'Lock Hall' : 'Unlock Hall'}
              </button>
            )
          }
        />

        {/* Member Bar for every community */}
        <div class="flex items-center gap-2 border-b border-[#E6D9C3] bg-[#FFFDF8] px-4 py-2">
          <span class="shrink-0 rounded-full border border-[#D8C5A0] bg-[#FAF3E4] px-2.5 py-0.5 text-[10.5px] font-black text-bark">
            👥 {members.length} {members.length === 1 ? 'Member' : 'Members'}
          </span>
          <div class="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto" style={{ touchAction: 'pan-x' }}>
            {members.length === 0 ? (
              <span class="text-[11px] font-semibold text-bark-soft">Be the first to join!</span>
            ) : (
              members.map((mem) => (
                <div
                  key={mem.uid}
                  class="flex shrink-0 items-center gap-1 rounded-full border border-[#E6DBC6] bg-white py-0.5 pl-1 pr-2"
                >
                  <FruitAvatar fruitId={mem.fruitId} paletteId={mem.paletteId} size={18} />
                  <span class="text-[10.5px] font-bold text-bark">{mem.displayName}</span>
                </div>
              ))
            )}
          </div>
          {isMember && (
            <button
              type="button"
              disabled={joining}
              onClick={handleLeave}
              class="shrink-0 rounded-full border border-[#E2B8AE] bg-[#FFF2EE] px-2.5 py-0.5 text-[10px] font-extrabold text-[#9A2A22]"
            >
              Leave
            </button>
          )}
        </div>

        {!isMember ? (
          <div class="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div class="w-full max-w-[320px] rounded-3xl border-2 border-[#2d2424] bg-white p-6 shadow-card">
              <p class="text-[32px]">🏛️</p>
              <h3 class="mt-2 text-[17px] font-black text-bark">Join {activeHall.shortName}</h3>
              <p class="mt-1.5 text-[12.5px] font-medium leading-relaxed text-bark-soft">
                Join this community to access its non-anonymous Group Chat, Hall Board, Jukebox, and Questions!
              </p>
              <button
                type="button"
                disabled={joining}
                onClick={handleJoin}
                class="btn-golden mt-4 w-full rounded-2xl py-3 text-[13.5px] font-black text-white disabled:opacity-60"
              >
                {joining ? 'Joining...' : '+ Join Community'}
              </button>
            </div>
          </div>
        ) : (
          <>
        {/* Hall Tab Switcher: Non-Anonymous Group Chat vs Hall Board */}
        <div class="flex gap-2 border-b border-[#E6D9C3] bg-white px-4 py-2">
          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              setHallTab('chat');
            }}
            class={`flex-1 rounded-xl border-2 py-1.5 text-[12px] font-extrabold ${
              hallTab === 'chat'
                ? 'border-[#2d2424] bg-[#FFE8A3] text-bark'
                : 'border-[#E6D9C3] bg-[#FFFDF9] text-bark-soft'
            }`}
          >
            💬 Group Chat ({chatMessages.length})
          </button>
          <button
            type="button"
            onClick={() => {
              sound.tap();
              hapticTap();
              setHallTab('board');
            }}
            class={`flex-1 rounded-xl border-2 py-1.5 text-[12px] font-extrabold ${
              hallTab === 'board'
                ? 'border-[#2d2424] bg-[#FFE8A3] text-bark'
                : 'border-[#E6D9C3] bg-[#FFFDF9] text-bark-soft'
            }`}
          >
            📋 Hall Board &amp; Qs
          </button>
        </div>

        {hallTab === 'chat' ? (
          <>
            <div class="scroll-y flex-1 space-y-2.5 px-4 py-3">
              <div class="rounded-xl border border-[#E6D9C3] bg-white/80 px-3 py-1.5 text-center text-[11px] font-bold text-bark-soft">
                Non-anonymous club group chat • Posting as <span class="font-extrabold text-bark">{user.displayName}</span>
              </div>
              {chatMessages.length === 0 ? (
                <div class="rounded-2xl border border-dashed border-[#D6C5A7] bg-white/70 p-6 text-center text-[12.5px] font-semibold text-bark-soft">
                  No messages in {activeHall.shortName} group chat yet — say hi!
                </div>
              ) : (
                chatMessages.map((m) => {
                  const isMine = m.senderUid === user.uid;
                  return (
                    <div
                      key={m.id}
                      class={`flex items-start gap-2.5 rounded-2xl border p-2.5 ${
                        isMine ? 'border-[#E2BE68] bg-[#FFF8E4]' : 'border-[#E6D9C3] bg-white'
                      }`}
                    >
                      {m.isAdmin ? (
                        <AdminAvatar fruitId={m.fruitId} paletteId={m.paletteId} size={34} />
                      ) : (
                        <FruitAvatar fruitId={m.fruitId} paletteId={m.paletteId} size={34} />
                      )}
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-2">
                          <div class="flex items-center gap-1.5">
                            <span class="truncate text-[12px] font-extrabold text-bark">
                              {m.senderName}
                            </span>
                            {m.isAdmin && <AdminBadge small />}
                          </div>
                          <span class="shrink-0 text-[10px] font-semibold text-bark-soft">
                            {timeAgo(m.createdAt)}
                          </span>
                        </div>
                        <p class="mt-0.5 whitespace-pre-wrap text-[12.5px] font-medium text-bark">
                          {m.text}
                        </p>
                        {(isMine || isAdmin) && (
                          <div class="mt-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => deleteHallChatMessage(activeHall.id, m.id)}
                              class="text-[10px] font-bold text-[#9A2A22]"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSendChat}
              class="flex items-center gap-2 border-t border-[#E6D9C3] bg-white px-3 py-2.5"
            >
              <input
                type="text"
                maxLength={500}
                value={chatInput}
                onInput={(e) => setChatInput((e.target as HTMLInputElement).value)}
                placeholder={`Message ${activeHall.shortName} as ${user.displayName}...`}
                class="min-w-0 flex-1 rounded-xl border border-[#D8C5A0] bg-[#FFFDF8] px-3 py-2 text-[12.5px] text-bark outline-none focus:border-[#E2A93B]"
              />
              <button
                type="submit"
                disabled={sendingChat || !chatInput.trim()}
                class="btn-golden shrink-0 rounded-xl px-4 py-2 text-[12px] font-extrabold text-white disabled:opacity-50"
              >
                Send
              </button>
            </form>
          </>
        ) : (
        <div class="scroll-y flex-1 space-y-3 px-4 pb-6">
          {/* Randomized Hall Question with 100% real Firestore percentages */}
          <HallQuestionCard
            hallId={activeHall.id}
            uid={user.uid}
            accent={activeHall.accent}
            onNotify={onNotify}
          />

          {activeHall.specialMode === 'dance' && (
            <div class="rounded-2xl border border-[#EAB8DF] bg-[#FFF0FA] p-3">
              <p class="text-[11px] font-black uppercase tracking-wider text-[#A0215E]">
                🕺 Campus Jam Countdown
              </p>
              <p class="mt-0.5 text-[14px] font-extrabold text-bark">
                Friday Amphitheatre Cypher • Starts in 2d 4h
              </p>
              <p class="text-[11px] text-bark-soft">Drop song requests & choreo ideas below!</p>
            </div>
          )}

          {/* Post form */}
          <form onSubmit={handleSubmitEntry} class="rounded-2xl border border-[#E6D9C3] bg-white p-3 shadow-card">
            <p class="text-[11.5px] font-extrabold text-bark">
              {activeHall.hasJukebox
                ? '🎵 Song of the Day Jukebox (1 link/day)'
                : activeHall.specialMode === 'anime'
                ? '🔥 Pin an Anime Hot-Take'
                : '📌 Pin to Hall Board'}
            </p>
            <input
              type="text"
              value={postText}
              onInput={(e) => setPostText((e.currentTarget as HTMLInputElement).value)}
              placeholder={
                activeHall.hasJukebox
                  ? 'Song name — Artist + why it slaps'
                  : 'Write something for the hall…'
              }
              class="mt-2 w-full rounded-xl border border-[#E3D3B8] bg-[#FFFDF9] px-3 py-2 text-[12.5px] text-bark outline-none focus:border-[#C99B3B]"
            />
            {activeHall.hasJukebox && (
              <input
                type="url"
                value={postLink}
                onInput={(e) => setPostLink((e.currentTarget as HTMLInputElement).value)}
                placeholder="Optional Spotify or YouTube link"
                class="mt-1.5 w-full rounded-xl border border-[#E3D3B8] bg-[#FFFDF9] px-3 py-2 text-[12px] text-bark outline-none focus:border-[#C99B3B]"
              />
            )}
            <button
              type="submit"
              disabled={!postText.trim()}
              class="mt-2 w-full rounded-xl py-2 text-[12.5px] font-extrabold text-white disabled:opacity-45"
              style={{ backgroundColor: activeHall.accent }}
            >
              Post to {activeHall.shortName}
            </button>
          </form>

          {/* Entries */}
          {entries.length === 0 ? (
            <p class="py-8 text-center text-[12.5px] text-bark-soft">
              Quiet in here — be the first to drop a vibe!
            </p>
          ) : (
            entries.map((entry) => {
              const upvoted = entry.upvotedBy.includes(user.uid);
              return (
                <div key={entry.id} class="rounded-2xl border border-[#E6DBC6] bg-white p-3 shadow-card">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      {entry.isAdmin ? (
                        <AdminAvatar fruitId={entry.fruitId} paletteId={entry.paletteId} size={28} />
                      ) : (
                        <FruitAvatar fruitId={entry.fruitId} paletteId={entry.paletteId} size={30} />
                      )}
                      <div>
                        <div class="flex items-center gap-1">
                          <span class="text-[12px] font-extrabold text-bark">{entry.authorLabel}</span>
                          {entry.isAdmin && <AdminBadge small />}
                        </div>
                        <p class="text-[9.5px] text-bark-soft">{timeAgo(entry.createdAt)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        sound.tap();
                        hapticTap();
                        toggleHallEntryUpvote(entry.id, user.uid);
                      }}
                      class={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                        upvoted ? 'bg-hot-pink text-white' : 'bg-[#F5EBD8] text-bark'
                      }`}
                    >
                      ▲ {entry.upvotes}
                    </button>
                  </div>
                  <p class="mt-2 text-[13px] leading-snug text-bark">{entry.content}</p>
                  {entry.link && (
                    <a
                      href={entry.link}
                      target="_blank"
                      rel="noreferrer"
                      class="mt-1.5 inline-block text-[11.5px] font-bold text-[#2D6BC4] underline"
                    >
                      🎧 Open Song Link ↗
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>
        )}
        </>
        )}
      </div>
    );
  }

  // ---------- Culture Plaza Directory (25 Halls) ----------
  return (
    <div class="flex h-full flex-col bg-[#F5EFE2]">
      <div class="bg-[#24344D] px-4 pb-3 pt-3 text-white">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-[10px] font-bold uppercase tracking-widest text-[#A6C4E8]">
              Culture Plaza • 25 Halls
            </p>
            <h2 class="text-[18px] font-extrabold">Community Halls District</h2>
          </div>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAddHall(true)}
              class="rounded-full bg-[#FFD23F] px-3 py-1 text-[11px] font-black text-[#3A1F0D]"
            >
              + Add Hall
            </button>
          )}
        </div>

        {/* District Pills */}
        <div class="mt-2.5 flex gap-1.5">
          {HALL_DISTRICTS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => {
                sound.tap();
                setDistrict(d.id);
              }}
              class={`flex-1 rounded-xl px-2 py-1.5 text-[10.5px] font-extrabold transition-colors ${
                district === d.id ? 'bg-white text-[#24344D]' : 'bg-white/15 text-white/85'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      {/* Isometric-inspired Hall Cards Grid */}
      <div class="scroll-y flex-1 p-3.5 pb-6">
        <div class="grid grid-cols-2 gap-2.5">
          {visibleHalls.map((hall) => (
            <button
              key={hall.id}
              type="button"
              onClick={() => handleOpenHall(hall)}
              class={`relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-white p-3 text-left shadow-card transition-transform active:scale-[0.97] ${
                hall.enabled ? 'border-[#E6DBC6]' : 'border-[#D9CFC2] opacity-75'
              }`}
            >
              {/* Coloured roof strip */}
              <div
                class="absolute inset-x-0 top-0 h-2"
                style={{ backgroundColor: hall.enabled ? hall.roofColor : '#8A847D' }}
              />

              <div class="mt-1">
                <div class="flex items-start justify-between gap-1">
                  <p class="text-[13px] font-extrabold leading-tight text-bark">{hall.shortName}</p>
                  <div class="flex items-center gap-1">
                    {unreadByHall[hall.id] && (
                      <span
                        class="h-2.5 w-2.5 shrink-0 rounded-full bg-[#EC1E79] ring-2 ring-white"
                        aria-label="Unread group chat messages"
                      />
                    )}
                    {!hall.enabled && <IconLock size={14} color="#8A7666" />}
                  </div>
                </div>
                <p class="mt-1 line-clamp-2 text-[10.5px] leading-snug text-bark-soft">
                  {hall.tagline}
                </p>
              </div>

              <div class="mt-2.5 flex items-center justify-between">
                {/* Tiny live fruit avatars outside hall door */}
                <div class="flex -space-x-1.5">
                  {hall.activeVisitors.length > 0 ? (
                    hall.activeVisitors.map((v, i) => (
                      <div key={i} class="rounded-full bg-[#FFF9F0] ring-1 ring-[#E6DBC6]">
                        <FruitAvatar fruitId={v.fruitId} paletteId={v.paletteId} size={22} />
                      </div>
                    ))
                  ) : (
                    <span class="text-[9.5px] font-bold text-bark-soft">
                      {hall.enabled ? 'Open now' : 'Exam Lock'}
                    </span>
                  )}
                </div>
                {hall.hasJukebox && (
                  <span class="rounded-full bg-[#FFF3D6] px-1.5 py-0.5 text-[9px] font-extrabold text-[#9A6708]">
                    🎵 Jukebox
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* admin: Create New Community Hall Sheet */}
      <BottomSheet open={showAddHall} onClose={() => setShowAddHall(false)} title="Create New Community Hall">
        <div class="space-y-2.5 pb-2">
          <input
            type="text"
            value={newHallName}
            onInput={(e) => setNewHallName((e.currentTarget as HTMLInputElement).value)}
            placeholder="Hall Name (e.g. K-Pop & K-Drama Hall)"
            class="w-full rounded-xl border border-[#E3D3B8] bg-white px-3 py-2.5 text-[13px] font-bold text-bark outline-none"
          />
          <input
            type="text"
            value={newHallTagline}
            onInput={(e) => setNewHallTagline((e.currentTarget as HTMLInputElement).value)}
            placeholder="Short tagline"
            class="w-full rounded-xl border border-[#E3D3B8] bg-white px-3 py-2.5 text-[12.5px] text-bark outline-none"
          />
          <label class="flex items-center gap-2 text-[12px] font-bold text-bark">
            <input
              type="checkbox"
              checked={newHallJukebox}
              onChange={(e) => setNewHallJukebox((e.currentTarget as HTMLInputElement).checked)}
              class="h-4 w-4 accent-[#E83E8C]"
            />
            Enable Song of the Day Jukebox
          </label>
          <button
            type="button"
            onClick={handleAddCustomHall}
            disabled={!newHallName.trim()}
            class="btn-golden w-full rounded-2xl py-3 text-[14px] font-extrabold text-white disabled:opacity-50"
          >
            Open Hall in Culture Plaza
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
