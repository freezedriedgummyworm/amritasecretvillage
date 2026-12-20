import { useEffect, useState } from 'preact/hooks';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { FruitPickerScreen } from './screens/FruitPickerScreen';
import { McqScreen } from './screens/McqScreen';
import { ColonyRevealScreen } from './screens/ColonyRevealScreen';
import { VillageShell } from './screens/VillageShell';
import { PostboxScreen } from './screens/PostboxScreen';
import { AdminInboxScreen } from './screens/AdminInboxScreen';
import { DirectChatScreen } from './screens/DirectChatScreen';
import { ChatGateSheet } from './components/ChatGateSheet';
import { Toast } from './components/Toast';
import {
  saveQuizCompletion,
  signInWithCampusGoogle,
  signOutVillage,
  subscribeAuthSession,
} from './services/auth';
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

function resolveScreenForUser(u: UserProfile | null): ScreenId {
  if (!u) return 'welcome';
  if (!u.avatar) return 'picker';
  if (u.quizCompleted !== true || !u.laneId) return 'mcq';
  return 'village';
}

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [claims, setClaims] = useState<Record<string, AvatarClaim>>(() => loadLocalClaims());
  const [lanes, setLanes] = useState<LaneDoc[]>(() => {
    const loaded = loadLocalLanes();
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
  const [screen, setScreen] = useState<ScreenId>('welcome');
  const [revealTags, setRevealTags] = useState<string[]>([]);
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'success' | 'error' } | null>(null);

  const admin = isAdminUser(user);

  const showToast = (msg: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ msg, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3200);
  };

  // Strict Firebase Auth session restoration via onAuthStateChanged
  useEffect(() => {
    const unsub = subscribeAuthSession((profile, err) => {
      setUser(profile);
      setAuthError(err ?? null);
      setScreen((curr) => (curr === 'reveal' && profile ? 'reveal' : resolveScreenForUser(profile)));
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchClaimsMap().then(setClaims).catch(() => {});
    fetchAdminProfile().then(setAdminProfile).catch(() => {});
    const unbind = bindForegroundPushListeners((title, body) => {
      showToast(`${title}: ${body}`, 'info');
    });
    return unbind;
  }, [user?.uid]);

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
    setAuthError(null);
    try {
      const signedIn = await signInWithCampusGoogle();
      if (!signedIn) return; // Native redirect in progress
      setUser(signedIn);
      setScreen(resolveScreenForUser(signedIn));
      showToast(`Welcome, ${signedIn.displayName}!`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In cancelled. Please try again.';
      setAuthError(msg);
      showToast(msg, 'error');
      throw err;
    }
  };

  const handleConfirmAvatar = async (
    fruitId: FruitId,
    paletteId: string
  ): Promise<{ ok: boolean; reason?: string }> => {
    if (!user) return { ok: false, reason: 'Please sign in with Google first.' };
    const result = await claimFruitComboAtomic(user, fruitId, paletteId);
    if (!result.ok || !result.claim || !result.user) {
      return { ok: false, reason: result.reason };
    }
    setUser(result.user);
    setClaims((prev) => ({ ...prev, [result.claim!.comboId]: result.claim! }));
    showToast(`Claimed ${result.claim.displayName}!`, 'success');
    setScreen(result.user.quizCompleted ? 'village' : 'mcq');
    return { ok: true };
  };

  const handleMcqComplete = async (answers: McqAnswers) => {
    if (!user || !user.avatar) return;
    const sharedTags = buildSharedTags(answers);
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
      sharedTags: sharedTags.slice(0, 3),
      houseIndex: 0,
      lawnItems: ['chai'],
    });

    const assigned = placement.lane.residents.find((r) => r.uid === user.uid);
    const nextUser = await saveQuizCompletion(
      user,
      answers,
      placement.lane.id,
      placement.lane.name,
      assigned?.houseIndex ?? 0,
      sharedTags
    );

    setLanes(placement.updatedLanes);
    saveLocalLanes(placement.updatedLanes);
    setUser(nextUser);
    setRevealTags(sharedTags);
    setScreen('reveal');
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

  const handleSignOut = async () => {
    await signOutVillage();
    setUser(null);
    setOverlay(null);
    setScreen('welcome');
  };

  const activeLane = lanes.find((l) => l.id === user?.laneId) ?? lanes[0];

  if (!authReady) {
    return (
      <div class="relative mx-auto flex h-full w-full max-w-[460px] items-center justify-center bg-cream text-bark shadow-2xl">
        <div class="parchment-note rounded-2xl px-6 py-4 text-center">
          <p class="text-[14px] font-extrabold text-bark">Opening Amrita&apos;s Secret Village…</p>
        </div>
      </div>
    );
  }

  return (
    <div class="relative mx-auto h-full w-full max-w-[460px] overflow-hidden bg-cream shadow-2xl">
      <Toast message={toast?.msg ?? null} tone={toast?.tone} />

      {screen === 'welcome' && (
        <WelcomeScreen authError={authError} onStartAuth={handleStartAuth} />
      )}

      {screen === 'picker' && user && (
        <FruitPickerScreen
          claims={claims}
          onBack={handleSignOut}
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

      {screen === 'reveal' && user && activeLane && (
        <ColonyRevealScreen
          user={user}
          lane={activeLane}
          vibeTags={revealTags.length > 0 ? revealTags : user.vibeTags ?? []}
          onEnterVillage={() => setScreen('village')}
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
          onResetDemo={handleSignOut}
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
