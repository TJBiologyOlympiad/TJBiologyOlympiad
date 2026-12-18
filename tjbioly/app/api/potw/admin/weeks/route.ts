import { NextResponse } from "next/server";
import { supabase } from "@/lib/db";
import { getCurrentUser, checkOfficerAccess } from "@/lib/auth";

type WeekRow = {
  id: number;
  topic: string;
  description: string | null;
  published: boolean;
  createdAt: string;
  createdById: number | null;
  POTWProblem?: { count: number }[];
  POTWAttempt?: { count: number }[];
};

export async function GET() {
  if (!(await checkOfficerAccess())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("POTWWeek")
    .select("*, POTWProblem(count), POTWAttempt(count)")
    .order("createdAt", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Failed to fetch weeks" }, { status: 500 });
  }

  const weeks = (data as WeekRow[]).map((w) => ({
    id: w.id,
    topic: w.topic,
    description: w.description,
    published: w.published,
    createdAt: w.createdAt,
    createdById: w.createdById ?? null,
    problemCount: w.POTWProblem?.[0]?.count ?? 0,
    attemptCount: w.POTWAttempt?.[0]?.count ?? 0,
  }));

  return NextResponse.json({ weeks });
}

type ProblemInput = { prompt: string; choices: string[]; correctIndex: number; correctIndices?: number[] | null; multiSelect?: boolean; imageUrl?: string | null };

function validateProblems(problems: unknown): problems is ProblemInput[] {
  if (!Array.isArray(problems) || problems.length === 0) return false;
  return problems.every(
    (p) =>
      p &&
      typeof p.prompt === "string" &&
      p.prompt.trim().length > 0 &&
      Array.isArray(p.choices) &&
      p.choices.length >= 2 &&
      p.choices.every((c: unknown) => typeof c === "string" && c.trim().length > 0) &&
      Number.isInteger(p.correctIndex) &&
      p.correctIndex >= 0 &&
      p.correctIndex < p.choices.length &&
      (!p.multiSelect || (Array.isArray(p.correctIndices) && p.correctIndices.length > 0 && p.correctIndices.every((i: number) => Number.isInteger(i) && i >= 0 && i < p.choices.length))) &&
      (p.imageUrl == null || typeof p.imageUrl === "string")
  );
}

export async function POST(request: Request) {
  const creator = await getCurrentUser();
  if (!creator?.roles.includes("officer")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  try {
    const { topic, description, published, problems } = await request.json();
    if (!topic || typeof topic !== "string" || !topic.trim()) {
      return NextResponse.json({ error: "Topic is required" }, { status: 400 });
    }
    if (!validateProblems(problems)) {
      return NextResponse.json(
        { error: "Each problem needs a prompt, at least 2 choices, and a valid correct choice" },
        { status: 400 }
      );
    }

    const { data: week, error: weekError } = await supabase
      .from("POTWWeek")
      .insert({ topic: topic.trim(), description: description || null, published: !!published, createdById: creator.id })
      .select()
      .single();
    if (weekError) {
      console.error("POTW week insert failed", weekError);
      return NextResponse.json({ error: weekError.code === "PGRST205" ? "POTW database tables have not been installed" : "Failed to create week" }, { status: 500 });
    }

    const { data: insertedProblems, error: problemsError } = await supabase
      .from("POTWProblem")
      .insert(
        (problems as ProblemInput[]).map((p, i) => ({
          weekId: week.id,
          prompt: p.prompt.trim(),
          choices: p.choices.map((c) => c.trim()),
          correctIndex: p.correctIndex,
          multiSelect: !!p.multiSelect,
          correctIndices: p.multiSelect ? p.correctIndices : null,
          imageUrl: p.imageUrl || null,
          orderIndex: i,
        }))
      )
      .select();
    if (problemsError) {
      console.error("POTW problem insert failed", problemsError);
      await supabase.from("POTWWeek").delete().eq("id", week.id);
      return NextResponse.json({ error: problemsError.code === "PGRST205" ? "POTW database tables have not been installed" : "Failed to create week" }, { status: 500 });
    }

    return NextResponse.json({ success: true, week, problems: insertedProblems });
  } catch (error) {
    console.error("POTW week creation failed", error);
    return NextResponse.json({ error: "Failed to create week" }, { status: 500 });
  }
}
