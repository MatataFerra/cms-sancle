import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

/** The link preview (WhatsApp, Slack, search): built at build time with the brand fonts. */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#10282e";
const PAGE = "#f2f5f4";
const ACCENT = "#e2622e";
const MUTED = "#4f6468";
const SOFT = "#9fb5b3";

const font = (file: string) => readFile(join(process.cwd(), "src/app/_og", file));

export default async function OpengraphImage() {
  const [display, body, bodyBold] = await Promise.all([
    font("bricolage-800.ttf"),
    font("inter-500.ttf"),
    font("inter-600.ttf"),
  ]);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: PAGE,
        color: INK,
        fontFamily: "Inter",
      }}
    >
      {/* Lifeguard stripe, like the top of every screen. */}
      <div style={{ display: "flex", height: 10 }}>
        {Array.from({ length: 22 }, (_, i) => (
          <div key={i} style={{ width: 28, marginRight: 28, background: ACCENT }} />
        ))}
      </div>
      <div style={{ display: "flex", flex: 1, padding: "64px 72px", gap: 56 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width="64" height="64" viewBox="0 0 48 48">
              <rect width="48" height="48" rx="14" fill={INK} />
              <g
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.2"
                transform="translate(9 9)"
              >
                <path d="M6 15V8l5-3.5L16 8v7" stroke={PAGE} />
                <path d="M16 15V10l4-2.8L24 10v5" stroke={PAGE} />
                <path
                  d="M3 20c2.2 0 2.2-1.6 4.4-1.6S9.6 20 11.8 20s2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6"
                  stroke={PAGE}
                />
                <path
                  d="M3 25c2.2 0 2.2-1.6 4.4-1.6S9.6 25 11.8 25s2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6"
                  stroke={ACCENT}
                />
              </g>
            </svg>
            <div style={{ fontFamily: "Bricolage", fontSize: 40, letterSpacing: -1 }}>Sancle</div>
          </div>
          <div
            style={{
              marginTop: 52,
              fontFamily: "Bricolage",
              fontSize: 66,
              lineHeight: 1.02,
              letterSpacing: -2.5,
            }}
          >
            Tus alquileres de temporada, en orden.
          </div>
          <div style={{ marginTop: 24, fontSize: 27, lineHeight: 1.4, color: MUTED }}>
            Reservas, cobros, gastos y documentos de cada propiedad, para vos y quien te ayuda.
          </div>
          <div style={{ marginTop: "auto", fontSize: 22, fontWeight: 600, color: MUTED }}>
            administratupropiedad.com.ar
          </div>
        </div>

        {/* A booking ticket, the app's signature element. */}
        <div
          style={{
            width: 390,
            alignSelf: "center",
            display: "flex",
            flexDirection: "column",
            background: INK,
            color: PAGE,
            borderRadius: 28,
            padding: "28px 28px 26px",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 15, letterSpacing: 2, color: SOFT }}>ENTRA</div>
              <div style={{ marginTop: 6, fontFamily: "Bricolage", fontSize: 30 }}>sáb 12 dic</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <div style={{ fontSize: 15, letterSpacing: 2, color: SOFT }}>SALE</div>
              <div style={{ marginTop: 6, fontFamily: "Bricolage", fontSize: 30 }}>mar 15 dic</div>
            </div>
          </div>
          <div
            style={{
              marginTop: 24,
              marginBottom: 22,
              borderTop: `3px dashed ${SOFT}`,
              opacity: 0.6,
            }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18 }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 14, letterSpacing: 1.5, color: SOFT }}>TOTAL</div>
              <div style={{ marginTop: 6, fontWeight: 600, fontSize: 24 }}>$ 180.000</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <div style={{ fontSize: 14, letterSpacing: 1.5, color: SOFT }}>SALDO</div>
              <div style={{ marginTop: 6, fontWeight: 600, fontSize: 24, color: "#f6a37f" }}>
                $ 90.000
              </div>
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              top: 100,
              left: -14,
              width: 28,
              height: 28,
              borderRadius: 14,
              background: PAGE,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 100,
              right: -14,
              width: 28,
              height: 28,
              borderRadius: 14,
              background: PAGE,
            }}
          />
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Bricolage", data: display, weight: 800, style: "normal" },
        { name: "Inter", data: body, weight: 500, style: "normal" },
        { name: "Inter", data: bodyBold, weight: 600, style: "normal" },
      ],
    },
  );
}
