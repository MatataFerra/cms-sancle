"use client";

import { useSearchParams } from "next/navigation";

import { can } from "@/domain/permissions";
import { seasonFor } from "@/domain/season";
import { cn } from "@/lib/cn";
import { parseYearMonth, yearMonthOf } from "@/lib/dates";

import type { PropertyChrome } from "./chrome";
import { PendingChrome } from "./pending-chrome";

/*
 * One skeleton per screen, with the same boxes and heights as the real one so nothing moves
 * when the data arrives. Heights are the screen's without its optional lines ("Por cobrar").
 */

const block = "animate-pulse rounded-[22px] bg-track";
const card = "animate-pulse rounded-card-sm bg-track";
const stack = "flex flex-col gap-[22px]";
const columns = "flex flex-wrap items-start gap-[22px]";

const showsFinance = (chrome: PropertyChrome | null) =>
  !chrome || can(chrome.property.role, "finance:view");

export function CalendarFallback() {
  return (
    <PendingChrome>
      {(chrome) => (
        <div className={stack} aria-busy="true">
          {/* On a full page load the month isn't known yet: assume it's in season. */}
          {chrome ? <SeasonBandFallback chrome={chrome} /> : <SeasonBandBlock finance />}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3.5">
            <div className={cn(card, "min-h-[122px]")} />
            {showsFinance(chrome) && <div className={cn(card, "min-h-[132px]")} />}
            <div className={cn(card, "min-h-[121px]")} />
            <div className={cn(card, "min-h-[130px]")} />
          </div>
          <div className={columns}>
            <div className={cn(block, "h-[777px] min-w-0 flex-[999_1_640px] sm:h-[670px]")} />
            <div className={cn(block, "h-[420px] max-w-full min-w-0 flex-[1_1_360px]")} />
          </div>
        </div>
      )}
    </PendingChrome>
  );
}

function SeasonBandFallback({ chrome }: { chrome: PropertyChrome }) {
  const month = parseYearMonth(useSearchParams().get("mes")) ?? yearMonthOf(chrome.today);
  const { seasonStartMonth: startMonth, seasonEndMonth: endMonth } = chrome.property;
  if (!seasonFor(month, { startMonth, endMonth })) return null;
  return <SeasonBandBlock finance={showsFinance(chrome)} />;
}

function SeasonBandBlock({ finance }: { finance: boolean }) {
  return (
    <div className={cn(card, finance ? "h-[183px] sm:h-[142px]" : "h-[156px] sm:h-[106px]")} />
  );
}

export function ExpensesFallback() {
  return (
    <PendingChrome>
      {(chrome) => (
        <div className={stack} aria-busy="true">
          {showsFinance(chrome) && (
            <div className="h-11 w-[168px] animate-pulse self-end rounded-xl bg-track" />
          )}
          <div className="flex flex-wrap gap-3.5">
            {showsFinance(chrome) && <div className={cn(card, "min-h-[127px] flex-[1_1_210px]")} />}
            <div className={cn(card, "min-h-[127px] flex-[1_1_210px]")} />
            {showsFinance(chrome) && (
              <div className={cn(card, "min-h-[165px] min-w-0 flex-[2_1_420px]")} />
            )}
          </div>
          <div className={columns}>
            <div className={cn(block, "h-[360px] min-w-0 flex-[999_1_600px]")} />
            <div className={cn(block, "h-[560px] min-w-0 flex-[1_1_360px]")} />
          </div>
        </div>
      )}
    </PendingChrome>
  );
}

export function ContactsFallback() {
  return (
    <div className={columns} aria-busy="true">
      <div className={cn(block, "h-[560px] min-w-0 flex-[1_1_380px]")} />
      <div className={cn(block, "h-[420px] min-w-0 flex-[999_1_560px]")} />
    </div>
  );
}

export function MembersFallback() {
  return (
    <div
      className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1fr)_380px]"
      aria-busy="true"
    >
      <div className={cn(block, "h-[320px]")} />
      <div className={cn(block, "h-[320px]")} />
    </div>
  );
}

export function SettingsFallback() {
  return (
    <div className="flex flex-col gap-8 pt-2" aria-busy="true">
      <div className="h-[68px] w-72 max-w-full animate-pulse rounded-input bg-track sm:h-[78px]" />
      <div className="grid items-start gap-[22px] lg:grid-cols-[200px_minmax(0,1fr)]">
        <div className={cn(block, "hidden h-[320px] lg:block")} />
        <div className={cn(block, "h-[520px]")} />
      </div>
    </div>
  );
}
