export function Toast({ message, tone = 'info' }: { message: string | null; tone?: 'info' | 'error' | 'success' }) {
  if (!message) return null;

  const toneClass =
    tone === 'error'
      ? 'bg-[#B9382F] text-white border-[#8E241D]'
      : tone === 'success'
      ? 'bg-[#3B7A4A] text-white border-[#295A35]'
      : 'bg-bark text-cream border-[#2F1B10]';

  return (
    <div class="pointer-events-none fixed inset-x-0 top-5 z-50 flex justify-center px-4">
      <div
        class={`max-w-sm rounded-2xl border px-4 py-2.5 text-center text-sm font-semibold shadow-lg ${toneClass}`}
      >
        {message}
      </div>
    </div>
  );
}
