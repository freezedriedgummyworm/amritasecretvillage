import type { ComponentChildren } from 'preact';
import { AdminAvatar, MiniCrown } from '../svg/AdminAvatar';
import { FruitAvatar } from '../svg/FruitAvatar';
import { ADMIN_CATEGORIES } from '../data/admin';
import type { AdminCategory, AdminPublicProfile, AvatarRef } from '../types';

export function AdminBadge({ small = false }: { small?: boolean }) {
  return (
    <span
      class={`admin-badge inline-flex items-center gap-1 rounded-full font-black tracking-wider ${
        small ? 'px-1.5 py-[1px] text-[8.5px]' : 'px-2.5 py-1 text-[11px]'
      }`}
    >
      <MiniCrown size={small ? 9 : 12} />
      DA ADMIN
    </span>
  );
}

/** Crowned avatar + REAL NAME (never masked) + glowing DA ADMIN badge. */
export function AdminIdentity({
  profile,
  avatarSize = 44,
  subtitle,
  compact = false,
}: {
  profile: AdminPublicProfile;
  avatarSize?: number;
  subtitle?: ComponentChildren;
  compact?: boolean;
}) {
  return (
    <div class="flex items-center gap-2.5">
      <AdminAvatar fruitId={profile.fruitId} paletteId={profile.paletteId} size={avatarSize} />
      <div class="min-w-0">
        <p class={`truncate font-extrabold text-bark ${compact ? 'text-[12px]' : 'text-[14px]'}`}>
          {profile.realName}
        </p>
        <div class="mt-0.5">
          <AdminBadge small={compact} />
        </div>
        {subtitle && <p class="mt-1 text-[11px] text-bark-soft">{subtitle}</p>}
      </div>
    </div>
  );
}

export function CategoryTag({ category }: { category: AdminCategory }) {
  const meta = ADMIN_CATEGORIES[category];
  return (
    <span
      class="inline-block rounded-full px-2 py-0.5 text-[9.5px] font-extrabold"
      style={{ color: meta.text, backgroundColor: meta.bg }}
    >
      {meta.label}
    </span>
  );
}

/** Small fruit chip, or a ghost "Anonymous" chip. */
export function SenderChip({ avatar, size = 30 }: { avatar: AvatarRef | null; size?: number }) {
  if (!avatar) {
    return (
      <div class="flex items-center gap-1.5">
        <div
          class="flex items-center justify-center rounded-full bg-[#E9E2D8] text-[14px]"
          style={{ width: size, height: size }}
        >
          <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M5 21 V10 A7 7 0 0 1 19 10 V21 L16.5 19 L14 21 L12 19 L10 21 L7.5 19 Z"
              fill="#FFFFFF"
              stroke="#8D7666"
              stroke-width="1.6"
              stroke-linejoin="round"
            />
            <circle cx="9.5" cy="11" r="1.3" fill="#6E5A4E" />
            <circle cx="14.5" cy="11" r="1.3" fill="#6E5A4E" />
          </svg>
        </div>
        <span class="text-[12px] font-extrabold text-bark-soft">Anonymous</span>
      </div>
    );
  }
  return (
    <div class="flex items-center gap-1.5">
      <FruitAvatar fruitId={avatar.fruitId} paletteId={avatar.paletteId} size={size} />
      <span class="truncate text-[12px] font-extrabold text-bark">{avatar.label}</span>
    </div>
  );
}
