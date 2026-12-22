import { useEffect, useState } from 'preact/hooks';
import { FruitAvatar } from '../svg/FruitAvatar';
import {
  compressArtworkFile,
  createMuseumPost,
  deleteMuseumPost,
  subscribeMuseumPosts,
  toggleMuseumLike,
  updateMuseumPost,
} from '../services/museum';
import { timeAgo } from '../data/admin';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { LaneDoc, MuseumPostDoc, UserProfile, VillagerPreview } from '../types';

interface MuseumModalProps {
  user: UserProfile;
  lanes: LaneDoc[];
  isAdmin: boolean;
  onClose: () => void;
  onOpenArtistProfile: (resident: VillagerPreview, laneName: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function MuseumModal({
  user,
  lanes,
  isAdmin,
  onClose,
  onOpenArtistProfile,
  onNotify,
}: MuseumModalProps) {
  const [tab, setTab] = useState<'gallery' | 'upload'>('gallery');
  const [posts, setPosts] = useState<MuseumPostDoc[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  useEffect(() => {
    const unsub = subscribeMuseumPosts(
      setPosts,
      (err) => onNotify(err.message, 'error')
    );
    return unsub;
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
      await createMuseumPost({
        uid: user.uid,
        authorName: user.displayName,
        fruitId: user.avatar.fruitId,
        paletteId: user.avatar.paletteId,
        title,
        description,
        imageDataUrl,
      });
      setTitle('');
      setDescription('');
      setImageDataUrl(undefined);
      hapticSuccess();
      sound.pop();
      onNotify('Added to the Village Museum!', 'success');
      setTab('gallery');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not publish artwork.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (postId: string) => {
    try {
      await updateMuseumPost(postId, { title: editTitle, description: editDesc });
      setEditingId(null);
      onNotify('Museum post updated.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not update.', 'error');
    }
  };

  const handleDelete = async (postId: string) => {
    sound.tap();
    try {
      await deleteMuseumPost(postId);
      onNotify('Removed from Museum.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete.', 'error');
    }
  };

  return (
    <div class="absolute inset-0 z-40 flex flex-col bg-[#F5F7FA] safe-pt">
      {/* Museum Header */}
      <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#3B5B84] px-4 py-3 text-white">
        <div>
          <h2 class="text-[17px] font-black tracking-tight">Village Museum</h2>
          <p class="text-[11px] font-bold text-[#DCE8F8]">
            Community artworks, photos &amp; creative posts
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
      <div class="flex gap-2 border-b border-[#D6E0EC] bg-white px-4 py-2.5">
        <button
          type="button"
          onClick={() => {
            sound.tap();
            hapticTap();
            setTab('gallery');
          }}
          class={`flex-1 rounded-xl border-2 py-2 text-[12.5px] font-extrabold transition ${
            tab === 'gallery'
              ? 'border-[#2d2424] bg-[#3B5B84] text-white'
              : 'border-[#D6E0EC] bg-[#F5F8FC] text-bark'
          }`}
        >
          Gallery ({posts.length})
        </button>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            hapticTap();
            setTab('upload');
          }}
          class={`flex-1 rounded-xl border-2 py-2 text-[12.5px] font-extrabold transition ${
            tab === 'upload'
              ? 'border-[#2d2424] bg-[#3B5B84] text-white'
              : 'border-[#D6E0EC] bg-[#F5F8FC] text-bark'
          }`}
        >
          + Upload Artwork / Post
        </button>
      </div>

      {/* Body */}
      <div class="scroll-y flex-1 space-y-3.5 px-4 pb-8 pt-3">
        {tab === 'upload' ? (
          <form onSubmit={handleSubmit} class="space-y-3 rounded-2xl border-2 border-[#2d2424] bg-white p-4 shadow-sm">
            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#3B5B84]">
                Artwork / Photo (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                class="mt-1.5 block w-full text-[12px] font-semibold text-bark file:mr-3 file:rounded-lg file:border file:border-[#2d2424] file:bg-[#EEF4FC] file:px-3 file:py-1.5 file:text-[11.5px] file:font-extrabold file:text-bark"
              />
              {compressing && <p class="mt-1 text-[11px] font-bold text-[#3B5B84]">Optimizing image...</p>}
              {imageDataUrl && (
                <div class="mt-2 overflow-hidden rounded-xl border border-[#D6E0EC] bg-[#FAFBFD]">
                  <img src={imageDataUrl} alt="Preview" class="max-h-56 w-full object-contain" />
                </div>
              )}
            </div>

            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#3B5B84]">
                Title
              </label>
              <input
                type="text"
                maxLength={80}
                value={title}
                onInput={(e) => setTitle((e.target as HTMLInputElement).value)}
                placeholder="Name your artwork or post"
                class="mt-1 w-full rounded-xl border border-[#CBD8E8] bg-[#FAFBFD] px-3 py-2 text-[13px] font-bold text-bark outline-none focus:border-[#3B5B84]"
              />
            </div>

            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#3B5B84]">
                Description / Story
              </label>
              <textarea
                rows={4}
                maxLength={500}
                value={description}
                onInput={(e) => setDescription((e.target as HTMLTextAreaElement).value)}
                placeholder="Tell everyone the story or inspiration behind this..."
                class="mt-1 w-full resize-none rounded-xl border border-[#CBD8E8] bg-[#FAFBFD] p-3 text-[12.5px] font-medium text-bark outline-none focus:border-[#3B5B84]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || compressing || !title.trim()}
              class="w-full rounded-xl border-2 border-[#2d2424] bg-[#3B5B84] py-2.5 text-[13.5px] font-black text-white shadow-sm active:scale-95 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish to Museum'}
            </button>
          </form>
        ) : posts.length === 0 ? (
          <div class="rounded-2xl border-2 border-dashed border-[#B8CBE0] bg-white p-6 text-center">
            <p class="text-[14px] font-extrabold text-bark">The Museum gallery is empty</p>
            <p class="mt-1 text-[12px] text-bark-soft">
              Upload your drawings, photography, or creative posts for everyone to admire!
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const liked = (post.likes ?? []).includes(user.uid);
            const canEditOrDelete = isAdmin || post.uid === user.uid;
            return (
              <div key={post.id} class="overflow-hidden rounded-2xl border-2 border-[#2d2424] bg-white shadow-sm">
                {post.imageDataUrl && (
                  <div class="border-b border-[#E3EAF2] bg-[#FAFBFD]">
                    <img
                      src={post.imageDataUrl}
                      alt={post.title}
                      class="max-h-72 w-full object-contain"
                      loading="lazy"
                    />
                  </div>
                )}

                <div class="p-3.5">
                  <div class="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.tap();
                        hapticTap();
                        let foundResident: VillagerPreview | null = null;
                        let foundLane = 'Residential Zone';
                        for (const l of lanes) {
                          const match = l.residents.find((r) => r.uid === post.uid);
                          if (match) {
                            foundResident = match;
                            foundLane = l.name;
                            break;
                          }
                        }
                        if (!foundResident) {
                          foundResident = {
                            uid: post.uid,
                            fruitId: post.fruitId,
                            paletteId: post.paletteId,
                            displayName: post.authorName,
                            sharedTags: ['Village Artist'],
                            houseIndex: 0,
                          };
                        }
                        onOpenArtistProfile(foundResident, foundLane);
                      }}
                      class="flex items-center gap-2 rounded-xl px-1 py-0.5 text-left transition hover:bg-[#F5F8FC] active:scale-95"
                    >
                      <FruitAvatar fruitId={post.fruitId} paletteId={post.paletteId} size={28} />
                      <div>
                        <p class="text-[12px] font-extrabold text-[#2B4E9A] underline decoration-[#CBD8E8]">
                          {post.authorName}
                        </p>
                        <p class="text-[10px] font-semibold text-bark-soft">{timeAgo(post.createdAt)}</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sound.pop();
                        hapticTap();
                        toggleMuseumLike(post.id, user.uid, liked);
                      }}
                      class={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                        liked
                          ? 'border-[#2d2424] bg-[#FFE2EC] text-[#C81E5A]'
                          : 'border-[#D6E0EC] bg-[#F5F8FC] text-bark'
                      }`}
                    >
                      ♥ {(post.likes ?? []).length}
                    </button>
                  </div>

                  {editingId === post.id ? (
                    <div class="mt-2.5 space-y-2">
                      <input
                        type="text"
                        maxLength={80}
                        value={editTitle}
                        onInput={(e) => setEditTitle((e.target as HTMLInputElement).value)}
                        class="w-full rounded-lg border border-[#CBD8E8] px-2.5 py-1.5 text-[13px] font-bold text-bark"
                      />
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={editDesc}
                        onInput={(e) => setEditDesc((e.target as HTMLTextAreaElement).value)}
                        class="w-full rounded-lg border border-[#CBD8E8] p-2 text-[12px] text-bark"
                      />
                      <div class="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(post.id)}
                          class="rounded-lg bg-[#3B5B84] px-3 py-1 text-[11px] font-extrabold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          class="rounded-lg border border-[#D8C5A0] px-3 py-1 text-[11px] font-bold text-bark"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h3 class="mt-2 text-[15px] font-black text-bark">{post.title}</h3>
                      {post.description && (
                        <p class="mt-1 whitespace-pre-wrap text-[12.5px] font-medium leading-relaxed text-bark-soft">
                          {post.description}
                        </p>
                      )}
                    </>
                  )}

                  {canEditOrDelete && editingId !== post.id && (
                    <div class="mt-2.5 flex justify-end gap-2">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(post.id);
                            setEditTitle(post.title);
                            setEditDesc(post.description);
                          }}
                          class="rounded-lg border border-[#D8C5A0] bg-[#FAF3E4] px-2.5 py-0.5 text-[10.5px] font-bold text-bark"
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
