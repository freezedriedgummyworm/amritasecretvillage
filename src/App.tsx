import { useEffect, useState } from 'preact/hooks';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { FruitPickerScreen } from './screens/FruitPickerScreen';
import { McqScreen } from './screens/McqScreen';
import { VillageShell } from './screens/VillageShell';
import { PostboxScreen } from './screens/PostboxScreen';
import { AdminInboxScreen } from './screens/AdminInboxScreen';
import { DirectChatScreen } from './screens/DirectChatScreen';
import { ChatGateSheet } from './components/ChatGateSheet';
import { Toast } from './components/Toast';
import { signInWithCampusGoogle, signOutVillage } from './services/auth';
import { claimFruitComboAtomic, fetchClaimsMap } from './services/avatars';
import { bindForegroundPushListeners } from './services/notifications';
import {
  fetchAdminProfile,
  publishAdminProfile,
  subscribeUnreadCount,
} from './services/admin';
import { canDirectChat, fetchStreak } from './services/chat';
import {
  acceptFriendRequest,
  declineFriendRequest,
  loadSentRequests,
  sendFriendRequest,
} from './services/friends';
import { demoBumpStreak, runDailyCheckIn } from './services/streak';
import {
  loadLocalClaims,
  loadLocalLanes,
  loadLocalUser,
  saveLocalLanes,
  saveLocalUser,
} from './services/storage';
import { DEMO_ADMIN_PROFILE, isAdminUser } from './data/admin';
import { buildSharedTags, createSeedLanes, pickBestOrNewLane } from './data/questions';
import type {
  AdminPublicProfile,
  AvatarClaim,
  DropItemId,
  FruitId,
  LaneDoc,
  McqAnswers,
  ScreenId,
  UserProfile,
  VillagerPreview,
} from './types';

type VillageOverlay =
  | null
  | { kind: 'postbox'; tab?: 'chat' | 'letter' | 'cork' | 'notice' }
  | { kind: 'adminInbox' }
  | { kind: 'dm'; neighbour: VillagerPreview }
  | { kind: 'gate'; neighbour: VillagerPreview; theirStreak: number };

export function App() {
  const [user, setUser] = useState<UserProfile | null>(() => loadLocalUser());
  const [claims, setClaims] = useState<Record<string, AvatarClaim>>(() => loadLocalClaims());
  const [lanes, setLanes] = useState<LaneDoc[]>(() => {
    const loaded = loadLocalLanes();
    // Auto-upgrade earlier 3-lane demo caches to the expanded 7-lane village
    if (loaded.length < 7) {
      const fresh = createSeedLanes();
      saveLocalLanes(fresh);
      return fresh;
    }
    return loaded;
  });
  const [sentFriendUids, setSentFriendUids] = useState<string[]>(() => loadSentRequests());
  const [adminProfile, setAdminProfile] = useState<AdminPublicProfile>(DEMO_ADMIN_PROFILE);
  const [unreadCount, setUnreadCount] = useState(0);
  const [overlay, setOverlay] = useState<VillageOverlay>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'success' | 'error' } | null>(null);

  const [screen, setScreen] = useState<ScreenId>(() => {
    const u = loadLocalUser();
    if (!u) return 'welcome';
    if (!u.avatar) return 'picker';
    if (!u.laneId) return 'mcq';
    return 'village';
  });

  const admin = isAdminUser(user);

  const showToast = (msg: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ msg, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3200);
  };

  useEffect(() => {
    fetchClaimsMap().then(setClaims).catch(() => {});
    fetchAdminProfile().then(setAdminProfile).catch(() => {});
    const unbind = bindForegroundPushListeners((title, body) => {
      showToast(`${title}: ${body}`, 'info');
    });
    return unbind;
  }, []);

  useEffect(() => {
    if (screen !== 'village' || !user) return;
    runDailyCheckIn(user).then((res) => {
      if (res.changed) {
        setUser(res.user);
        showToast(`🔥 Day ${res.user.streak} streak! +10 Vibe Coins`, 'success');
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useEffect(() => {
    if (!admin || !user) {
      setUnreadCount(0);
      return;
    }
    publishAdminProfile(user).catch(() => {});
    if (user.avatar) {
      setAdminProfile({
        uid: user.uid,
        realName: user.displayName,
        fruitId: user.avatar.fruitId,
        paletteId: user.avatar.paletteId,
      });
    }
    return subscribeUnreadCount(setUnreadCount);
  }, [admin, user?.uid, user?.avatar?.fruitId, user?.avatar?.paletteId]);

  const handleStartAuth = async () => {
    try {
      const signedIn = await signInWithCampusGoogle();
      setUser(signedIn);
      if (signedIn.avatar && signedIn.laneId) setScreen('village');
      else if (signedIn.avatar) setScreen('mcq');
      else setScreen('picker');
      showToast(
        signedIn.isDemo
          ? 'Signed in (Demo Mode) — pick your 1-of-1 fruit!'
          : `Welcome, ${signedIn.displayName}!`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-in cancelled.', 'error');
    }
  };

  const handleConfirmAvatar = async (
    fruitId: FruitId,
    paletteId: string
  ): Promise<{ ok: boolean; reason?: string }> => {
    if (!user) return { ok: false, reason: 'Please sign in first.' };
    const result = await claimFruitComboAtomic(user, fruitId, paletteId);
    if (!result.ok || !result.claim || !result.user) {
      return { ok: false, reason: result.reason };
    }
    setUser(result.user);
    setClaims((prev) => ({ ...prev, [result.claim!.comboId]: result.claim! }));
    showToast(`Claimed ${result.claim.displayName}!`, 'success');
    setScreen('mcq');
    return { ok: true };
  };

  const handleMcqComplete = (answers: McqAnswers) => {
    if (!user || !user.avatar) return;
    const sharedTags = buildSharedTags(answers);
    // Remove user from previous lane if retaking via Bi-Weekly Vibe Shift
    const cleanedLanes = lanes.map((l) => {
      const kept = l.residents.filter((r) => r.uid !== user.uid);
      return kept.length === l.residents.length
        ? l
        : { ...l, residents: kept, houseCount: kept.length };
    });

    const placement = pickBestOrNewLane(cleanedLanes, answers, {
      uid: user.uid,
      fruitId: user.avatar.fruitId,
      paletteId: user.avatar.paletteId,
      displayName: user.avatar.label,
      sharedTags,
      houseIndex: 0,
      lawnItems: ['chai'],
    });

    const assigned = placement.lane.residents.find((r) => r.uid === user.uid);
    const nextUser: UserProfile = {
      ...user,
      mcqAnswers: answers,
      laneId: placement.lane.id,
      laneName: placement.lane.name,
      houseIndex: assigned?.houseIndex ?? 0,
      lastActiveAt: Date.now(),
    };

    setLanes(placement.updatedLanes);
    saveLocalLanes(placement.updatedLanes);
    setUser(nextUser);
    saveLocalUser(nextUser);
    setScreen('village');
    showToast(`🏡 Welcome to ${placement.lane.name}!`, 'success');
  };

  const updateActiveLane = (fn: (lane: LaneDoc) => LaneDoc) => {
    if (!user?.laneId) return;
    setLanes((prev) => {
      const next = prev.map((l) => (l.id === user.laneId ? fn(l) : l));
      saveLocalLanes(next);
      return next;
    });
  };

  const handleEarnCoins = (amount: number) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, vibeCoins: prev.vibeCoins + amount };
      saveLocalUser(next);
      return next;
    });
  };

  const handleImposterResult = (isImposter: boolean) => {
    handleEarnCoins(10);
    if (!user) return;
    updateActiveLane((l) => ({
      ...l,
      residents: l.residents.map((r) =>
        r.uid === user.uid ? { ...r, isImposter } : r
      ),
    }));
  };

  const handlePradhanElected = (pradhanUid: string) => {
    updateActiveLane((l) => ({
      ...l,
      residents: l.residents.map((r) => ({ ...r, isPradhan: r.uid === pradhanUid })),
    }));
  };

  const handleLawnDropSent = (toUid: string, item: DropItemId) => {
    updateActiveLane((l) => ({
      ...l,
      residents: l.residents.map((r) =>
        r.uid === toUid
          ? { ...r, lawnItems: [item, ...(r.lawnItems ?? [])].slice(0, 3) }
          : r
      ),
    }));
  };

  const handleOpenPostbox = () => {
    if (admin) setOverlay({ kind: 'adminInbox' });
    else setOverlay({ kind: 'postbox', tab: 'chat' });
  };

  const handleOpenNeighbour = async (neighbour: VillagerPreview) => {
    if (!user) return;
    if (neighbour.uid === user.uid) {
      showToast(`Your house in ${user.laneName ?? 'the village'}! 🏡`, 'info');
      return;
    }
    if (neighbour.uid === adminProfile.uid) {
      setOverlay({ kind: 'postbox', tab: 'chat' });
      return;
    }
    const theirStreak = neighbour.streak ?? (await fetchStreak(neighbour.uid));
    if (canDirectChat(user.streak, theirStreak)) {
      setOverlay({ kind: 'dm', neighbour });
    } else {
      setOverlay({ kind: 'gate', neighbour, theirStreak });
    }
  };

  const handleSendFriendRequest = async (targetUid: string, targetLabel: string) => {
    if (!user) return;
    const res = await sendFriendRequest(user, targetUid);
    setSentFriendUids(res.sentUids);
    if (res.ok) showToast(`Friend request sent to ${targetLabel}! 💌`, 'success');
    else showToast('Already friends or request already sent.', 'info');
  };

  const handleAcceptFriendRequest = async (fromUid: string) => {
    if (!user) return;
    const next = await acceptFriendRequest(user, fromUid);
    setUser(next);
    showToast('Friend request accepted! 🤝', 'success');
  };

  const handleDeclineFriendRequest = async (fromUid: string) => {
    if (!user) return;
    const next = await declineFriendRequest(user, fromUid);
    setUser(next);
    showToast('Friend request declined.', 'info');
  };

  const handleDemoBumpStreak = (days: number) => {
    if (!user) return;
    const next = demoBumpStreak(user, days);
    setUser(next);
    if (user.streak < 10 && next.streak >= 10) {
      showToast('🔓 10-day streak reached! Direct chat unlocked!', 'success');
    } else {
      showToast(`Streak: Day ${next.streak}`, 'info');
    }
  };

  const handleDemoToggleAdmin = () => {
    if (!user) return;
    const nextRole = admin ? 'player' : 'admin';
    const next: UserProfile = {
      ...user,
      role: nextRole,
      displayName: nextRole === 'admin' ? DEMO_ADMIN_PROFILE.realName : 'Campus Explorer',
    };
    setUser(next);
    saveLocalUser(next);
    setOverlay(null);
    showToast(
      nextRole === 'admin' ? 'Switched to DA ADMIN view 👑' : 'Switched to Player view',
      'info'
    );
  };

  const handleResetDemo = async () => {
    await signOutVillage();
    setUser(null);
    setOverlay(null);
    setScreen('welcome');
  };

  const activeLane = lanes.find((l) => l.id === user?.laneId) ?? lanes[0];

  return (
    <div class="relative mx-auto h-full w-full max-w-[460px] overflow-hidden bg-cream shadow-2xl">
      <Toast message={toast?.msg ?? null} tone={toast?.tone} />

      {screen === 'welcome' && <WelcomeScreen onStartAuth={handleStartAuth} />}

      {screen === 'picker' && (
        <FruitPickerScreen
          claims={claims}
          onBack={() => setScreen('welcome')}
          onConfirm={handleConfirmAvatar}
        />
      )}

      {screen === 'mcq' && user?.avatar && (
        <McqScreen
          fruitId={user.avatar.fruitId}
          paletteId={user.avatar.paletteId}
          avatarLabel={user.avatar.label}
          onComplete={handleMcqComplete}
        />
      )}

      {screen === 'village' && user && activeLane && (
        <VillageShell
          user={user}
          lanes={lanes}
          activeLane={activeLane}
          isAdmin={admin}
          adminProfile={adminProfile}
          unreadCount={unreadCount}
          sentFriendUids={sentFriendUids}
          onOpenPostbox={handleOpenPostbox}
          onOpenNeighbour={handleOpenNeighbour}
          onSendFriendRequest={handleSendFriendRequest}
          onAcceptFriendRequest={handleAcceptFriendRequest}
          onDeclineFriendRequest={handleDeclineFriendRequest}
          onUserUpdate={setUser}
          onEarnCoins={handleEarnCoins}
          onImposterResult={handleImposterResult}
          onPradhanElected={handlePradhanElected}
          onLawnDropSent={handleLawnDropSent}
          onStartVibeShift={() => setScreen('mcq')}
          onNotify={showToast}
          onResetDemo={handleResetDemo}
          onDemoBumpStreak={handleDemoBumpStreak}
          onDemoToggleAdmin={handleDemoToggleAdmin}
        />
      )}

      {overlay?.kind === 'postbox' && user && (
        <PostboxScreen
          user={user}
          adminProfile={adminProfile}
          initialTab={overlay.tab}
          onClose={() => setOverlay(null)}
          onNotify={showToast}
        />
      )}

      {overlay?.kind === 'adminInbox' && admin && (
        <AdminInboxScreen
          adminProfile={adminProfile}
          unreadCount={unreadCount}
          onClose={() => setOverlay(null)}
          onNotify={showToast}
        />
      )}

      {overlay?.kind === 'dm' && user && (
        <DirectChatScreen
          user={user}
          neighbour={overlay.neighbour}
          onClose={() => setOverlay(null)}
          onNotify={showToast}
        />
      )}

      {overlay?.kind === 'gate' && user && (
        <ChatGateSheet
          neighbour={overlay.neighbour}
          myStreak={user.streak}
          theirStreak={overlay.theirStreak}
          onClose={() => setOverlay(null)}
          onOpenAdminChat={() => setOverlay({ kind: 'postbox', tab: 'chat' })}
        />
      )}
    </div>
  );
}
