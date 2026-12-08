/** Spec §3: two little houses (the duplex) over two waves, the lower one orange. */
export function Logo() {
  return (
    <div className="flex size-12 shrink-0 items-center justify-center rounded-logo bg-inverse">
      <svg
        width="30"
        height="30"
        viewBox="0 0 30 30"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="text-on-inverse"
      >
        <path d="M6 15V8l5-3.5L16 8v7" />
        <path d="M16 15V10l4-2.8L24 10v5" />
        <path d="M3 20c2.2 0 2.2-1.6 4.4-1.6S9.6 20 11.8 20s2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6" />
        <path
          d="M3 25c2.2 0 2.2-1.6 4.4-1.6S9.6 25 11.8 25s2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6"
          className="stroke-accent"
        />
      </svg>
    </div>
  );
}
