import { useState } from 'preact/hooks';
import { VillageBackdrop } from '../svg/VillageBackdrop';
import {
  IconFruitTrio,
  IconHall,
  IconHouse,
  IconPostbox,
  IconThumbtack,
} from '../svg/VillageIcons';
import { isFirebaseConfigured } from '../services/firebase';
import { sound } from '../audio/soundEngine';
import { hapticMedium } from '../utils/haptics';

interface WelcomeScreenProps {
  onStartAuth: () => Promise<void>;
}

export function WelcomeScreen({ onStartAuth }: WelcomeScreenProps) {
  const [loading, setLoading] = useState(false);

  const handleClaim = async () => {
    if (loading) return;
    sound.unlock();
    sound.pop();
    hapticMedium();
    setLoading(true);
    try {
      await onStartAuth();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-5 safe-pt safe-pb">
      <VillageBackdrop />

      {/* Pinned tilted parchment note */}
      <div class="relative z-10 mt-6 flex w-full max-w-[360px] flex-1 flex-col justify-center">
        <div class="parchment-note anim-pop-note relative rounded-[6px] px-5 pb-6 pt-8 text-bark">
          {/* Thumbtack */}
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
            <p class="mx-auto mt-2.5 max-w-[270px] text-[13px] font-medium leading-snug text-bark-soft">
              Welcome! This is a hidden little village built just for campus.
            </p>
          </div>

          {/* 4 Exact Bullet Items */}
          <ul class="mt-4 space-y-3">
            <li class="flex items-start gap-3">
              <div class="mt-0.5 shrink-0">
                <IconHouse size={40} />
              </div>
              <div class="text-[12.5px] leading-snug">
                <p class="font-extrabold text-bark">• Your Own House</p>
                <p class="text-bark-soft">
                  Answer a few random questions and get placed right next to people who share your exact vibe.
                </p>
              </div>
            </li>

            <li class="flex items-start gap-3">
              <div class="mt-0.5 shrink-0">
                <IconFruitTrio size={40} />
              </div>
              <div class="text-[12.5px] leading-snug">
                <p class="font-extrabold text-bark">• 1-of-1 Fruit Avatars</p>
                <p class="text-bark-soft">
                  Pick a fruit and a colour—once you claim it, nobody else in the entire college can have it.
                </p>
              </div>
            </li>

            <li class="flex items-start gap-3">
              <div class="mt-0.5 shrink-0">
                <IconHall size={40} />
              </div>
              <div class="text-[12.5px] leading-snug">
                <p class="font-extrabold text-bark">• Community Halls</p>
                <p class="text-bark-soft">
                  Hang out in halls for Anime, Dance, Music, and Languages from across India.
                </p>
              </div>
            </li>

            <li class="flex items-start gap-3">
              <div class="mt-0.5 shrink-0">
                <IconPostbox size={40} />
              </div>
              <div class="text-[12.5px] leading-snug">
                <p class="font-extrabold text-bark">• Talk to DA ADMIN Anytime</p>
                <p class="text-bark-soft">
                  Tap the Giant Hot Pink Postbox to suggest changes you want or ask to create brand-new communities!
                </p>
              </div>
            </li>
          </ul>

          <div class="mt-4 text-center text-[13.5px] font-bold text-bark">
            Find your twin! Welcome aboard.
          </div>
        </div>
      </div>

      {/* Bottom Golden CTA */}
      <div class="relative z-10 mb-2 mt-4 flex w-full max-w-[330px] flex-col items-center">
        <button
          type="button"
          onClick={handleClaim}
          disabled={loading}
          class="btn-golden w-full rounded-2xl px-6 py-3.5 text-center text-[17px] font-extrabold tracking-wide text-white drop-shadow-sm disabled:opacity-70"
        >
          {loading ? 'Opening village gate…' : 'CLAIM YOUR FRUIT →'}
        </button>
        <p class="mt-2.5 text-[11.5px] font-semibold text-white drop-shadow">
          {isFirebaseConfigured
            ? 'Google Sign-In Required • Campus Only'
            : 'Demo Mode Ready • Connect Firebase in .env for Live Auth'}
        </p>
      </div>
    </div>
  );
}
