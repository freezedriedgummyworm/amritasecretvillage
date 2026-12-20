import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

initializeApp();

const db = getFirestore();
const fcm = getMessaging();
const REGION = 'asia-south1';

function istDayKey(offsetDays = 0): string {
  const ist = new Date(Date.now() + 5.5 * 3600000 + offsetDays * 86400000);
  return ist.toISOString().slice(0, 10);
}

async function sendPushToUser(
  uid: string,
  title: string,
  body: string,
  data?: Record<string, string>
): Promise<void> {
  const snap = await db.doc(`users/${uid}`).get();
  if (!snap.exists) return;
  const user = snap.data() as { fcmToken?: string; notificationsEnabled?: boolean };
  if (!user.notificationsEnabled || !user.fcmToken) return;

  await fcm
    .send({
      token: user.fcmToken,
      notification: { title, body },
      data,
    })
    .catch(() => {});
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
    const unlockedNow = currentStreak < 10 && nextStreak >= 10;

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
      '🔓 10-Day Streak Reached!',
      'Player-to-player direct chat is now unlocked. Go say hi to your neighbours!',
      { type: 'chat_unlocked' }
    );
  }

  return { streak: result.streak, vibeCoins: result.vibeCoins, changed: result.changed };
});

/** Push notifications for DA ADMIN replies and incoming player letters. */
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
        '👑 DA ADMIN replied!',
        msg.text.slice(0, 120),
        { type: 'admin_reply' }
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
          { type: 'admin_inbox' }
        );
      }
    }
  }
);

/** Push notification to villagers when DA ADMIN posts a Noticeboard update. */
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

    const tokens = usersSnap.docs
      .map((d) => (d.data() as { fcmToken?: string }).fcmToken)
      .filter((t): t is string => Boolean(t));

    if (tokens.length === 0) return;

    await fcm
      .sendEachForMulticast({
        tokens,
        notification: {
          title: `📌 ${post.title}`,
          body: (post.body ?? '').slice(0, 120),
        },
        data: { type: 'noticeboard' },
      })
      .catch(() => {});
  }
);

/** Push notification for unlocked player-to-player DMs. */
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
      { type: 'dm', threadId: event.params.threadId }
    );
  }
);

/** Push notification when a neighbour leaves a Doorstep Drop on your lawn. */
export const onDoorstepDropCreated = onDocumentCreated(
  { document: 'doorstep_drops/{dropId}', region: REGION },
  async (event) => {
    const drop = event.data?.data() as
      | { toUid?: string; fromLabel?: string; item?: string; note?: string }
      | undefined;
    if (!drop?.toUid) return;

    await sendPushToUser(
      drop.toUid,
      `🎁 Doorstep Drop from ${drop.fromLabel ?? 'a neighbour'}!`,
      drop.note ? drop.note.slice(0, 120) : `Left a ${drop.item ?? 'gift'} on your lawn.`,
      { type: 'doorstep_drop' }
    );
  }
);

/** Push notification when the 9 PM Daily Village Poll goes live. */
export const onDailyPollCreated = onDocumentCreated(
  { document: 'polls/{date}', region: REGION },
  async () => {
    const usersSnap = await db
      .collection('users')
      .where('notificationsEnabled', '==', true)
      .limit(500)
      .get();

    const tokens = usersSnap.docs
      .map((d) => (d.data() as { fcmToken?: string }).fcmToken)
      .filter((t): t is string => Boolean(t));

    if (tokens.length === 0) return;

    await fcm
      .sendEachForMulticast({
        tokens,
        notification: {
          title: '📊 9 PM Village Poll is Live!',
          body: 'Cast your 3 quick campus votes before midnight — don’t become the lane Imposter!',
        },
        data: { type: 'daily_poll' },
      })
      .catch(() => {});
  }
);
