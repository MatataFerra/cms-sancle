/** Temporary stage-1 panel marking where each screen will be built. */
export function PlaceholderPanel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-line bg-card p-6">
      <h1 className="font-display text-2xl font-bold tracking-[-0.02em]">{title}</h1>
      <p className="max-w-prose text-sm text-ink-3">{children}</p>
    </section>
  );
}
