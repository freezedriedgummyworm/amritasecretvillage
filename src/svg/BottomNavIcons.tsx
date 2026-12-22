import type { NavTab } from '../types';

export function NavIcon({ tab, active, badge }: { tab: NavTab; active: boolean; badge?: boolean }) {
  const stroke = active ? '#E83E8C' : '#6E4B35';
  const fill = active ? '#FFD4E6' : '#F3E8D5';

  const icon = (() => {
    switch (tab) {
      case 'map':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M3 6 L9 4 L15 6 L21 4 V18 L15 20 L9 18 L3 20 Z" fill={fill} stroke={stroke} stroke-width="1.8" stroke-linejoin="round" />
            <line x1="9" y1="4" x2="9" y2="18" stroke={stroke} stroke-width="1.5" />
            <line x1="15" y1="6" x2="15" y2="20" stroke={stroke} stroke-width="1.5" />
          </svg>
        );
      case 'chat':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M4 5 H20 V16 H10 L5 20 V16 H4 Z" fill={fill} stroke={stroke} stroke-width="1.8" stroke-linejoin="round" />
            <circle cx="9" cy="10.5" r="1.2" fill={stroke} />
            <circle cx="12" cy="10.5" r="1.2" fill={stroke} />
            <circle cx="15" cy="10.5" r="1.2" fill={stroke} />
          </svg>
        );
      case 'poll':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <rect x="4" y="10" width="16" height="10" rx="2" fill={fill} stroke={stroke} stroke-width="1.8" />
            <path d="M8 10 L11 4 L16 6 L14 10" fill="#FFFFFF" stroke={stroke} stroke-width="1.6" stroke-linejoin="round" />
            <line x1="9" y1="14" x2="15" y2="14" stroke={stroke} stroke-width="1.8" stroke-linecap="round" />
          </svg>
        );
      case 'drops':
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <rect x="4" y="9" width="16" height="11" rx="2" fill={fill} stroke={stroke} stroke-width="1.8" />
            <path d="M3 9 H21 V6 H3 Z" fill={fill} stroke={stroke} stroke-width="1.8" stroke-linejoin="round" />
            <line x1="12" y1="6" x2="12" y2="20" stroke={stroke} stroke-width="1.8" />
          </svg>
        );
      case 'halls':
      default:
        return (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M3 10 L12 4 L21 10 Z" fill={fill} stroke={stroke} stroke-width="1.8" stroke-linejoin="round" />
            <rect x="5" y="10" width="14" height="9" fill={fill} stroke={stroke} stroke-width="1.8" />
            <line x1="9" y1="10" x2="9" y2="19" stroke={stroke} stroke-width="1.5" />
            <line x1="15" y1="10" x2="15" y2="19" stroke={stroke} stroke-width="1.5" />
          </svg>
        );
    }
  })();

  return (
    <span class="relative inline-flex">
      {icon}
      {badge && (
        <span class="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#E83E8C]" />
      )}
    </span>
  );
}
