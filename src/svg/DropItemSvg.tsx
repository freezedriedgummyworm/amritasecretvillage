import type { DropItemId } from '../types';

export function DropItemSvg({ item, size = 28 }: { item: DropItemId; size?: number }) {
  switch (item) {
    case 'chai':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-label="Cutting Chai">
          <path d="M9 11 H23 L21 26 H11 Z" fill="#E8B87D" stroke="#4B2E1E" stroke-width="1.8" stroke-linejoin="round" />
          <path d="M10.5 16 H21.5 L20.3 25 H11.7 Z" fill="#C4793B" />
          <path d="M12 8 Q13 5 12 3 M16 8 Q17 5 16 3 M20 8 Q21 5 20 3" stroke="#8C6E58" stroke-width="1.4" fill="none" stroke-linecap="round" />
        </svg>
      );
    case 'vinyl':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-label="Vinyl Record">
          <circle cx="16" cy="16" r="12" fill="#2E2930" stroke="#4B2E1E" stroke-width="1.8" />
          <circle cx="16" cy="16" r="8" fill="none" stroke="#534C57" stroke-width="1" />
          <circle cx="16" cy="16" r="4.5" fill="#F26A4B" />
          <circle cx="16" cy="16" r="1.4" fill="#FFF9F0" />
        </svg>
      );
    case 'sticker':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-label="Cursed Sticker">
          <path d="M16 4 L19.5 11.5 L28 12.5 L21.8 18 L23.5 26.5 L16 22.2 L8.5 26.5 L10.2 18 L4 12.5 L12.5 11.5 Z" fill="#FF6AC1" stroke="#4B2E1E" stroke-width="1.6" stroke-linejoin="round" />
          <circle cx="13.5" cy="15.5" r="1.3" fill="#4B2E1E" />
          <circle cx="18.5" cy="15.5" r="1.3" fill="#4B2E1E" />
          <path d="M13 19 Q16 17 19 19" stroke="#4B2E1E" stroke-width="1.4" fill="none" stroke-linecap="round" />
        </svg>
      );
    case 'cactus':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-label="Tiny Cactus">
          <path d="M10 21 H22 L20.5 28 H11.5 Z" fill="#D4744A" stroke="#4B2E1E" stroke-width="1.6" stroke-linejoin="round" />
          <rect x="13" y="8" width="6" height="13" rx="3" fill="#5EA853" stroke="#365926" stroke-width="1.6" />
          <path d="M13 14 H10 A1.5 1.5 0 0 1 8.5 12.5 V11 M19 15 H22 A1.5 1.5 0 0 0 23.5 13.5 V12" stroke="#5EA853" stroke-width="3.2" fill="none" stroke-linecap="round" />
          <circle cx="16" cy="7" r="2.2" fill="#FF7EA8" />
        </svg>
      );
    case 'samosa':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-label="Hot Samosa">
          <path d="M16 6 L27 24 Q16 27 5 24 Z" fill="#E8A243" stroke="#5A3615" stroke-width="1.8" stroke-linejoin="round" />
          <path d="M13 15 L15 17 M18 19 L20 21 M11 20 L13 21" stroke="#B87320" stroke-width="1.4" stroke-linecap="round" />
        </svg>
      );
    case 'note':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-label="1-Line Note">
          <rect x="6" y="6" width="20" height="20" rx="2.5" fill="#FFF2A8" stroke="#7A5A1E" stroke-width="1.6" />
          <line x1="10" y1="12" x2="22" y2="12" stroke="#9C7A3C" stroke-width="1.6" stroke-linecap="round" />
          <line x1="10" y1="16.5" x2="20" y2="16.5" stroke="#9C7A3C" stroke-width="1.6" stroke-linecap="round" />
          <line x1="10" y1="21" x2="17" y2="21" stroke="#9C7A3C" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      );
  }
}
