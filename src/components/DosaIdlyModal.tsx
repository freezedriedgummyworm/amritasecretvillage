import { useEffect, useState } from 'preact/hooks';
import { compressArtworkFile } from '../services/museum';
import {
  createFoodPost,
  deleteFoodPost,
  subscribeFoodPosts,
  toggleFoodLike,
  type FoodPostDoc,
} from '../services/foodPics';
import { timeAgo } from '../data/admin';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { UserProfile } from '../types';

interface DosaIdlyModalProps {
  user: UserProfile;
  isAdmin: boolean;
  onClose: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

const MEAL_TAGS = ['Dosa / Idly', 'Hostel Mess', 'Canteen', 'Midnight Maggi', 'Chai & Snacks'];

export function DosaIdlyModal({
  user,
  isAdmin,
  onClose,
  onNotify,
}: DosaIdlyModalProps) {
  const [tab, setTab] = useState<'feed' | 'upload'>('feed');
  const [posts, setPosts] = useState<FoodPostDoc[]>([]);
  const [mealTag, setMealTag] = useState('Dosa / Idly');
  const [caption, setCaption] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return subscribeFoodPosts(setPosts, (err) => onNotify(err.message, 'error'));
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
    if (!imageDataUrl) return;
    setSubmitting(true);
    try {
      await createFoodPost({
        uid: user.uid,
        authorName: user.displayName,
        mealTag,
        caption,
        imageDataUrl,
      });
      setCaption('');
      setImageDataUrl(undefined);
      hapticSuccess();
      sound.pop();
      onNotify('Food pic posted anonymously!', 'success');
      setTab('feed');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not post food pic.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (postId: string) => {
    sound.tap();
    try {
      await deleteFoodPost(postId);
      onNotify('Food pic removed.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete.', 'error');
    }
  };

  return (
    <div class="absolute inset-0 z-40 flex flex-col bg-[#FDF6E3] safe-pt">
      {/* Header */}
      <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#E0633C] px-4 py-3 text-white">
        <div>
          <h2 class="text-[17px] font-black tracking-tight">🍽️ Good Food</h2>
          <p class="text-[11px] font-bold text-[#FFEAD8]">
            Post pics of what you&apos;re eating — 100% anonymous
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
              ? 'border-[#2d2424] bg-[#E0633C] text-white'
              : 'border-[#D8C59E] bg-[#FDF6E3] text-bark'
          }`}
        >
          Food Feed ({posts.length})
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
              ? 'border-[#2d2424] bg-[#E0633C] text-white'
              : 'border-[#D8C59E] bg-[#FDF6E3] text-bark'
          }`}
        >
          + Post Food Pic
        </button>
      </div>

      {/* Body */}
      <div class="scroll-y flex-1 space-y-3.5 px-4 pb-8 pt-3">
        {tab === 'upload' ? (
          <form onSubmit={handleSubmit} class="space-y-3 rounded-2xl border-2 border-[#2d2424] bg-white p-4 shadow-sm">
            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#E0633C]">
                Meal Tag
              </label>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                {MEAL_TAGS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMealTag(t)}
                    class={`rounded-full border px-2.5 py-1 text-[11px] font-extrabold ${
                      mealTag === t
                        ? 'border-[#2d2424] bg-[#E0633C] text-white'
                        : 'border-[#D8C59E] bg-[#FDF6E3] text-bark'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#E0633C]">
                Food Photo
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                class="mt-1.5 block w-full text-[12px] font-semibold text-bark file:mr-3 file:rounded-lg file:border file:border-[#2d2424] file:bg-[#FFF0E8] file:px-3 file:py-1.5 file:text-[11.5px] file:font-extrabold file:text-bark"
              />
              {compressing && <p class="mt-1 text-[11px] font-bold text-[#E0633C]">Optimizing photo...</p>}
              {imageDataUrl && (
                <div class="mt-2 overflow-hidden rounded-xl border border-[#D8C59E] bg-[#FAFBFD]">
                  <img src={imageDataUrl} alt="Food preview" class="max-h-56 w-full object-contain" />
                </div>
              )}
            </div>

            <div>
              <label class="text-[11px] font-extrabold uppercase tracking-wider text-[#E0633C]">
                Caption (optional)
              </label>
              <input
                type="text"
                maxLength={240}
                value={caption}
                onInput={(e) => setCaption((e.target as HTMLInputElement).value)}
                placeholder="Rate it or share what you're eating..."
                class="mt-1 w-full rounded-xl border border-[#D8C59E] bg-[#FFFDF8] px-3 py-2 text-[12.5px] font-medium text-bark outline-none focus:border-[#E0633C]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || compressing || !imageDataUrl}
              class="w-full rounded-xl border-2 border-[#2d2424] bg-[#E0633C] py-2.5 text-[13.5px] font-black text-white shadow-sm active:scale-95 disabled:opacity-50"
            >
              {submitting ? 'Posting...' : 'Post Anonymously'}
            </button>
          </form>
        ) : posts.length === 0 ? (
          <div class="rounded-2xl border-2 border-dashed border-[#BFA882] bg-white p-6 text-center">
            <p class="text-[14px] font-extrabold text-bark">No food pics yet</p>
            <p class="mt-1 text-[12px] text-bark-soft">
              Snap a pic of your dosa, idly, mess plate, or midnight snack anonymously!
            </p>
          </div>
        ) : (
          posts.map((post) => {
            const liked = (post.likes ?? []).includes(user.uid);
            const canDelete = isAdmin || post.uid === user.uid;
            return (
              <div key={post.id} class="overflow-hidden rounded-2xl border-2 border-[#2d2424] bg-white shadow-sm">
                <div class="border-b border-[#E6DBC6] bg-[#FAFBFD]">
                  <img
                    src={post.imageDataUrl}
                    alt={post.caption || post.mealTag}
                    class="max-h-72 w-full object-contain"
                    loading="lazy"
                  />
                </div>

                <div class="p-3.5">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span class="flex h-7 w-7 items-center justify-center rounded-full border border-[#2d2424] bg-[#FFE8D6] text-[14px]">
                        🍽️
                      </span>
                      <div>
                        <p class="text-[12px] font-extrabold text-bark">Anonymous Foodie</p>
                        <p class="text-[10px] font-semibold text-bark-soft">
                          {post.mealTag} • {timeAgo(post.createdAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        sound.pop();
                        hapticTap();
                        toggleFoodLike(post.id, user.uid, liked);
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

                  {post.caption && (
                    <p class="mt-2 text-[13px] font-medium text-bark">{post.caption}</p>
                  )}

                  {isAdmin && post.authorName && (
                    <div class="mt-1.5 inline-flex items-center rounded-lg border border-[#E2BE68] bg-[#FFF8DC] px-2 py-0.5 text-[10.5px] font-extrabold text-bark">
                      👑 Sent by: {post.authorName}
                    </div>
                  )}

                  {canDelete && (
                    <div class="mt-2 flex justify-end">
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
