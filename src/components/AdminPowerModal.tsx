import { useEffect, useState } from 'preact/hooks';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  runTransaction,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../services/firebase';
import { sound } from '../audio/soundEngine';
import { hapticSuccess, hapticTap } from '../utils/haptics';
import type { LaneDoc, UserProfile } from '../types';

interface AdminPowerModalProps {
  lanes: LaneDoc[];
  onClose: () => void;
  onOpenConfessionHall: () => void;
  onOpenMuseum: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminPowerModal({
  lanes,
  onClose,
  onOpenConfessionHall,
  onOpenMuseum,
  onNotify,
}: AdminPowerModalProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editCoins, setEditCoins] = useState('50');
  const [editStreak, setEditStreak] = useState('1');
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    if (!isFirebaseConfigured || !db) return;
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(120)));
      const list = snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id }));
      setUsers(list);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not load villagers.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const selectUser = (u: UserProfile) => {
    setSelected(u);
    setEditName(u.displayName ?? '');
    setEditBio(u.bio ?? '');
    setEditTags((u.vibeTags ?? []).join(', '));
    setEditCoins(String(u.vibeCoins ?? 50));
    setEditStreak(String(u.streak ?? 1));
  };

  const handleSave = async () => {
    if (!selected || !db) return;
    setSaving(true);
    try {
      const cleanName = editName.trim().slice(0, 24) || selected.displayName;
      const cleanBio = editBio.trim().slice(0, 240);
      const cleanTags = editTags
        .split(',')
        .map((t) => t.trim().slice(0, 24))
        .filter(Boolean)
        .slice(0, 6);
      const coins = Math.max(0, Math.min(999999, parseInt(editCoins, 10) || 0));
      const streak = Math.max(1, Math.min(9999, parseInt(editStreak, 10) || 1));

      await updateDoc(doc(db, 'users', selected.uid), {
        displayName: cleanName,
        bio: cleanBio,
        vibeTags: cleanTags,
        vibeCoins: coins,
        streak,
      });

      const lane = lanes.find((l) => l.residents.some((r) => r.uid === selected.uid));
      if (lane) {
        const laneRef = doc(db, 'lanes', lane.id);
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(laneRef);
          if (!snap.exists()) return;
          const data = snap.data() as LaneDoc;
          const residents = (data.residents ?? []).map((r) =>
            r.uid === selected.uid
              ? {
                  ...r,
                  displayName: cleanName,
                  sharedTags: cleanTags.slice(0, 3),
                  bio: cleanBio,
                  streak,
                }
              : r
          );
          tx.update(laneRef, { residents });
        }).catch(() => {});
      }

      hapticSuccess();
      onNotify(`Updated ${cleanName}!`, 'success');
      setSelected(null);
      loadUsers();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update villager.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveHouse = async (u: UserProfile) => {
    if (!db) return;
    try {
      const lane = lanes.find((l) => l.residents.some((r) => r.uid === u.uid));
      if (lane) {
        const laneRef = doc(db, 'lanes', lane.id);
        await runTransaction(db, async (tx) => {
          const snap = await tx.get(laneRef);
          if (!snap.exists()) return;
          const data = snap.data() as LaneDoc;
          const residents = (data.residents ?? []).filter((r) => r.uid !== u.uid);
          tx.update(laneRef, { residents, houseCount: residents.length });
        });
      }
      await deleteDoc(doc(db, 'houses', u.uid)).catch(() => {});
      await updateDoc(doc(db, 'users', u.uid), { quizCompleted: false, laneId: '' }).catch(() => {});
      onNotify(`Removed ${u.displayName}'s house so they can re-allot.`, 'info');
      setSelected(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not remove house.', 'error');
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.displayName ?? '').toLowerCase().includes(q) ||
      (u.email ?? '').toLowerCase().includes(q) ||
      (u.laneName ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div class="absolute inset-0 z-50 flex flex-col bg-cream safe-pt">
      <div class="flex items-center justify-between border-b-2 border-[#2d2424] bg-[#4B2E1E] px-4 py-3 text-white">
        <div>
          <h2 class="text-[17px] font-black">👑 Admin Controls</h2>
          <p class="text-[11px] font-bold text-[#F5D99B]">
            Edit any villager, coins, streaks, confessions, or museum posts
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            sound.tap();
            onClose();
          }}
          class="rounded-full border-2 border-[#2d2424] bg-white px-3 py-1 text-[12px] font-extrabold text-bark"
        >
          Close ✕
        </button>
      </div>

      <div class="flex gap-2 border-b border-[#E4D3B0] bg-white px-4 py-2">
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenConfessionHall();
          }}
          class="flex-1 rounded-xl border border-[#2d2424] bg-[#FFE2F0] py-1.5 text-[11.5px] font-extrabold text-[#B01863]"
        >
          Moderate Confessions
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenMuseum();
          }}
          class="flex-1 rounded-xl border border-[#2d2424] bg-[#E8F0FA] py-1.5 text-[11.5px] font-extrabold text-[#3B5B84]"
        >
          Moderate Museum
        </button>
      </div>

      <div class="scroll-y flex-1 space-y-3 px-4 pb-8 pt-3">
        {selected ? (
          <div class="space-y-3 rounded-2xl border-2 border-[#2d2424] bg-white p-4">
            <div class="flex items-center justify-between">
              <h3 class="text-[15px] font-black text-bark">Editing {selected.displayName}</h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                class="text-[11.5px] font-bold text-bark-soft"
              >
                ← Back
              </button>
            </div>

            <div>
              <label class="text-[10.5px] font-extrabold uppercase text-bark-soft">Display Name</label>
              <input
                type="text"
                maxLength={24}
                value={editName}
                onInput={(e) => setEditName((e.target as HTMLInputElement).value)}
                class="mt-1 w-full rounded-lg border border-[#D8C5A0] px-2.5 py-1.5 text-[12.5px] font-bold text-bark"
              />
            </div>

            <div>
              <label class="text-[10.5px] font-extrabold uppercase text-bark-soft">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={editTags}
                onInput={(e) => setEditTags((e.target as HTMLInputElement).value)}
                class="mt-1 w-full rounded-lg border border-[#D8C5A0] px-2.5 py-1.5 text-[12px] text-bark"
              />
            </div>

            <div>
              <label class="text-[10.5px] font-extrabold uppercase text-bark-soft">Bio</label>
              <textarea
                rows={2}
                maxLength={240}
                value={editBio}
                onInput={(e) => setEditBio((e.target as HTMLTextAreaElement).value)}
                class="mt-1 w-full rounded-lg border border-[#D8C5A0] p-2 text-[12px] text-bark"
              />
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="text-[10.5px] font-extrabold uppercase text-bark-soft">Village Coins</label>
                <input
                  type="number"
                  value={editCoins}
                  onInput={(e) => setEditCoins((e.target as HTMLInputElement).value)}
                  class="mt-1 w-full rounded-lg border border-[#D8C5A0] px-2.5 py-1.5 text-[12.5px] font-bold text-bark"
                />
              </div>
              <div>
                <label class="text-[10.5px] font-extrabold uppercase text-bark-soft">Streak Days</label>
                <input
                  type="number"
                  value={editStreak}
                  onInput={(e) => setEditStreak((e.target as HTMLInputElement).value)}
                  class="mt-1 w-full rounded-lg border border-[#D8C5A0] px-2.5 py-1.5 text-[12.5px] font-bold text-bark"
                />
              </div>
            </div>

            <div class="flex gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                class="btn-golden flex-1 rounded-xl py-2 text-[12.5px] font-extrabold text-white"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => handleRemoveHouse(selected)}
                class="rounded-xl border border-[#E2B8AE] bg-[#FFF2EE] px-3 py-2 text-[11.5px] font-extrabold text-[#9A2A22]"
              >
                Reset House
              </button>
            </div>
          </div>
        ) : (
          <>
            <input
              type="text"
              value={search}
              onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
              placeholder="Search villager by name, email, or lane..."
              class="w-full rounded-xl border border-[#D8C5A0] bg-white px-3 py-2 text-[12.5px] font-medium text-bark outline-none"
            />
            {loading ? (
              <p class="py-6 text-center text-[12.5px] font-bold text-bark-soft">Loading villagers...</p>
            ) : filtered.length === 0 ? (
              <p class="py-6 text-center text-[12.5px] font-bold text-bark-soft">No villagers found.</p>
            ) : (
              filtered.map((u) => (
                <div
                  key={u.uid}
                  class="flex items-center justify-between rounded-2xl border border-[#E2D4BC] bg-white p-3"
                >
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-[13.5px] font-extrabold text-bark">{u.displayName}</p>
                    <p class="truncate text-[11px] font-semibold text-bark-soft">
                      {u.laneName || 'Unplaced'} • {u.vibeCoins ?? 0} coins • {u.streak ?? 1}d streak
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap();
                      selectUser(u);
                    }}
                    class="rounded-xl border border-[#C99B3B] bg-[#FFE8A3] px-3 py-1.5 text-[11.5px] font-extrabold text-bark"
                  >
                    Edit
                  </button>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}
