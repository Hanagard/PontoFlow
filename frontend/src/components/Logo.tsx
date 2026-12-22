type LogoMarkProps = { className?: string };

/** Marca do PontoFlow: "P" em traço único com o ponto de registro em destaque. */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg viewBox="20 6 60 88" className={className} role="img" aria-label="PontoFlow">
      <path
        d="M30 84V16H52A21 21 0 0 1 52 58H30"
        fill="none"
        stroke="currentColor"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="52" cy="37" r="6" fill="var(--ring)" />
    </svg>
  );
}
