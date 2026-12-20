export function IconThumbtack({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <ellipse cx="20" cy="36" rx="6" ry="2.2" fill="#3D2414" opacity="0.22" />
      <path d="M18 24 L15 35 L20 26 Z" fill="#9E9EA6" stroke="#4B2E1E" stroke-width="1.4" stroke-linejoin="round" />
      <path d="M11 18 C11 13 29 13 29 18 C29 22 24 24 20 24 C16 24 11 22 11 18 Z" fill="#D98A3A" stroke="#4B2E1E" stroke-width="1.8" />
      <rect x="15" y="10" width="10" height="8" rx="3" fill="#E8A555" stroke="#4B2E1E" stroke-width="1.6" />
      <ellipse cx="20" cy="9.5" rx="9" ry="4.5" fill="#F4BC6F" stroke="#4B2E1E" stroke-width="1.8" />
      <ellipse cx="17" cy="8.5" rx="3.2" ry="1.3" fill="#FFE6BA" opacity="0.85" />
    </svg>
  );
}

export function IconHouse({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <ellipse cx="24" cy="40" rx="18" ry="6" fill="#9EC16E" stroke="#4B2E1E" stroke-width="1.6" />
      <path d="M12 24 L36 24 L36 37 L12 37 Z" fill="#FFF3DC" stroke="#4B2E1E" stroke-width="1.8" stroke-linejoin="round" />
      <path d="M8 25 L24 11 L40 25 Z" fill="#D97C46" stroke="#4B2E1E" stroke-width="1.8" stroke-linejoin="round" />
      <rect x="21" y="28" width="7" height="9" rx="1.2" fill="#A66A3E" stroke="#4B2E1E" stroke-width="1.6" />
      <rect x="14.5" y="27" width="4.5" height="4.5" rx="0.8" fill="#8CCAE8" stroke="#4B2E1E" stroke-width="1.3" />
      <rect x="30" y="27" width="4.5" height="4.5" rx="0.8" fill="#8CCAE8" stroke="#4B2E1E" stroke-width="1.3" />
    </svg>
  );
}

export function IconFruitTrio({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      {/* Mango */}
      <ellipse cx="24" cy="21" rx="9" ry="11" fill="#FFCA45" stroke="#4B2E1E" stroke-width="1.7" transform="rotate(14 24 21)" />
      <circle cx="22" cy="19" r="1.2" fill="#4B2E1E" />
      <circle cx="27" cy="20" r="1.2" fill="#4B2E1E" />
      {/* Strawberry */}
      <path d="M8 24 C7 32 12 40 16 40 C20 40 24 32 23 24 Z" fill="#EE4B5F" stroke="#4B2E1E" stroke-width="1.7" />
      <path d="M10 24 L15.5 20 L21 24 Z" fill="#56A94A" stroke="#4B2E1E" stroke-width="1.4" stroke-linejoin="round" />
      {/* Kiwi */}
      <circle cx="33" cy="31" r="9.5" fill="#8A5D3B" stroke="#4B2E1E" stroke-width="1.7" />
      <circle cx="33" cy="31" r="7" fill="#9BC46B" />
      <circle cx="33" cy="31" r="2.6" fill="#F2F8D9" />
    </svg>
  );
}

export function IconHall({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <path d="M7 22 L24 11 L41 22 Z" fill="#E8D2AA" stroke="#4B2E1E" stroke-width="1.8" stroke-linejoin="round" />
      <rect x="10" y="22" width="28" height="16" fill="#FFF2D9" stroke="#4B2E1E" stroke-width="1.8" />
      <rect x="14" y="24" width="3.5" height="14" fill="#D4B284" stroke="#4B2E1E" stroke-width="1.2" />
      <rect x="22" y="24" width="4" height="14" fill="#D4B284" stroke="#4B2E1E" stroke-width="1.2" />
      <rect x="30.5" y="24" width="3.5" height="14" fill="#D4B284" stroke="#4B2E1E" stroke-width="1.2" />
      <rect x="7" y="38" width="34" height="3.5" rx="1.2" fill="#C9A46D" stroke="#4B2E1E" stroke-width="1.5" />
      <circle cx="13" cy="10" r="2.2" fill="#E83E8C" />
      <path d="M15 10 L15 5 L20 6" stroke="#4B2E1E" stroke-width="1.5" stroke-linecap="round" />
      <circle cx="34" cy="9" r="4.5" fill="#7EC8FF" stroke="#4B2E1E" stroke-width="1.2" />
      <text x="34" y="11" text-anchor="middle" font-size="6" font-weight="700" fill="#4B2E1E">A</text>
    </svg>
  );
}

export function IconPostbox({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <ellipse cx="22" cy="41" rx="11" ry="3.5" fill="#4B2E1E" opacity="0.2" />
      <rect x="13" y="15" width="18" height="26" rx="3" fill="#EC4F8D" stroke="#4B2E1E" stroke-width="1.8" />
      <path d="M11 16 C11 9 33 9 33 16 Z" fill="#F573A8" stroke="#4B2E1E" stroke-width="1.8" />
      <rect x="16.5" y="19.5" width="11" height="3.5" rx="1" fill="#4B2E1E" />
      <rect x="16" y="26" width="12" height="11" rx="1.5" fill="#D93D7A" stroke="#4B2E1E" stroke-width="1.4" />
      {/* Flying letter */}
      <g transform="translate(27 20) rotate(-14)">
        <rect width="12" height="8" rx="1.2" fill="#FFFDF7" stroke="#4B2E1E" stroke-width="1.4" />
        <path d="M1 1 L6 4.8 L11 1" stroke="#4B2E1E" stroke-width="1.2" fill="none" />
      </g>
    </svg>
  );
}

export function IconLock({ size = 16, color = '#6E5A4E' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="5" y="11" width="14" height="10" rx="2.5" fill={color} />
      <path d="M8 11 V8 A4 4 0 0 1 16 8 V11" stroke={color} stroke-width="2.3" fill="none" stroke-linecap="round" />
      <circle cx="12" cy="15.5" r="1.6" fill="#FFF9F0" />
    </svg>
  );
}

export function IconCheck({ size = 16, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M5 12.5 L10 17.5 L19 7" stroke={color} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export function IconBack({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M15 6 L9 12 L15 18" stroke="#6E4B35" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export function IconBell({ size = 18, color = '#4B2E1E' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 4 A5.5 5.5 0 0 0 6.5 9.5 V14 L4.5 16.5 H19.5 L17.5 14 V9.5 A5.5 5.5 0 0 0 12 4 Z" fill="#FFD479" stroke={color} stroke-width="1.8" stroke-linejoin="round" />
      <path d="M10 17.5 A2 2 0 0 0 14 17.5" stroke={color} stroke-width="1.8" stroke-linecap="round" />
    </svg>
  );
}

export function IconFlame({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2 C15 7 19 9 19 14 A7 7 0 0 1 5 14 C5 10.5 7 8 8.5 6.5 C8.5 9 10 10 10.5 9 C11.5 7 11.5 4.5 12 2 Z" fill="#FF7B2F" stroke="#7A2D08" stroke-width="1.4" />
      <path d="M12 11 C13.8 13 15 14.5 15 16.5 A3 3 0 0 1 9 16.5 C9 14.5 10.2 13 12 11 Z" fill="#FFE169" />
    </svg>
  );
}

export function IconCoin({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" fill="#FFCE42" stroke="#9C6506" stroke-width="1.8" />
      <circle cx="12" cy="12" r="6" fill="#FFE484" opacity="0.65" />
      <path d="M12 8 V16 M9.5 10.5 H14.5" stroke="#9C6506" stroke-width="1.6" stroke-linecap="round" />
    </svg>
  );
}
