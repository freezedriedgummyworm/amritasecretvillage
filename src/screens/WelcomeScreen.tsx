import { useState } from 'preact/hooks';
import { VillageBackdrop } from '../svg/VillageBackdrop';
import { AnonymousTwinPoster } from '../svg/AnonymousTwinPoster';
import {
  IconFruitTrio,
  IconHall,
  IconHouse,
  IconPostbox,
  IconThumbtack,
} from '../svg/VillageIcons';
import { isFirebaseConfigured } from '../services/firebase';
import { sound } from '../audio/soundEngine';
import { hapticMedium, hapticWarning } from '../utils/haptics';

interface WelcomeScreenProps {
  authError: string | null;
  onStartAuth: () => Promise<void>;
}

export function WelcomeScreen({ authError, onStartAuth }: WelcomeScreenProps) {
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    if (loading) return;
    sound.unlock();
    sound.pop();
    hapticMedium();
    setLoading(true);
    try {
      await onStartAuth();
    } catch {
      hapticWarning();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-5 safe-pt safe-pb">
      <VillageBackdrop />

      {/* Scrollable Pinned Note + Huge Anonymous Twin Poster */}
      <div class="scroll-y relative z-10 mt-3 flex w-full max-w-[360px] flex-1 flex-col gap-3 pb-2">
        <AnonymousTwinPoster />

        <div class="parchment-note anim-pop-note relative rounded-[6px] px-5 pb-5 pt-7 text-bark">
          <div class="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2">
            <IconThumbtack size={38} />
          </div>

          <div class="text-center">
            <p class="font-serif text-[19px] italic leading-tight text-bark-soft">
              You just discovered
            </p>
            <div class="parchment-ribbon mx-auto mt-1.5 inline-block rounded px-3.5 py-1">
              <h1 class="text-[19px] font-extrabold tracking-wide text-bark">
                AMRITA&apos;S SECRET VILLAGE
              </h1>
            </div>
            <p class="mx-auto mt-2 max-w-[270px] text-[13px] font-medium leading-snug text-bark-soft">
              Welcome! This is a hidden little village built just for campus.
            </p>
          </div>

          <ul class="mt-3.5 space-y-2.5">
            <li class="flex items-start gap-3">
              <div class="mt-0.5 shrink-0">
                <IconHouse size={38} />
              </div>
              <div class="text-[12px] leading-snug">
                <p class="font-extrabold text-bark">• Your Own House</p>
                <p class="text-bark-soft">
                  Answer a few random questions and get placed right next to people who share your exact vibe.
                </p>
              </div>
            </li>

            <li class="flex items-start gap-3">
              <div class="mt-0.5 shrink-0">
                <IconFruitTrio size={38} />
              </div>
              <div class="text-[12px] leading-snug">
                <p class="font-extrabold text-bark">• 1-of-1 Fruit Avatars</p>
                <p class="text-bark-soft">
                  Pick a fruit and a colour—once you claim it, nobody else in the entire college can have it.
                </p>
              </div>
            </li>

            <li class="flex items-start gap-3">
              <div class="mt-0.5 shrink-0">
                <IconHall size={38} />
              </div>
              <div class="text-[12px] leading-snug">
                <p class="font-extrabold text-bark">• Community Halls &amp; Group Chats</p>
                <p class="text-bark-soft">
                  Join clubs for Anime, Dance, Music, and Languages — with live non-anonymous group chats inside every community!
                </p>
              </div>
            </li>

            <li class="flex items-start gap-3">
              <div class="mt-0.5 shrink-0">
                <IconPostbox size={38} />
              </div>
              <div class="text-[12px] leading-snug">
                <p class="font-extrabold text-bark">• Contact admin Anytime</p>
                <p class="text-bark-soft">
                  Tap the Giant Hot Pink Postbox to suggest changes you want or ask to create brand-new communities!
                </p>
              </div>
            </li>
          </ul>

          <div class="mt-3.5 text-center text-[13px] font-bold text-bark">
            Find your twin! Welcome aboard.
          </div>
        </div>
      </div>

      {/* Bottom Strict Gmail Login Gate CTA + Error/Retry Banner */}
      <div class="relative z-10 mb-2 mt-3 flex w-full max-w-[336px] flex-col items-center">
        {(authError || !isFirebaseConfigured) && (
          <div class="mb-2.5 w-full rounded-xl border border-[#F2B8B0] bg-[#3A1614]/90 px-3 py-2 text-center text-[11px] font-bold text-[#FFDAD6] shadow-md backdrop-blur-sm">
            {authError ??
              'Firebase keys missing in .env — add your Firebase config to enable Google (Gmail) Sign-In.'}
          </div>
        )}

        <div class="mb-2.5 w-full rounded-xl border border-[#DFC99B] bg-[#FFF8E6]/95 px-3 py-2 text-center text-[11px] font-bold text-bark shadow-sm">
          Note: Once your account is created, you cannot delete your account or change your name.
        </div>

        <button
          type="button"
          onClick={handleSignIn}
          disabled={loading}
          class="btn-golden w-full rounded-2xl px-5 py-3.5 text-center text-[15.5px] font-extrabold tracking-wide text-white drop-shadow-sm disabled:opacity-70"
        >
          {loading ? 'Signing in with Google…' : 'Continue with Google (Gmail) →'}
        </button>

        <p class="mt-2 text-[11px] font-semibold text-white drop-shadow">
          Google (Gmail) Sign-In Required • No Guest Access
        </p>
      </div>
    </div>
  );
}
