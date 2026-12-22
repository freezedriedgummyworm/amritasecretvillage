import { useEffect, useState } from 'preact/hooks';
import { FruitAvatar } from '../svg/FruitAvatar';
import { compressArtworkFile } from '../services/museum';
import {
  createAcademicGossip,
  deleteAcademicGossip,
  subscribeAcademicGossip,
  toggleAcademicGossipLike,
  updateAcademicGossip,
  type AcademicGossipDoc,
} from '../services/academicGossip';
import { timeAgo } from '../data/admin';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { UserProfile } from '../types';

interface AcademicGossipModalProps {
  user: UserProfile;
  isAdmin: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const GOSSIP_TAGS = ['Academic Tea', 'Exam Prep', 'Lab Drama', 'Faculty Quote', 'Campus Meme'];

export function AcademicGossipModal({
  user,
  isAdmin,
  onClose,
  onNotify,
}: AcademicGossipModalProps) {
  const [tab, setTab] = useState<'feed' | 'post'>('feed');
  const [posts, setPosts] = useState<AcademicGossipDoc[]>([]);
  const [tag, setTag] = useState('Academic Tea');
  const [text, setText] = useState('');
  const [showName, setShowName] = useState(false);
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  useEffect(() => {
    return subscribeAcademicGossip(setPosts, (err) => onNotify(err.message, 'error'));
  }, []);

  const handleFileChange = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const dataUrl = await compressArtworkFile(file);
      setImageDataUrl(dataUrl);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not process image.', 'error');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (!user.avatar) return;
    setSubmitting(true);
    try {
      await createAcademicGossip({
        uid: user.uid,
        anonymous: !showName,
        authorName: user.displayName,
        fruitId: user.avatar.fruitId,
        paletteId: user.avatar.paletteId,
        tag,
        text,
        imageDataUrl,
      });
      setText('');
      setImageDataUrl(undefined);
      setShowName(false);
      hapticSuccess();
      sound.pop();
      onNotify(
        showName ? 'Posted with your name!' : 'Posted anonymously to Academic Block!',
        'success'
      );
      setTab('feed');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not post gossip.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (postId: string) => {
    try {
      await updateAcademicGossip(postId, editDraft);
      setEditingId(null);
      onNotify('Post updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update.', 'error');
    }
  };

  const handleDelete = async (postId: string) => {
    sound.tap();
    try {
      await deleteAcademicGossip(postId);
      onNotify('Post deleted.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete.', 'error');
    }
  };

  return (
    <div class="absolute inset-0 z-40 flex flex-col bg-[#FDF6E3] safe-pt">
      {/* Header */}
      <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#B5522C] px-4 py-3 text-white">
        <div>
          <h2 class="text-[17px] font-black tracking-tight">Amrita Academic Block</h2>
          <p class="text-[11px] font-bold text-[#FFE8DA]">
            Drop academic gossip or pics — anonymous by default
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

      {/* Tabs */}
      <div class="flex gap-2 border-b border-[#D8C59E] bg-white px-4 py-2.5">
        <button
          type="button"
          onClick={() => {
            sound.tap();
            hapticTap();
            setTab('feed');
          }}
          class={`flex-1 rounded-xl border-2 py-2 text-[12.5px] font-extrabold transition ${
            tab === 'feed'
              ? 'border-[#2d2424] bg-[#B5522C] text-white'
              : 'border-[#D8C59E] bg-[#FDF6E3] text-bark'
          }`}
        >
          Gossip Feed ({posts.length})
        </button>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            hapticTap();
            setTab('post');
          }}
          class={`flex-1 rounded-xl border-2 py-2 text-[12.5px] font-extrabold transition ${
            tab === 'post'
              ? 'border-[#2d2424] bg-[#B5522C] text-white'
              : 'border-[#D8C59E] bg-[#FDF6E3] text-bark'
          }`}
        >
          + Drop Gossip / Pic
        </button>
      </div>

      {/* Body */}
      <div class="scroll-y flex-1 space-y-3.5 px-4 pb-8 pt-3">
        {tab === 'post' ? (
          <form onSubmit={handleSubmit} class="space-y-3 rounded-2xl border-2 border-[#2d2424] bg-white p-4 shadow-sm">
            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#B5522C]">
                Category
              </label>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                {GOSSIP_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTag(t)}
                    class={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                      tag === t
                        ? 'border-[#2d2424] bg-[#B5522C] text-white'
                        : 'border-[#D8C59E] bg-[#FDF6E3] text-bark'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#B5522C]">
                Academic Gossip / Note
              </label>
              <textarea
                rows={4}
                maxLength={500}
                value={text}
                onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
                placeholder="Share class tea, exam rumours, or campus moments..."
                class="mt-1 w-full resize-none rounded-xl border border-[#D8C59E] bg-[#FFFDF8] p-3 text-[13px] font-medium text-bark outline-none focus:border-[#B5522C]"
              />
            </div>

            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#B5522C]">
                Picture (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                class="mt-1.5 block w-full text-[12px] font-semibold text-bark file:mr-3 file:rounded-lg file:border file:border-[#2d2424] file:bg-[#FFF0E8] file:px-3 file:py-1.5 file:text-[11.5px] file:font-extrabold file:text-bark"
              />
              {compressing && <p class="mt-1 text-[11px] font-bold text-[#B5522C]">Optimizing image...</p>}
              {imageDataUrl && (
                <div class="mt-2 overflow-hidden rounded-xl border border-[#D8C59E] bg-[#FAFBFD]">
                  <img src={imageDataUrl} alt="Preview" class="max-h-56 w-full object-contain" />
                </div>
              )}
            </div>

            {/* Anonymous toggle (default anonymous!) */}
            <label class="flex cursor-pointer items-center justify-between rounded-xl border border-[#D8C59E] bg-[#FDF6E3] px-3 py-2.5">
              <div>
                <p class="text-[12.5px] font-extrabold text-bark">Show my display name</p>
                <p class="text-[10.5px] font-semibold text-bark-soft">
                  {showName ? `Posting as ${user.displayName}` : 'Posting as Anonymous Student'}
                </p>
              </div>
              <input
                type="checkbox"
                checked={showName}
                onChange={(e) => setShowName((e.target as HTMLInputElement).checked)}
                class="h-4 w-4 accent-[#B5522C]"
              />
            </label>

            <button
              type="submit"
              disabled={submitting || compressing || (!text.trim() && !imageDataUrl)}
              class="w-full rounded-xl border-2 border-[#2d2424] bg-[#B5522C] py-2.5 text-[13.5px] font-black text-white shadow-sm active:scale-95 disabled:opacity-50"
            >
              {submitting ? 'Posting...' : showName ? 'Post with Name' : 'Post Anonymously'}
            </button>
          </form>
        ) : posts.length === 0 ? (
          <div class="rounded-2xl border-2 border-dashed border-[#BFA882] bg-white p-6 text-center">
            <p class="text-[14px] font-extrabold text-bark">No academic gossip yet</p>
            <p class="mt-1 text-[12px] text-bark-soft">
              Drop anonymous academic tea or campus pics for everyone to see!
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const liked = (post.likes ?? []).includes(user.uid);
            const canDelete = isAdmin || post.uid === user.uid;
            return (
              <div key={post.id} class="overflow-hidden rounded-2xl border-2 border-[#2d2424] bg-white shadow-sm">
                {post.imageDataUrl && (
                  <div class="border-b border-[#E6DBC6] bg-[#FAFBFD]">
                    <img
                      src={post.imageDataUrl}
                      alt="Academic Block post"
                      class="max-h-72 w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                )}

                <div class="p-3.5">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      {post.anonymous ? (
                        <div class="flex h-7 w-7 items-center justify-center rounded-full border border-[#2d2424] bg-[#EFE4CC] text-[13px]">
                          🕵️
                        </div>
                      ) : (
                        <FruitAvatar fruitId={post.fruitId} paletteId={post.paletteId} size={28} />
                      )}
                      <div>
                        <p class="text-[12px] font-extrabold text-bark">
                          {post.anonymous ? 'Anonymous Student' : post.authorName}
                        </p>
                        <p class="text-[10px] font-semibold text-bark-soft">
                          {post.tag} • {timeAgo(post.createdAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        sound.pop();
                        hapticTap();
                        toggleAcademicGossipLike(post.id, user.uid, liked);
                      }}
                      class={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                        liked
                          ? 'border-[#2d2424] bg-[#FFE2EC] text-[#C81E5A]'
                          : 'border-[#D8C59E] bg-[#FDF6E3] text-bark'
                      }`}
                    >
                      ♥ {(post.likes ?? []).length}
                    </button>
                  </div>

                  {editingId === post.id ? (
                    <div class="mt-2 space-y-2">
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={editDraft}
                        onInput={(e) => setEditDraft((e.target as HTMLTextAreaElement).value)}
                        class="w-full rounded-lg border border-[#D8C59E] p-2 text-[12px] text-bark"
                      />
                      <div class="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(post.id)}
                          class="rounded-lg bg-[#B5522C] px-3 py-1 text-[11px] font-extrabold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          class="rounded-lg border border-[#D8C59E] px-3 py-1 text-[11px] font-bold text-bark"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    post.text && (
                      <p class="mt-2 whitespace-pre-wrap text-[13px] font-medium leading-relaxed text-bark">
                        {post.text}
                      </p>
                    )
                  )}

                  {canDelete && editingId !== post.id && (
                    <div class="mt-2 flex items-center justify-between gap-2">
                      {isAdmin && post.anonymous && post.realAuthorName ? (
                        <span class="inline-flex items-center rounded-lg border border-[#E2BE68] bg-[#FFF8DC] px-2 py-0.5 text-[10.5px] font-extrabold text-bark">
                          👑 Sent by: {post.realAuthorName}
                        </span>
                      ) : (
                        <span />
                      )}
                      <div class="flex gap-2">
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(post.id);
                              setEditDraft(post.text);
                            }}
                            class="rounded-lg border border-[#D8C59E] bg-[#FAF3E4] px-2.5 py-0.5 text-[10.5px] font-bold text-bark"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(post.id)}
                          class="rounded-lg border border-[#E2B8AE] bg-[#FFF2EE] px-2.5 py-0.5 text-[10.5px] font-bold text-[#9A2A22]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
