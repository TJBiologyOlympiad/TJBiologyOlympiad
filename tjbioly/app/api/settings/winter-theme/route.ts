import { NextResponse } from "next/server";
import { checkOfficerAccess } from "@/lib/auth";
import { supabase } from "@/lib/db";
import { defaultWinterSchedule, validWinterSchedule } from "@/lib/winter-theme";

const KEY = "winterThemeSchedule";

export async function GET() {
  const { data, error } = await supabase.from("AppSetting").select("value").eq("key", KEY).maybeSingle();
  if (error) return NextResponse.json({ error: "Failed to load winter schedule" }, { status: 500 });
  try {
    const schedule = data ? JSON.parse(data.value) : defaultWinterSchedule;
    return NextResponse.json({ schedule: validWinterSchedule(schedule) ? schedule : defaultWinterSchedule });
  } catch {
    return NextResponse.json({ schedule: defaultWinterSchedule });
  }
}

export async function PUT(request: Request) {
  if (!(await checkOfficerAccess())) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  try {
    const schedule = await request.json();
    if (!validWinterSchedule(schedule)) return NextResponse.json({ error: "Choose valid start and end dates." }, { status: 400 });
    const { error } = await supabase.from("AppSetting").upsert({
      key: KEY,
      value: JSON.stringify({ enabled: schedule.enabled, start: schedule.start, end: schedule.end }),
      updatedAt: new Date().toISOString(),
    });
    if (error) throw error;
    return NextResponse.json({ schedule });
  } catch {
    return NextResponse.json({ error: "Failed to save winter schedule" }, { status: 500 });
  }
}
