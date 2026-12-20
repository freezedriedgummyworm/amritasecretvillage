import type { ComponentChildren } from 'preact';

export function BottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ComponentChildren;
}) {
  if (!open) return null;
  return (
    <div class="absolute inset-0 z-40 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        class="anim-sheet w-full rounded-t-3xl border-t border-[#E3CDA4] bg-cream px-4 pt-3 safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div class="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#DCCBB0]" />
        {title && <h3 class="mb-3 text-center text-[16px] font-extrabold text-bark">{title}</h3>}
        {children}
      </div>
    </div>
  );
}

export function ScreenHeader({
  title,
  onBack,
  right,
}: {
  title: ComponentChildren;
  onBack: () => void;
  right?: ComponentChildren;
}) {
  return (
    <div class="flex items-center gap-3 px-4 pb-2 pt-2">
      <button
        type="button"
        onClick={onBack}
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E6D6BC] bg-white shadow-card active:scale-95"
        aria-label="Back"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M15 6 L9 12 L15 18" stroke="#6E4B35" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>
      <div class="min-w-0 flex-1">{title}</div>
      {right}
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: T; label: string; badge?: number }>;
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div class="mx-4 flex gap-1 rounded-2xl border border-[#E7D8BE] bg-[#F5EBD8] p-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          class={`relative flex-1 rounded-xl px-1 py-1.5 text-[11.5px] font-extrabold transition-colors ${
            active === t.id ? 'bg-white text-bark shadow-card' : 'text-bark-soft'
          }`}
        >
          {t.label}
          {t.badge ? (
            <span class="absolute -right-0.5 -top-1 min-w-[16px] rounded-full bg-hot-pink px-1 text-[9px] font-black leading-4 text-white">
              {t.badge > 99 ? '99+' : t.badge}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function ChatComposer({
  placeholder,
  onSend,
  disabled = false,
}: {
  placeholder: string;
  onSend: (text: string) => Promise<void> | void;
  disabled?: boolean;
}) {
  const submit = async (e: Event) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const input = form.elements.namedItem('msg') as HTMLInputElement;
    const text = input.value.trim();
    if (!text || disabled) return;
    input.value = '';
    await onSend(text);
  };

  return (
    <form onSubmit={submit} class="flex items-center gap-2 border-t border-[#ECDFCA] bg-[#FFFDF8] px-3 py-2.5 safe-pb">
      <input
        name="msg"
        type="text"
        maxLength={1000}
        autoComplete="off"
        placeholder={placeholder}
        disabled={disabled}
        class="min-w-0 flex-1 rounded-full border border-[#E3D3B8] bg-white px-4 py-2.5 text-[13.5px] text-bark outline-none focus:border-[#C99B3B]"
      />
      <button
        type="submit"
        disabled={disabled}
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hot-pink text-white shadow-md active:scale-90 disabled:opacity-50"
        aria-label="Send"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M3 11 L21 3 L14 21 L11 13 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.5" stroke-linejoin="round" />
        </svg>
      </button>
    </form>
  );
}
