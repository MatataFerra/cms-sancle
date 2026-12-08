"use client";

import { create } from "zustand";

import type { MemberRole } from "@/domain/permissions";

import type { Repository } from "./repository";
import { serverRepository } from "./server-repository";

export function useRepository(): Repository {
  return serverRepository;
}

/**
 * Client-only UI state (Zustand). Development uses it to preview what an admin sees;
 * the server still enforces the real role on every action.
 */
type UiState = { roleOverride: MemberRole | null };

export const useUiState = create<UiState>()(() => ({ roleOverride: null }));

export function setRoleOverride(role: MemberRole | null) {
  useUiState.setState({ roleOverride: role });
}
