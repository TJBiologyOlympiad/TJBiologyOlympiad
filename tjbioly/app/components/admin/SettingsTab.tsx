"use client";

import { useEffect, useState } from "react";
import { defaultWinterSchedule, winterScheduleActive, type WinterSchedule } from "@/lib/winter-theme";

function MonthDay({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [month, day] = value.split("-").map(Number);
  const daysInMonth = new Date(2024, month, 0).getDate();
  const field = (m: number, d: number) => onChange(`${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  return (
    <fieldset className="space-y-1">
      <legend className="text-sm text-neutral-600">{label}</legend>
      <div className="flex gap-2">
        <select aria-label={label + " month"} className="border border-neutral-300 px-2 py-1.5 text-sm" value={month} onChange={e => {
          const nextMonth = Number(e.target.value);
          field(nextMonth, Math.min(day, new Date(2024, nextMonth, 0).getDate()));
        }}>
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Date(2024, i, 1).toLocaleString("en-US", { month: "long" })}</option>)}
        </select>
        <select aria-label={label + " day"} className="border border-neutral-300 px-2 py-1.5 text-sm" value={day} onChange={e => field(month, Number(e.target.value))}>
          {Array.from({ length: daysInMonth }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </div>
    </fieldset>
  );
}

export default function SettingsTab() {
  const [schedule, setSchedule] = useState<WinterSchedule>(defaultWinterSchedule);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/settings/winter-theme").then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setSchedule(data.schedule);
      setReady(true);
    }).catch(() => setError("Failed to load winter schedule."));
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/settings/winter-theme", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(schedule),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setSchedule(data.schedule);
      window.dispatchEvent(new Event("winter-schedule"));
      setMessage("Settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="border border-neutral-200 p-4 space-y-4">
      <h2 className="font-medium text-neutral-900">Winter theme</h2>
      <p className="text-sm text-neutral-500">Schedule the default winter theme each year. Members can override it in their profile.</p>
      <fieldset disabled={!ready || saving} className="space-y-4 disabled:opacity-60">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={schedule.enabled} onChange={e => setSchedule({ ...schedule, enabled: e.target.checked })} />
          Enable seasonal schedule
        </label>
        <div className="flex flex-wrap gap-4">
          <MonthDay label="Start date" value={schedule.start} onChange={start => setSchedule({ ...schedule, start })} />
          <MonthDay label="End date (inclusive)" value={schedule.end} onChange={end => setSchedule({ ...schedule, end })} />
        </div>
        <p className="text-sm text-neutral-500">Default today: {winterScheduleActive(schedule) ? "On" : "Off"} · Eastern time</p>
        <button className="px-3 py-1.5 text-sm font-semibold bg-sage text-neutral-900" type="submit">{saving ? "Saving…" : "Save settings"}</button>
      </fieldset>
      {message && <p role="status" className="text-sm text-neutral-600">{message}</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
