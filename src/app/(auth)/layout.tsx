import { Logo } from "@/components/shell/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-6px)] max-w-[440px] flex-col gap-6 px-4 py-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="font-display text-xl font-extrabold tracking-[-0.02em]">Sancle</span>
        </div>
        <ThemeToggle />
      </header>
      <main className="rounded-card border border-line bg-card p-6 sm:p-8">{children}</main>
    </div>
  );
}
