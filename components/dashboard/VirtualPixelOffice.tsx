"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Users, Sparkles, Monitor, Activity, Zap, RefreshCw, Coffee, Award, Play } from "lucide-react";
import type { OnlineLearner } from "@/lib/storage";

interface VirtualPixelOfficeProps {
  learners?: OnlineLearner[];
  onRefresh?: () => void;
}

// Color palette for pixel art sprites
const SCRUB_COLORS = [
  { coat: "#F8FAFC", pants: "#0F172A", hair: "#1E293B", badge: "Dokter Gigi" },
  { coat: "#0284C7", pants: "#0369A1", hair: "#78350F", badge: "Spesialis Ortho" },
  { coat: "#059669", pants: "#047857", hair: "#1F2937", badge: "Spesialis Konservasi" },
  { coat: "#DB2777", pants: "#BE185D", hair: "#9A3412", badge: "Spesialis Pedo" },
  { coat: "#0D9488", pants: "#0F766E", hair: "#111827", badge: "Spesialis Bedah" },
  { coat: "#7C3AED", pants: "#6D28D9", hair: "#374151", badge: "Koas FKG" },
];

export function VirtualPixelOffice({ learners: initialLearners, onRefresh }: VirtualPixelOfficeProps) {
  const learners = initialLearners ?? [];
  const renderingCount = learners.filter((l) => l.status === "rendering").length;
  const [selectedLearner, setSelectedLearner] = useState<OnlineLearner | null>(null);
  const [tickerSecond, setTickerSecond] = useState(0);

  // Update learner activities randomly every 8 seconds for authentic live office feel
  useEffect(() => {
    const timer = setInterval(() => {
      setTickerSecond((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      style={{
        background: "var(--surface, #EBE6DC)",
        borderRadius: "24px",
        border: "2.5px solid #1C2430",
        boxShadow: "5px 5px 0px #1C2430",
        padding: "24px",
        display: "grid",
        gap: "18px",
      }}
    >
      {/* HEADER SECTION */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: "#FFE500",
              border: "2px solid #1C2430",
              boxShadow: "2px 2px 0px #1C2430",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Activity style={{ width: "22px", height: "22px", color: "#1C2430" }} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h2 style={{ fontSize: "20px", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--ink, #1C2430)", margin: 0 }}>
                Kantor Virtual Pixel Art · Studio Live
              </h2>
              <span
                style={{
                  background: "#22C55E",
                  color: "#FFFFFF",
                  fontSize: "10.5px",
                  fontWeight: 900,
                  padding: "2px 8px",
                  borderRadius: "999px",
                  border: "1px solid #1C2430",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#FFFFFF", display: "inline-block" }} />
                REALTIME LIVE
              </span>
            </div>
            <p style={{ fontSize: "13px", color: "var(--muted, #555F6D)", margin: "2px 0 0" }}>
              Monitoring aktivitas dokter & murid yang sedang online, belajar, dan meracik video di platform LMS DentsWeb.
            </p>
          </div>
        </div>

        {/* METRIC PILLS */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ background: "#C3F53C", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800 }}>
            {learners.length} Dokter Online
          </span>
          <span style={{ background: "#5CE1E6", border: "1.5px solid #1C2430", padding: "4px 10px", borderRadius: "8px", fontSize: "12px", fontWeight: 800 }}>
            {renderingCount} Sedang Render
          </span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              style={{
                background: "var(--well, #FFFFFF)",
                border: "1.5px solid #1C2430",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <RefreshCw style={{ width: "12px", height: "12px" }} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* PIXEL ART OFFICE CANVAS ROOM (CLAUDE-OFFICE STYLE) */}
      <div
        style={{
          background: "#241914",
          borderRadius: "18px",
          border: "3px solid #1C2430",
          boxShadow: "inset 4px 4px 0px rgba(0,0,0,0.4), 4px 4px 0px #1C2430",
          padding: "24px 20px",
          position: "relative",
          overflow: "hidden",
          imageRendering: "pixelated",
          fontFamily: "'Courier New', Courier, monospace",
        }}
      >
        {/* RETRO TOP BANNER WALL / WHITEBOARD */}
        <div
          style={{
            background: "#E8DFC8",
            border: "2px solid #5A4332",
            borderRadius: "6px",
            padding: "8px 16px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 4px 0px #1A120B",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ background: "#991B1B", color: "#FFF", padding: "2px 6px", borderRadius: "3px", fontSize: "11px", fontWeight: 900 }}>
              DENTSWEB HQ
            </span>
            <span style={{ fontSize: "12px", fontWeight: 800, color: "#1C2430" }}>
              [PRODUKSI MOTION GIGI V2.3.0] · UPSTASH REDIS CLUSTER: CONNECTED
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "11px", fontWeight: 800, color: "#4B3621" }}>
            <span>☕ Coffee Machine: READY</span>
            <span>⚡ Render Server: ONLINE (60 FPS)</span>
          </div>
        </div>

        {/* WORKSTATIONS GRID OR EMPTY STATE */}
        {learners.length === 0 ? (
          <div
            style={{
              background: "#35251A",
              border: "2px dashed #8B6547",
              borderRadius: "14px",
              padding: "42px 24px",
              textAlign: "center",
              color: "#E8DFC8",
              display: "grid",
              placeItems: "center",
              gap: "10px",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: "#4A3525",
                border: "2px solid #8B6547",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Coffee style={{ width: "22px", height: "22px", color: "#FFE500" }} />
            </div>
            <div style={{ fontSize: "14px", fontWeight: 800, color: "#FFFFFF" }}>
              Belum ada member yang sedang online di studio saat ini.
            </div>
            <div style={{ fontSize: "12px", color: "#C8B6A6", maxWidth: "420px" }}>
              Meja kerja virtual akan otomatis terisi saat member masuk ke portal LMS dan aktif belajar atau merender video.
            </div>
          </div>
        ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "20px",
            position: "relative",
            zIndex: 1,
          }}
        >
          {learners.map((learner, idx) => {
            const colors = SCRUB_COLORS[learner.avatarSeed % SCRUB_COLORS.length];
            const isBobbing = (tickerSecond + idx) % 2 === 0;

            return (
              <div
                key={learner.id}
                onClick={() => setSelectedLearner(learner)}
                style={{
                  background: "#4A3525",
                  border: "2px solid #8B6547",
                  borderRadius: "12px",
                  padding: "16px",
                  boxShadow: "inset 2px 2px 0px #704F35, 3px 3px 0px #150F0B",
                  cursor: "pointer",
                  position: "relative",
                  transition: "transform 0.15s ease",
                }}
              >
                {/* SPEECH / THOUGHT BALLOON */}
                <div
                  style={{
                    background: "#FFFFFF",
                    color: "#1C2430",
                    border: "1.5px solid #1C2430",
                    borderRadius: "8px",
                    padding: "6px 10px",
                    fontSize: "11px",
                    fontWeight: 800,
                    marginBottom: "12px",
                    boxShadow: "2px 2px 0px rgba(0,0,0,0.3)",
                    lineHeight: 1.3,
                    position: "relative",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "4px", marginBottom: "2px", color: colors.coat }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: learner.status === "active" ? "#10B981" : learner.status === "rendering" ? "#F59E0B" : "#94A3B8" }} />
                    <span style={{ fontSize: "10px", fontWeight: 900, textTransform: "uppercase" }}>
                      {learner.status === "active" ? "Belajar" : learner.status === "rendering" ? "Rendering" : "Istirahat"}
                    </span>
                  </div>
                  <span>{learner.currentActivity}</span>
                </div>

                {/* PIXEL WORKSTATION STAGE: DOCTOR SPRITE + COMPUTER */}
                <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", height: "90px" }}>
                  {/* ANIMATED PIXEL DOCTOR SPRITE */}
                  <div
                    style={{
                      transform: isBobbing ? "translateY(-2px)" : "translateY(0px)",
                      transition: "transform 0.2s ease",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                    }}
                  >
                    {/* Head / Hair */}
                    <div
                      style={{
                        width: "22px",
                        height: "18px",
                        background: colors.hair,
                        borderRadius: "4px 4px 2px 2px",
                        boxShadow: "inset 0 -2px 0 #E2B98F",
                        position: "relative",
                      }}
                    >
                      {/* Doctor Stethoscope or Head mirror */}
                      <span style={{ position: "absolute", top: "2px", right: "2px", width: "4px", height: "4px", borderRadius: "50%", background: "#E2E8F0" }} />
                    </div>

                    {/* Face */}
                    <div style={{ width: "18px", height: "10px", background: "#E2B98F", display: "flex", justifyContent: "space-around", padding: "2px 3px" }}>
                      <span style={{ width: "2px", height: "3px", background: "#1C2430" }} />
                      <span style={{ width: "2px", height: "3px", background: "#1C2430" }} />
                    </div>

                    {/* Scrub Body */}
                    <div
                      style={{
                        width: "28px",
                        height: "24px",
                        background: colors.coat,
                        border: "1px solid #1C2430",
                        borderRadius: "2px",
                        position: "relative",
                      }}
                    >
                      {/* Pocket / Stethoscope line */}
                      <span style={{ position: "absolute", left: "6px", top: "4px", width: "6px", height: "2px", background: "#1C2430" }} />
                    </div>

                    {/* Scrub Pants */}
                    <div style={{ display: "flex", gap: "2px" }}>
                      <div style={{ width: "12px", height: "14px", background: colors.pants }} />
                      <div style={{ width: "12px", height: "14px", background: colors.pants }} />
                    </div>
                  </div>

                  {/* PIXEL RETRO COMPUTER DESK */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    {/* CRT Monitor */}
                    <div
                      style={{
                        width: "50px",
                        height: "38px",
                        background: "#D1D5DB",
                        border: "2px solid #374151",
                        borderRadius: "4px",
                        padding: "3px",
                        boxShadow: "inset 0 0 4px #000",
                        position: "relative",
                      }}
                    >
                      {/* Screen */}
                      <div
                        style={{
                          width: "100%",
                          height: "100%",
                          background: learner.status === "rendering" ? "#1E3A8A" : "#064E3B",
                          borderRadius: "2px",
                          display: "grid",
                          placeItems: "center",
                          color: "#C3F53C",
                          fontSize: "8px",
                          fontWeight: 900,
                          letterSpacing: "-0.5px",
                        }}
                      >
                        {learner.status === "rendering" ? "MP4 60%" : "REMOTION"}
                      </div>
                      {/* Power LED */}
                      <span
                        style={{
                          position: "absolute",
                          bottom: "2px",
                          right: "3px",
                          width: "3px",
                          height: "3px",
                          borderRadius: "50%",
                          background: "#22C55E",
                          boxShadow: "0 0 4px #22C55E",
                        }}
                      />
                    </div>

                    {/* Monitor Stand */}
                    <div style={{ width: "14px", height: "6px", background: "#9CA3AF", border: "1px solid #374151" }} />

                    {/* Desk Surface & Keyboard */}
                    <div
                      style={{
                        width: "80px",
                        height: "14px",
                        background: "#8B5A2B",
                        border: "2px solid #4A2E12",
                        borderRadius: "2px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "0 6px",
                      }}
                    >
                      <span style={{ width: "24px", height: "4px", background: "#E5E7EB", borderRadius: "1px" }} />
                      <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#FFFFFF" }} />
                    </div>
                  </div>
                </div>

                {/* DOCTOR NAME FOOTER */}
                <div style={{ marginTop: "12px", paddingTop: "8px", borderTop: "1px dashed rgba(255,255,255,0.15)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ fontSize: "12px", fontWeight: 800, color: "#FFFFFF" }}>{learner.name}</span>
                    <span style={{ display: "block", fontSize: "10px", color: "#CBD5E1" }}>{learner.role}</span>
                  </div>
                  <span style={{ fontSize: "10px", color: "#94A3B8" }}>Meja #{learner.deskId}</span>
                </div>
              </div>
            );
          })}
        </div>
        )}

        {/* BOTTOM FLOOR PERSPECTIVE SHADOW */}
        <div
          style={{
            marginTop: "18px",
            borderTop: "2px solid #5A4332",
            paddingTop: "10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: "#A78B71",
            fontWeight: 700,
          }}
        >
          <span>Kantor Virtual Studio DentsWeb Motion · Style Claude-Office Retro Pixel Engine</span>
          <span>Status Sinkronisasi Upstash Redis: 100% Realtime</span>
        </div>
      </div>

      {/* DETAIL MODAL WHEN LEARNER IS CLICKED */}
      <AnimatePresence>
        {selectedLearner && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              background: "rgba(0,0,0,0.5)",
              display: "grid",
              placeItems: "center",
              padding: "16px",
            }}
            onClick={() => setSelectedLearner(null)}
          >
            <div
              style={{
                background: "var(--surface, #EBE6DC)",
                border: "3px solid #1C2430",
                boxShadow: "6px 6px 0px #1C2430",
                borderRadius: "20px",
                padding: "24px",
                maxWidth: "460px",
                width: "100%",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
                <div>
                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "var(--ink, #1C2430)", margin: 0 }}>
                    {selectedLearner.name}
                  </h3>
                  <span style={{ fontSize: "12px", color: "var(--muted, #555F6D)", fontWeight: 700 }}>
                    {selectedLearner.role} · Meja Kerja #{selectedLearner.deskId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLearner(null)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: "16px",
                    fontWeight: 800,
                    cursor: "pointer",
                    color: "var(--ink)",
                  }}
                >
                  ✕
                </button>
              </div>

              <div style={{ background: "var(--well, #FFFFFF)", border: "1.5px solid #1C2430", borderRadius: "12px", padding: "14px", marginBottom: "16px", fontSize: "13px" }}>
                <div style={{ marginBottom: "8px" }}>
                  <span style={{ fontWeight: 800 }}>Aktivitas Saat Ini:</span>
                  <p style={{ margin: "4px 0 0", color: "#1668E8", fontWeight: 700 }}>{selectedLearner.currentActivity}</p>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#6B7280" }}>
                  <span>Status: <b style={{ color: "#10B981" }}>{selectedLearner.status.toUpperCase()}</b></span>
                  <span>Mulai: {selectedLearner.joinedAt}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLearner(null)}
                style={{
                  width: "100%",
                  background: "#1C2430",
                  color: "#FFFFFF",
                  border: "2px solid #1C2430",
                  padding: "10px",
                  borderRadius: "10px",
                  fontWeight: 800,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Tutup Kartu Murid
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
