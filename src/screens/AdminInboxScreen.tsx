import { useEffect, useMemo, useState } from 'preact/hooks';
import { BottomSheet, ScreenHeader, Tabs } from '../components/Ui';
import { AdminPollManager } from '../components/AdminPollManager';
import { AdminBadge, CategoryTag, SenderChip } from '../components/AdminBits';
import { AdminAvatar } from '../svg/AdminAvatar';
import { FruitAvatar } from '../svg/FruitAvatar';
import { ADMIN_CATEGORIES, timeAgo } from '../data/admin';
import {
  INBOX_PAGE_SIZE,
  deleteAdminMessage,
  fetchInboxPage,
  markAdminMessageRead,
  pinPublicReply,
  postToNoticeboard,
  replyDirect,
  subscribeCorkboard,
  subscribeInboxHead,
  subscribeNoticeboard,
} from '../services/admin';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap, hapticWarning } from '../utils/haptics';
import type {
  AdminCategory,
  AdminMessage,
  AdminPublicProfile,
  CorkboardPin,
  NoticeboardPost,
} from '../types';

type Tab = 'inbox' | 'notice' | 'cork' | 'polls';
type Filter = 'all' | 'unread' | AdminCategory;
type ComposerKind = 'reply' | 'pin' | 'notice';

interface ComposerState {
  kind: ComposerKind;
  msg: AdminMessage | null;
}

interface AdminInboxScreenProps {
  adminProfile: AdminPublicProfile;
  unreadCount: number;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'direct', label: 'Direct Chat' },
  { id: 'change', label: 'Change' },
  { id: 'community', label: 'Community' },
  { id: 'poll', label: 'Poll Idea' },
  { id: 'bug', label: 'Bug' },
];

const COMPOSER_TITLES: Record<ComposerKind, string> = {
  reply: 'Reply Directly',
  pin: 'Pin Public Reply to Corkboard',
  notice: 'Post to Village Noticeboard',
};

export function AdminInboxScreen({ adminProfile, unreadCount, onClose, onNotify }: AdminInboxScreenProps) {
  const [tab, setTab] = useState<Tab>('inbox');
  const [head, setHead] = useState<AdminMessage[]>([]);
  const [older, setOlder] = useState<AdminMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [composer, setComposer] = useState<ComposerState | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [notices, setNotices] = useState<NoticeboardPost[]>([]);
  const [pins, setPins] = useState<CorkboardPin[]>([]);

  // Realtime first page only; older pages are fetched on demand (paginated, low RAM)
  useEffect(
    () =>
      subscribeInboxHead(
        (list) => {
          setError(null);
          setHead(list);
          setHasMore((prev) => prev || list.length >= INBOX_PAGE_SIZE);
        },
        setError
      ),
    []
  );
  useEffect(() => (tab === 'notice' ? subscribeNoticeboard(setNotices) : undefined), [tab]);
  useEffect(() => (tab === 'cork' ? subscribeCorkboard(setPins) : undefined), [tab]);

  const items = useMemo(() => {
    const seen = new Set<string>();
    return [...head, ...older]
      .filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [head, older]);

  const filtered = items.filter((m) =>
    filter === 'all' ? true : filter === 'unread' ? !m.read : m.category === filter
  );

  const patchOlder = (id: string, fn: (m: AdminMessage) => AdminMessage | null) => {
    setOlder((prev) => prev.map((m) => (m.id === id ? fn(m) : m)).filter((m): m is AdminMessage => m !== null));
  };

  const loadMore = async () => {
    const last = items[items.length - 1];
    if (!last || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchInboxPage(last.createdAt);
      setOlder((prev) => [...prev, ...page]);
      setHasMore(page.length >= INBOX_PAGE_SIZE);
    } catch {
      onNotify('Could not load older letters.', 'error');
    } finally {
      setLoadingMore(false);
    }
  };

  const toggleExpand = (m: AdminMessage) => {
    sound.tap();
    hapticTap();
    setConfirmDeleteId(null);
    setExpandedId((cur) => (cur === m.id ? null : m.id));
  };

  const handleToggleRead = async (m: AdminMessage) => {
    sound.tap();
    await markAdminMessageRead(m.id, !m.read).catch(() => onNotify('Update failed.', 'error'));
    patchOlder(m.id, (x) => ({ ...x, read: !m.read }));
  };

  const handleDelete = async (m: AdminMessage) => {
    if (confirmDeleteId !== m.id) {
      hapticWarning();
      setConfirmDeleteId(m.id);
      return;
    }
    sound.locked();
    try {
      await deleteAdminMessage(m.id);
      patchOlder(m.id, () => null);
      setExpandedId(null);
      onNotify('Letter deleted.', 'info');
    } catch {
      onNotify('Delete failed.', 'error');
    }
  };

  const openComposer = (kind: ComposerKind, msg: AdminMessage | null) => {
    sound.pop();
    hapticTap();
    setComposer({ kind, msg });
    if (kind === 'notice') {
      setDraftTitle(msg ? ADMIN_CATEGORIES[msg.category].label : '');
      setDraftBody(msg ? msg.text : '');
    } else {
      setDraftTitle('');
      setDraftBody('');
    }
  };

  const submitComposer = async () => {
    if (!composer || busy) return;
    const body = draftBody.trim();
    if (!body || (composer.kind === 'notice' && !draftTitle.trim())) return;
    setBusy(true);
    try {
      if (composer.kind === 'reply' && composer.msg) {
        await replyDirect(composer.msg, body);
        onNotify('Reply sent — the villager gets a push notification.', 'success');
      } else if (composer.kind === 'pin' && composer.msg) {
        await pinPublicReply(composer.msg, body);
        onNotify('Pinned to the Postbox Corkboard 📌', 'success');
      } else if (composer.kind === 'notice') {
        await postToNoticeboard(draftTitle, body, composer.msg);
        onNotify('Posted to the Village Noticeboard — everyone gets notified.', 'success');
      }
      if (composer.msg) patchOlder(composer.msg.id, (x) => ({ ...x, read: true }));
      sound.paperPlane();
      hapticSuccess();
      setComposer(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="absolute inset-0 z-30 flex flex-col bg-[#FBF6EC] safe-pt">
      <ScreenHeader
        onBack={onClose}
        title={
          <div class="flex items-center gap-2">
            <AdminAvatar fruitId={adminProfile.fruitId} paletteId={adminProfile.paletteId} size={30} />
            <div>
              <p class="text-[15px] font-extrabold text-bark">Admin Inbox</p>
              <AdminBadge small />
            </div>
          </div>
        }
        right={
          <div class="rounded-full bg-hot-pink px-2.5 py-1 text-[11px] font-black text-white">
            {unreadCount > 99 ? '99+' : unreadCount} unread
          </div>
        }
      />

      <Tabs<Tab>
        active={tab}
        onChange={(t) => {
          sound.tap();
          setTab(t);
        }}
        tabs={[
          { id: 'inbox', label: 'Inbox', badge: unreadCount },
          { id: 'notice', label: 'Noticeboard' },
          { id: 'cork', label: 'Corkboard' },
          { id: 'polls', label: 'Polls' },
        ]}
      />

      {/* ---------- INBOX ---------- */}
      {tab === 'inbox' && (
        <>
          <div class="scroll-y mt-2 flex max-h-[44px] shrink-0 gap-1.5 overflow-x-auto px-4 pb-1" style={{ touchAction: 'pan-x' }}>
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                class={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-extrabold ${
                  filter === f.id ? 'border-bark bg-bark text-cream' : 'border-[#E2D3BA] bg-white text-bark-soft'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div class="scroll-y mt-1 flex-1 space-y-2 px-4 pb-6">
            {error && (
              <div class="rounded-xl border border-[#F2B8B0] bg-[#FDECEA] p-3 text-[12px] font-bold text-[#9A2A22]">
                {error}
              </div>
            )}
            {!error && filtered.length === 0 && (
              <p class="mt-10 text-center text-[12.5px] text-bark-soft">Nothing here. The postbox is quiet 🌙</p>
            )}

            {filtered.map((m) => {
              const expanded = expandedId === m.id;
              return (
                <div
                  key={m.id}
                  class={`rounded-2xl border bg-white shadow-card transition-colors ${
                    m.read ? 'border-[#EADFCB]' : 'border-[#F19BC2] bg-[#FFF7FB]'
                  }`}
                >
                  <button type="button" onClick={() => toggleExpand(m)} class="w-full p-3 text-left">
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex min-w-0 items-center gap-1.5">
                        {!m.read && <span class="h-2 w-2 shrink-0 rounded-full bg-hot-pink" />}
                        <SenderChip avatar={m.anonymous ? null : m.senderAvatar} size={28} />
                      </div>
                      <span class="shrink-0 text-[10px] font-semibold text-bark-soft">{timeAgo(m.createdAt)}</span>
                    </div>
                    <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <CategoryTag category={m.category} />
                      {m.senderLane && (
                        <span class="text-[10px] font-semibold text-bark-soft">📍 {m.senderLane}</span>
                      )}
                    </div>
                    <p class={`mt-1.5 text-[12.5px] leading-snug text-bark ${expanded ? '' : 'line-clamp-2'}`}>
                      {m.text}
                    </p>
                  </button>

                  {expanded && (
                    <div class="grid grid-cols-2 gap-1.5 border-t border-[#F0E6D6] p-2.5">
                      <button
                        type="button"
                        disabled={m.anonymous || !m.threadUid}
                        onClick={() => openComposer('reply', m)}
                        class="rounded-xl bg-hot-pink px-2 py-2 text-[11.5px] font-extrabold text-white disabled:opacity-40"
                      >
                        💬 Reply Directly
                      </button>
                      <button
                        type="button"
                        onClick={() => openComposer('pin', m)}
                        class="rounded-xl bg-[#C99A62] px-2 py-2 text-[11.5px] font-extrabold text-white"
                      >
                        📌 Pin Public Reply
                      </button>
                      <button
                        type="button"
                        onClick={() => openComposer('notice', m)}
                        class="rounded-xl bg-[#4B2E1E] px-2 py-2 text-[11.5px] font-extrabold text-white"
                      >
                        📋 Post to Noticeboard
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleRead(m)}
                        class="rounded-xl border border-[#DCCBB0] bg-white px-2 py-2 text-[11.5px] font-extrabold text-bark"
                      >
                        {m.read ? 'Mark Unread' : '✓ Mark Read'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        class={`col-span-2 rounded-xl px-2 py-2 text-[11.5px] font-extrabold ${
                          confirmDeleteId === m.id ? 'bg-[#B9382F] text-white' : 'bg-[#FDECEA] text-[#9A2A22]'
                        }`}
                      >
                        {confirmDeleteId === m.id ? 'Tap again to delete forever' : '🗑 Delete'}
                      </button>
                      {m.anonymous && (
                        <p class="col-span-2 text-center text-[10px] text-bark-soft">
                          Anonymous letter — answer it publicly via the Corkboard.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {hasMore && !error && filtered.length > 0 && (
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                class="w-full rounded-xl border border-dashed border-[#C7B494] py-2.5 text-[12px] font-extrabold text-bark-soft"
              >
                {loadingMore ? 'Loading…' : `Load ${INBOX_PAGE_SIZE} older letters`}
              </button>
            )}
          </div>
        </>
      )}

      {/* ---------- NOTICEBOARD ---------- */}
      {tab === 'notice' && (
        <div class="scroll-y mt-3 flex-1 space-y-3 px-4 pb-6">
          <button
            type="button"
            onClick={() => openComposer('notice', null)}
            class="w-full rounded-2xl bg-bark py-3 text-[13px] font-extrabold text-cream"
          >
            + New Noticeboard Update
          </button>
          {notices.map((n) => (
            <div key={n.id} class="parchment-note rounded-xl p-3">
              <p class="text-[13.5px] font-extrabold text-bark">📌 {n.title}</p>
              <p class="mt-1 text-[12px] text-bark">{n.body}</p>
              {(n.suggestedBy || n.suggestedAnon) && (
                <p class="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-bark-soft">
                  Suggested by
                  {n.suggestedBy ? (
                    <>
                      <FruitAvatar fruitId={n.suggestedBy.fruitId} paletteId={n.suggestedBy.paletteId} size={16} />
                      {n.suggestedBy.label}
                    </>
                  ) : (
                    'Anonymous'
                  )}
                </p>
              )}
              <p class="mt-1 text-right text-[9.5px] text-bark-soft">{timeAgo(n.createdAt)}</p>
            </div>
          ))}
        </div>
      )}

      {/* ---------- CORKBOARD ---------- */}
      {tab === 'cork' && (
        <div class="scroll-y mt-3 flex-1 space-y-3 px-4 pb-6">
          {pins.length === 0 && <p class="mt-8 text-center text-[12.5px] text-bark-soft">No pinned replies yet.</p>}
          {pins.map((p) => (
            <div key={p.id} class="rounded-xl border border-[#D9B98A] bg-[#FFFBEA] p-3">
              <div class="flex items-center justify-between">
                <SenderChip avatar={p.askedBy} size={22} />
                <CategoryTag category={p.category} />
              </div>
              <p class="mt-1 text-[12px] italic text-bark-soft">“{p.question}”</p>
              <p class="mt-1.5 text-[12.5px] font-semibold text-bark">↳ {p.reply}</p>
            </div>
          ))}
        </div>
      )}

      {/* ---------- POLLS (admin) ---------- */}
      {tab === 'polls' && (
        <div class="scroll-y mt-3 flex-1 px-4 pb-6">
          <AdminPollManager adminUid={adminProfile.uid} onNotify={onNotify} />
        </div>
      )}

      {/* ---------- Action composer ---------- */}
      <BottomSheet open={composer !== null} onClose={() => setComposer(null)} title={composer ? COMPOSER_TITLES[composer.kind] : ''}>
        {composer && (
          <div class="pb-2">
            {composer.msg && (
              <div class="mb-2.5 rounded-xl border border-[#EADFCB] bg-white p-2.5">
                <div class="flex items-center justify-between">
                  <SenderChip avatar={composer.msg.anonymous ? null : composer.msg.senderAvatar} size={22} />
                  <CategoryTag category={composer.msg.category} />
                </div>
                <p class="mt-1 line-clamp-3 text-[11.5px] italic text-bark-soft">“{composer.msg.text}”</p>
              </div>
            )}
            {composer.kind === 'notice' && (
              <input
                type="text"
                value={draftTitle}
                maxLength={80}
                onInput={(e) => setDraftTitle((e.currentTarget as HTMLInputElement).value)}
                placeholder="Notice title"
                class="mb-2 w-full rounded-xl border border-[#E3D3B8] bg-white px-3 py-2.5 text-[13.5px] font-bold text-bark outline-none focus:border-[#C99B3B]"
              />
            )}
            <textarea
              value={draftBody}
              rows={4}
              maxLength={1000}
              onInput={(e) => setDraftBody((e.currentTarget as HTMLTextAreaElement).value)}
              placeholder={
                composer.kind === 'reply'
                  ? 'Write your private reply…'
                  : composer.kind === 'pin'
                  ? 'Public answer everyone will see on the Corkboard…'
                  : 'Announcement body…'
              }
              class="w-full resize-none rounded-xl border border-[#E3D3B8] bg-white px-3 py-2.5 text-[13.5px] text-bark outline-none focus:border-[#C99B3B]"
            />
            {composer.kind === 'notice' && composer.msg && (
              <p class="mt-1.5 text-[10.5px] font-semibold text-bark-soft">
                Will be credited: “Suggested by {composer.msg.anonymous ? 'Anonymous' : composer.msg.senderAvatar?.label}”
              </p>
            )}
            <button
              type="button"
              onClick={submitComposer}
              disabled={busy || !draftBody.trim() || (composer.kind === 'notice' && !draftTitle.trim())}
              class="btn-golden mt-3 w-full rounded-2xl py-3 text-[14.5px] font-extrabold text-white disabled:opacity-50"
            >
              {busy ? 'Sending…' : composer.kind === 'reply' ? 'Send Reply + Push' : composer.kind === 'pin' ? 'Pin to Corkboard' : 'Post & Notify Village'}
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
