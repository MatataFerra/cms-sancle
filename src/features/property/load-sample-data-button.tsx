"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { resetSampleDataAction } from "@/data/server/actions";

/** Development only: loads the spec sample properties for the signed-in user. */
export function LoadSampleDataButton() {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => {
        start(() => resetSampleDataAction());
      }}
    >
      {pending ? "Cargando…" : "Cargar datos de ejemplo (dev)"}
    </Button>
  );
}
