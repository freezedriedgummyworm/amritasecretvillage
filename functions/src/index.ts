import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

initializeApp();

const db = getFirestore();
const fcm = getMessaging();
const REGION = 'asia-south1';
const ANDROID_CHANNEL_ID = 'village_alerts';

function istDayKey(offsetDays = 0): string {
  const ist = new Date(Date.now() + 5.5 * 3600000 + offsetDays * 86400000);
  return ist.toISOString().slice(0, 10);
}

async function getUserTokens(uid: string): Promise<string[]> {
  const snap = await db.doc(`users/${uid}`).get();
  if (!snap.exists) return [];
  const user = snap.data() as {
    fcmToken?: string;
    fcmTokens?: string[];
    notificationsEnabled?: boolean;
  };
  if (!user.notificationsEnabled) return [];
  const set = new Set<string>();
  if (user.fcmToken) set.add(user.fcmToken);
  if (Array.isArray(user.fcmTokens)) {
    for (const t of user.fcmTokens) if (t) set.add(t);
  }
  // Also include subcollection tokens if present
  const sub = await db.collection(`users/${uid}/fcmTokens`).get().catch(() => null);
  sub?.forEach((d) => set.add(d.id));
  return Array.from(set);
}

async function pruneInvalidTokens(uid: string, badTokens: string[]): Promise<void> {
  if (badTokens.length === 0) return;
  const userRef = db.doc(`users/${uid}`);
  await userRef
    .update({
      fcmTokens: FieldValue.arrayRemove(...badTokens),
    })
    .catch(() => {});
  await Promise.all(
    badTokens.map((t) => db.doc(`users/${uid}/fcmTokens/${t}`).delete().catch(() => {}))
  );
}

async function sendPushToUser(
  uid: string,
  title: string,
  body: string,
  data?: Record<string, string>
): Promise<void> {
  const tokens = await getUserTokens(uid);
  if (tokens.length === 0) return;

  const res = await fcm
    .sendEachForMulticast({
      tokens,
      notification: { title, body },
      android: {
        priority: 'high',
        notification: { channelId: ANDROID_CHANNEL_ID, sound: 'default' },
      },
      data,
    })
    .catch(() => null);

  if (!res) return;
  const bad: string[] = [];
  res.responses.forEach((r, idx) => {
    if (!r.success) {
      const code = r.error?.code;
      if (
        code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token'
      ) {
        bad.push(tokens[idx]);
      }
    }
  });
  await pruneInvalidTokens(uid, bad);
}

/** Server-authoritative daily streak check-in (+10 Vibe Coins & Day 10 Chat Unlock alert). */
export const dailyCheckIn = onCall({ region: REGION }, async (req) => {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in required.');

  const userRef = db.doc(`users/${uid}`);
  const today = istDayKey(0);
  const yesterday = istDayKey(-1);

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) throw new HttpsError('not-found', 'User profile not found.');

    const data = snap.data() as {
      streak?: number;
      vibeCoins?: number;
      lastCheckInDay?: string;
    };

    const currentStreak = data.streak ?? 1;
    const currentCoins = data.vibeCoins ?? 50;

    if (data.lastCheckInDay === today) {
      return { streak: currentStreak, vibeCoins: currentCoins, changed: false, unlockedNow: false };
    }

    const nextStreak = data.lastCheckInDay === yesterday ? currentStreak + 1 : 1;
    const nextCoins = currentCoins + 10;
    const unlockedNow = currentStreak < 5 && nextStreak >= 5;

    tx.update(userRef, {
      streak: nextStreak,
      vibeCoins: nextCoins,
      lastCheckInDay: today,
      lastActiveAt: Date.now(),
    });

    return { streak: nextStreak, vibeCoins: nextCoins, changed: true, unlockedNow };
  });

  if (result.unlockedNow) {
    await sendPushToUser(
      uid,
      '🔓 5-Day Streak Reached!',
      'Player-to-player direct chat is now unlocked. Go say hi to your neighbours!',
      { type: 'chat_unlocked', targetId: uid }
    );
  }

  return { streak: result.streak, vibeCoins: result.vibeCoins, changed: result.changed };
});

/** Push notifications for admin replies and incoming player notes/letters. */
export const onAdminMessageCreated = onDocumentCreated(
  { document: 'admin_messages/{msgId}', region: REGION },
  async (event) => {
    const msg = event.data?.data() as
      | {
          direction: 'to_admin' | 'to_player';
          threadUid: string | null;
          text: string;
          category: string;
        }
      | undefined;
    if (!msg) return;

    if (msg.direction === 'to_player' && msg.threadUid) {
      await sendPushToUser(
        msg.threadUid,
        '👑 admin replied!',
        msg.text.slice(0, 120),
        { type: 'note', targetId: event.params.msgId }
      );
      return;
    }

    if (msg.direction === 'to_admin') {
      const adminSnap = await db.doc('public/admin').get();
      const adminUid = adminSnap.data()?.uid as string | undefined;
      if (adminUid) {
        await sendPushToUser(
          adminUid,
          `📮 New ${msg.category} in Postbox`,
          msg.text.slice(0, 120),
          { type: 'admin_inbox', targetId: event.params.msgId }
        );
      }
    }
  }
);

/** Push notification to villagers when admin posts a Noticeboard note. */
export const onNoticeboardCreated = onDocumentCreated(
  { document: 'noticeboard/{postId}', region: REGION },
  async (event) => {
    const post = event.data?.data() as { title?: string; body?: string } | undefined;
    if (!post?.title) return;

    const usersSnap = await db
      .collection('users')
      .where('notificationsEnabled', '==', true)
      .limit(500)
      .get();

    const tokenSet = new Set<string>();
    usersSnap.docs.forEach((d) => {
      const data = d.data() as { fcmToken?: string; fcmTokens?: string[] };
      if (data.fcmToken) tokenSet.add(data.fcmToken);
      if (Array.isArray(data.fcmTokens)) {
        data.fcmTokens.forEach((t) => t && tokenSet.add(t));
      }
    });
    const tokens = Array.from(tokenSet);

    if (tokens.length === 0) return;

    await fcm
      .sendEachForMulticast({
        tokens,
        notification: {
          title: `📌 ${post.title}`,
          body: (post.body ?? '').slice(0, 120),
        },
        android: {
          priority: 'high',
          notification: { channelId: ANDROID_CHANNEL_ID, sound: 'default' },
        },
        data: { type: 'note', targetId: event.params.postId },
      })
      .catch(() => {});
  }
);

/** Push notification for direct chat messages. */
export const onDmMessageCreated = onDocumentCreated(
  { document: 'dm_threads/{threadId}/messages/{messageId}', region: REGION },
  async (event) => {
    const msg = event.data?.data() as { senderUid?: string; text?: string } | undefined;
    if (!msg?.senderUid || !msg.text) return;

    const threadSnap = await db.doc(`dm_threads/${event.params.threadId}`).get();
    const members = (threadSnap.data()?.members as string[] | undefined) ?? [];
    const recipient = members.find((m) => m !== msg.senderUid);
    if (!recipient) return;

    await sendPushToUser(
      recipient,
      '💬 New Village Message',
      msg.text.slice(0, 120),
      { type: 'dm', targetId: msg.senderUid }
    );
  }
);

/** Push notification when a neighbour leaves a Gift / Doorstep Drop on your lawn. */
export const onDoorstepDropCreated = onDocumentCreated(
  { document: 'doorstep_drops/{dropId}', region: REGION },
  async (event) => {
    const drop = event.data?.data() as
      | { toUid?: string; fromLabel?: string; item?: string; note?: string }
      | undefined;
    if (!drop?.toUid) return;

    await sendPushToUser(
      drop.toUid,
      `🎁 Gift from ${drop.fromLabel ?? 'a neighbour'}!`,
      drop.note ? drop.note.slice(0, 120) : `Left a ${drop.item ?? 'gift'} on your lawn.`,
      { type: 'gift', targetId: event.params.dropId }
    );
  }
);

/** Push notification when a villager receives a Friend Request. */
export const onFriendRequestCreated = onDocumentCreated(
  { document: 'friendRequests/{reqId}', region: REGION },
  async (event) => {
    const req = event.data?.data() as
      | { toUid?: string; fromUid?: string; fromLabel?: string }
      | undefined;
    if (!req?.toUid || !req.fromUid) return;

    await sendPushToUser(
      req.toUid,
      '💌 New Friend Request!',
      `${req.fromLabel ?? 'A neighbour'} wants to be friends in the village.`,
      { type: 'friend_request', targetId: req.fromUid }
    );
  }
);

/** Push notification when a new Village Poll goes live. */
export const onDailyPollCreated = onDocumentCreated(
  { document: 'polls/{pollId}', region: REGION },
  async (event) => {
    const usersSnap = await db
      .collection('users')
      .where('notificationsEnabled', '==', true)
      .limit(500)
      .get();

    const tokenSet = new Set<string>();
    usersSnap.docs.forEach((d) => {
      const data = d.data() as { fcmToken?: string; fcmTokens?: string[] };
      if (data.fcmToken) tokenSet.add(data.fcmToken);
      if (Array.isArray(data.fcmTokens)) {
        data.fcmTokens.forEach((t) => t && tokenSet.add(t));
      }
    });
    const tokens = Array.from(tokenSet);

    if (tokens.length === 0) return;

    await fcm
      .sendEachForMulticast({
        tokens,
        notification: {
          title: '📊 New Village Poll',
          body: 'answer this new poll',
        },
        android: {
          priority: 'high',
          notification: { channelId: ANDROID_CHANNEL_ID, sound: 'default' },
        },
        data: { type: 'daily_poll', targetId: event.params.pollId },
      })
      .catch(() => {});
  }
);

/** Push notification when someone invites you to Online Arena while app is closed. */
export const onArenaMatchCreated = onDocumentCreated(
  { document: 'arenaMatches/{matchId}', region: REGION },
  async (event) => {
    const m = event.data?.data() as
      | { player2Uid?: string; player1Name?: string; status?: string }
      | undefined;
    if (!m?.player2Uid || m.status !== 'pending') return;

    await sendPushToUser(
      m.player2Uid,
      '🥊 Online Arena Challenge!',
      `${m.player1Name ?? 'A villager'} invited you to a 2-player duel!`,
      { type: 'arena', targetId: event.params.matchId }
    );
  }
);

/** Push notification to joined club members when a new Group Chat message arrives. */
export const onHallChatCreated = onDocumentCreated(
  { document: 'halls/{hallId}/chat/{msgId}', region: REGION },
  async (event) => {
    const msg = event.data?.data() as
      | { senderUid?: string; senderName?: string; text?: string }
      | undefined;
    if (!msg?.senderUid || !msg.text) return;

    const membersSnap = await db
      .collection(`halls/${event.params.hallId}/members`)
      .limit(200)
      .get();

    const recipients = membersSnap.docs
      .map((d) => d.id)
      .filter((uid) => uid !== msg.senderUid);

    await Promise.all(
      recipients.map((uid) =>
        sendPushToUser(
          uid,
          `💬 ${msg.senderName ?? 'Club Member'} in Club Chat`,
          msg.text!.slice(0, 120),
          { type: 'hall', targetId: event.params.hallId }
        )
      )
    );
  }
);
