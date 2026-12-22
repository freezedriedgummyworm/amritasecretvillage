import { useEffect, useState } from 'preact/hooks';
import { doc, onSnapshot } from 'firebase/firestore';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { FruitPickerScreen } from './screens/FruitPickerScreen';
import { McqScreen } from './screens/McqScreen';
import { ColonyRevealScreen } from './screens/ColonyRevealScreen';
import { VillageShell } from './screens/VillageShell';
import { PostboxScreen } from './screens/PostboxScreen';
import { AdminInboxScreen } from './screens/AdminInboxScreen';
import { DirectChatScreen } from './screens/DirectChatScreen';
import { ChatGateSheet } from './components/ChatGateSheet';
import { EnableNotificationsModal } from './components/EnableNotificationsModal';
import { Toast } from './components/Toast';
import { initGoogleLogin } from './auth';
import {
  saveQuizCompletion,
  signInWithCampusGoogle,
  signOutVillage,
  subscribeAuthSession,
} from './services/auth';
import { claimFruitComboAtomic, fetchClaimsMap } from './services/avatars';
import {
  bindForegroundPushListeners,
  requestAndRegisterPush,
  syncPushTokenIfEnabled,
} from './services/notifications';
import {
  subscribeUserNotifications,
  type InAppNotification,
} from './services/inAppNotifications';
import {
  fetchAdminProfile,
  publishAdminProfile,
  subscribeUnreadCount,
} from './services/admin';
import { canDirectChat, fetchStreak } from './services/chat';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  declineFriendRequest,
  sendFriendRequest,
  subscribeFriendships,
  subscribeIncomingRequests,
  subscribeOutgoingRequests,
} from './services/friends';
import { sound } from './audio/soundEngine';
import { hapticTap } from './utils/haptics';
import { db, isFirebaseConfigured } from './services/firebase';
import { awardCoins } from './services/economy';
import { heartbeatPresence } from './services/fightingRink';
import {
  ensureStarterLanes,
  ensureUserPlacedInLane,
  placeVillagerInLaneAtomic,
  subscribeLanes,
} from './services/lanes';
import { bindLoopsFirestore } from './services/villageLoops';
import { runDailyCheckIn } from './services/streak';
import {
  loadLocalClaims,
  saveLocalUser,
} from './services/storage';
import { DEMO_ADMIN_PROFILE, isAdminUser } from './data/admin';
import { buildSharedTags } from './data/questions';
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
  if (!u.avatar?.fruitId || !u.avatar?.paletteId) return 'picker';
  if (u.quizCompleted !== true || !u.laneId) return 'mcq';
  return 'village';
}

export function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [claims, setClaims] = useState<Record<string, AvatarClaim>>(() => loadLocalClaims());
  const [lanes, setLanes] = useState<LaneDoc[]>([]);
  const [lanesError, setLanesError] = useState<string | null>(null);
  const [sentFriendUids, setSentFriendUids] = useState<string[]>([]);
  const [inAppNotifs, setInAppNotifs] = useState<InAppNotification[]>([]);
  const [pendingNotifRoute, setPendingNotifRoute] = useState<{ type: string; targetId?: string; nonce: number } | null>(null);
  const [notifPromptOpen, setNotifPromptOpen] = useState(false);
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

  // Initialize native Google Sign-In once on mount
  useEffect(() => {
    initGoogleLogin().catch(console.error);
  }, []);

  // Strict Firebase Auth session restoration via onAuthStateChanged
  // One-time fresh-start reset: clears cached state and signs out so users sign in from the beginning
  useEffect(() => {
    const RESET_EPOCH = '2026-12-21-fresh-start-v1';
    let active = true;
    let unsub: (() => void) | undefined;

    (async () => {
      try {
        if (localStorage.getItem('asv_reset_epoch') !== RESET_EPOCH) {
          localStorage.clear();
          localStorage.setItem('asv_reset_epoch', RESET_EPOCH);
          await signOutVillage();
          if (active) {
            showToast('Village reset! Please sign in again to start fresh.', 'info');
          }
        }
      } catch {
        // ignore storage errors
      }
      if (!active) return;
      unsub = subscribeAuthSession((profile, err) => {
        setUser(profile);
        setAuthError(err ?? null);
        setScreen((curr) => (curr === 'reveal' && profile ? 'reveal' : resolveScreenForUser(profile)));
        setAuthReady(true);
      });
    })();

    return () => {
      active = false;
      unsub?.();
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchClaimsMap()
      .then(setClaims)
      .catch((err) => showToast(err instanceof Error ? err.message : 'Could not load avatars.', 'error'));
    fetchAdminProfile().then(setAdminProfile).catch(() => {});

    ensureStarterLanes().catch(() => {});
    const unsubLanes = subscribeLanes(
      (nextLanes) => {
        setLanesError(null);
        setLanes(nextLanes);
        if (user.avatar && user.quizCompleted && nextLanes.length > 0) {
          ensureUserPlacedInLane(user, nextLanes).catch((err) =>
            showToast(err instanceof Error ? err.message : 'Could not sync your house plot.', 'error')
          );
        }
      },
      (err) => setLanesError(err.message)
    );

    const unsubLoops = bindLoopsFirestore(user.uid, user.laneId);

    const unsubIn = subscribeIncomingRequests(user.uid, (reqs) => {
      setUser((prev) => (prev ? { ...prev, friendRequests: reqs } : prev));
    });
    const unsubOut = subscribeOutgoingRequests(user.uid, setSentFriendUids);
    const unsubFriends = subscribeFriendships(user.uid, (friendUids) => {
      setUser((prev) => (prev ? { ...prev, friends: friendUids } : prev));
    });

    const unsubNotifs = subscribeUserNotifications(
      user.uid,
      setInAppNotifs,
      (n) => {
        sound.unlock();
        sound.coin();
        hapticTap();
        showToast(`${n.title}: ${n.body}`, 'info');
      }
    );

    const unsubUser =
      isFirebaseConfigured && db
        ? onSnapshot(doc(db, 'users', user.uid), (snap) => {
            if (!snap.exists()) return;
            const remote = snap.data() as Partial<UserProfile>;
            setUser((prev) => {
              if (!prev) return prev;
              const merged: UserProfile = {
                ...prev,
                displayName: remote.displayName || prev.displayName,
                vibeTags: remote.vibeTags ?? prev.vibeTags,
                bio: remote.bio ?? prev.bio,
                joinedHalls: remote.joinedHalls ?? prev.joinedHalls,
                streak: remote.streak ?? prev.streak,
                vibeCoins: remote.vibeCoins ?? prev.vibeCoins,
                notificationsEnabled: remote.notificationsEnabled ?? prev.notificationsEnabled,
                tourCompleted: remote.tourCompleted ?? prev.tourCompleted,
              };
              saveLocalUser(merged);
              return merged;
            });
          })
        : () => {};

    const unbind = bindForegroundPushListeners(
      (title, body) => {
        sound.coin();
        hapticTap();
        showToast(`${title}: ${body}`, 'info');
      },
      (data) => {
        if (data.type) {
          setPendingNotifRoute({ type: data.type, targetId: data.targetId, nonce: Date.now() });
        }
      }
    );
    return () => {
      unsubLanes();
      unsubLoops();
      unsubIn();
      unsubOut();
      unsubFriends();
      unsubNotifs();
      unsubUser();
      unbind();
    };
  }, [user?.uid, user?.laneId]);

  // Guarantee every user without a claimed fruit+colour avatar sees FruitPickerScreen
  useEffect(() => {
    if (!authReady || !user) return;
    if (!user.avatar?.fruitId || !user.avatar?.paletteId) {
      if (screen !== 'picker') setScreen('picker');
      fetchClaimsMap().then(setClaims).catch(() => {});
    }
  }, [authReady, user?.uid, user?.avatar?.fruitId, user?.avatar?.paletteId, screen]);

  // Trigger startup Enable Notifications prompt once per account right after login, or sync token if already enabled
  useEffect(() => {
    if (!user) return;
    if (user.notificationsEnabled) {
      void syncPushTokenIfEnabled(user);
      return;
    }
    try {
      const key = `asv_notif_prompted_${user.uid}`;
      if (localStorage.getItem(key) !== '1') {
        setNotifPromptOpen(true);
      }
    } catch {
      // ignore
    }
  }, [user?.uid, user?.notificationsEnabled]);

  useEffect(() => {
    if (screen !== 'village' || !user) return;
    heartbeatPresence(user);
    const id = window.setInterval(() => heartbeatPresence(user), 45_000);
    return () => window.clearInterval(id);
  }, [screen, user?.uid, user?.displayName, user?.avatar?.fruitId]);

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
    paletteId: string,
    visibleName: string
  ): Promise<{ ok: boolean; reason?: string }> => {
    if (!user) return { ok: false, reason: 'Please sign in with Google first.' };
    const result = await claimFruitComboAtomic(user, fruitId, paletteId, visibleName);
    if (!result.ok || !result.claim || !result.user) {
      return { ok: false, reason: result.reason };
    }
    setUser(result.user);
    setClaims((prev) => ({ ...prev, [result.claim!.comboId]: result.claim! }));
    showToast(`Welcome, ${result.user.avatar?.label ?? result.claim.displayName}!`, 'success');
    setScreen(result.user.quizCompleted ? 'village' : 'mcq');
    return { ok: true };
  };

  const handleMcqComplete = async (answers: McqAnswers) => {
    if (!user || !user.avatar) return;
    const sharedTags = buildSharedTags(answers);
    const placement = await placeVillagerInLaneAtomic(lanes, answers, {
      uid: user.uid,
      fruitId: user.avatar.fruitId,
      paletteId: user.avatar.paletteId,
      displayName: user.displayName || user.avatar.label,
      sharedTags: sharedTags.slice(0, 3),
      houseIndex: 0,
      lawnItems: ['chai'],
    });

    const nextUser = await saveQuizCompletion(
      user,
      answers,
      placement.lane.id,
      placement.lane.name,
      placement.houseIndex,
      sharedTags
    );

    setUser(nextUser);
    setRevealTags(sharedTags);
    setScreen('reveal');
  };

  const updateActiveLane = (fn: (lane: LaneDoc) => LaneDoc) => {
    if (!user?.laneId) return;
    setLanes((prev) => prev.map((l) => (l.id === user.laneId ? fn(l) : l)));
  };

  const handleEarnCoins = (amount: number) => {
    if (!user || amount <= 0) return;
    awardCoins(user, amount, 'other').then((res) => {
      if (res.granted > 0) setUser(res.user);
    });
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
    try {
      await sendFriendRequest(user, targetUid);
      showToast(`Friend request sent to ${targetLabel}! 💌`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send friend request.', 'error');
    }
  };

  const handleCancelFriendRequest = async (targetUid: string) => {
    if (!user) return;
    try {
      await cancelFriendRequest(user.uid, targetUid);
      showToast('Friend request cancelled.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not cancel request.', 'error');
    }
  };

  const handleAcceptFriendRequest = async (fromUid: string) => {
    if (!user) return;
    try {
      await acceptFriendRequest(user.uid, fromUid);
      showToast('Friend request accepted! 🤝', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not accept friend request.', 'error');
    }
  };

  const handleDeclineFriendRequest = async (fromUid: string) => {
    if (!user) return;
    try {
      await declineFriendRequest(user.uid, fromUid);
      showToast('Friend request declined.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not decline friend request.', 'error');
    }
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

      {notifPromptOpen && user && (
        <EnableNotificationsModal
          onEnable={async () => {
            try {
              localStorage.setItem(`asv_notif_prompted_${user.uid}`, '1');
            } catch {
              // ignore
            }
            const res = await requestAndRegisterPush(user);
            setUser(res.user);
            setNotifPromptOpen(false);
            if (res.status === 'granted') showToast('Notifications enabled! 🔔', 'success');
            else if (res.status === 'denied') showToast('Notifications denied — enable anytime in Settings.', 'info');
          }}
          onSkip={() => {
            try {
              localStorage.setItem(`asv_notif_prompted_${user.uid}`, '1');
            } catch {
              // ignore
            }
            setNotifPromptOpen(false);
          }}
        />
      )}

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
          inAppNotifs={inAppNotifs}
          pendingNotifRoute={pendingNotifRoute}
          sentFriendUids={sentFriendUids}
          onOpenPostbox={handleOpenPostbox}
          onOpenNeighbour={handleOpenNeighbour}
          onSendFriendRequest={handleSendFriendRequest}
          onCancelFriendRequest={handleCancelFriendRequest}
          onAcceptFriendRequest={handleAcceptFriendRequest}
          onDeclineFriendRequest={handleDeclineFriendRequest}
          onUserUpdate={setUser}
          onEarnCoins={handleEarnCoins}
          onPradhanElected={handlePradhanElected}
          onLawnDropSent={handleLawnDropSent}
          onStartVibeShift={() => setScreen('mcq')}
          onNotify={showToast}
          onSignOut={handleSignOut}
        />
      )}

      {screen === 'village' && user && !activeLane && (
        <div class="flex h-full items-center justify-center px-6 text-center">
          <div class="parchment-note rounded-2xl p-5">
            <p class="text-[14px] font-extrabold text-bark">
              {lanesError ? `Could not load village lanes: ${lanesError}` : 'Loading your village lane…'}
            </p>
          </div>
        </div>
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
