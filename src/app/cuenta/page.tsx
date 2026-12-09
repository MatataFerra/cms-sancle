import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getCurrentUser } from "@/auth/current-user";
import { Logo } from "@/components/shell/logo";
import { UserMenu } from "@/components/shell/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { loadAccountView, managesAnyProperty } from "@/data/server/queries";
import { AccountScreen } from "@/features/account/account-screen";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Tu cuenta" };

async function AccountMenu() {
  const [user, showTeam] = await Promise.all([getCurrentUser(), managesAnyProperty()]);
  return <UserMenu user={user} showTeam={showTeam} />;
}

async function AccountContent() {
  return <AccountScreen view={await loadAccountView()} />;
}

export default function AccountPage() {
  return (
    <main className="mx-auto flex max-w-[1000px] flex-col px-4 pt-6 pb-16 sm:px-8">
      <header className="flex items-center justify-between gap-4">
        <Link href={routes.properties()} aria-label="Tus propiedades" className="rounded-logo">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<div className="size-11 rounded-full bg-track" />}>
            <AccountMenu />
          </Suspense>
        </div>
      </header>
      <div className="mt-12 mb-8 sm:mt-14">
        <h1 className="font-display text-[34px] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[44px]">
          Tu cuenta
        </h1>
        <p className="mt-2 text-base text-ink-3">Tus datos para entrar y lo que ven los demás.</p>
      </div>
      <Suspense
        fallback={
          <div className="flex flex-col gap-[22px]" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[260px] animate-pulse rounded-[22px] bg-track" />
            ))}
          </div>
        }
      >
        <AccountContent />
      </Suspense>
    </main>
  );
}
