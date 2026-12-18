"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { defaultWinterSchedule, winterScheduleActive, validWinterSchedule } from "@/lib/winter-theme";
import { useAuth } from "@/hooks/useAuth";

function point(angle: number, radius: number) {
  return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius];
}

function SnowCrystal({ seed = 0 }: { seed?: number }) {
  const branchCount = 2 + seed % 3;
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {Array.from({ length: 6 }, (_, arm) => {
        const angle = arm * Math.PI / 3 - Math.PI / 2;
        const tip = point(angle, 43);
        return <g key={arm}>
          <path d={`M 50 50 L ${tip.join(" ")}`} />
          {Array.from({ length: branchCount }, (_, branch) => {
            const radius = 15 + branch * 20 / (branchCount - 1);
            const root = point(angle, radius);
            const length = 12 - branch * 2 + seed % 3;
            return [-1, 1].map(side => {
              const a = angle + side * Math.PI / 3;
              return <path key={`${branch}-${side}`} d={`M ${root.join(" ")} l ${Math.cos(a) * length} ${Math.sin(a) * length}`} />;
            });
          })}
        </g>;
      })}
      <polygon points={Array.from({ length: 6 }, (_, i) => point(i * Math.PI / 3, 8).join(",")).join(" ")} />
    </svg>
  );
}

const internalPages = ["/dashboard", "/resources", "/schedule", "/potw", "/contests", "/profile", "/admin"];

export default function WinterTheme({ toggle = false }: { toggle?: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const { authenticated } = useAuth();
  const pathname = usePathname();

  useEffect(() => {
    if (!authenticated) return;
    let schedule = defaultWinterSchedule;
    let active = true;
    const sync = () => {
      const preference = localStorage.getItem("winter-theme");
      setEnabled(preference === null ? winterScheduleActive(schedule) : preference === "on");
    };
    const load = async () => {
      try {
        const response = await fetch("/api/settings/winter-theme", { cache: "no-store" });
        if (response.ok) {
          const data = await response.json();
          if (validWinterSchedule(data.schedule)) schedule = data.schedule;
        }
      } catch { /* Keep the last available schedule. */ }
      if (active) sync();
    };
    sync();
    void load();
    const timer = window.setInterval(load, 60000);
    window.addEventListener("winter-theme", sync);
    window.addEventListener("winter-schedule", load);
    window.addEventListener("storage", sync);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("winter-theme", sync);
      window.removeEventListener("winter-schedule", load);
      window.removeEventListener("storage", sync);
    };
  }, [authenticated]);

  if (toggle) return (
    <label className="flex items-center gap-3 text-sm">
      <span className="w-5 h-5 text-sky-500"><SnowCrystal /></span>
      <span>Winter theme</span>
      <input type="checkbox" checked={enabled} onChange={e => {
        localStorage.setItem("winter-theme", e.target.checked ? "on" : "off");
        window.dispatchEvent(new Event("winter-theme"));
      }} />
      <button type="button" className="text-xs text-neutral-500 underline" onClick={e => {
        e.preventDefault();
        localStorage.removeItem("winter-theme");
        window.dispatchEvent(new Event("winter-theme"));
      }}>Use seasonal default</button>
    </label>
  );

  if (!enabled || !authenticated || !internalPages.some(page => pathname === page || pathname.startsWith(page + "/"))) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 overflow-hidden text-sky-500/25">
      {[[3, 15, 29], [96, 28, 35], [5, 56, 31], [94, 81, 24], [2, 91, 19], [97, 15, 23], [1, 37, 22], [95, 49, 27], [3, 75, 36], [98, 65, 19], [89, 92, 17], [9, 29, 18]].map(([x, y, size], i) => (
        <span key={i} className="absolute" style={{ left: x + "%", top: y + "%", width: size, height: size, transform: `rotate(${i * 17}deg)` }}>
          <SnowCrystal seed={i} />
        </span>
      ))}
    </div>
  );
}
