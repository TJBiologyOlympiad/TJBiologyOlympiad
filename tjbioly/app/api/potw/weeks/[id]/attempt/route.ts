import { NextResponse } from "next/server";
import { supabase } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

type SubmittedAnswer = { problemId: number; selectedIndex: number; selectedIndices?: number[] };

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const weekId = Number(id);
    const { answers, violationCount, awayMs, durationMs, copyCount, pasteCount } = await request.json();

    const { data: week } = await supabase
      .from("POTWWeek")
      .select("id, published")
      .eq("id", weekId)
      .maybeSingle();
    if (!week || !week.published) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const { data: existing } = await supabase
      .from("POTWAttempt")
      .select("id")
      .eq("weekId", weekId)
      .eq("userId", user.id)
      .maybeSingle();
    if (existing) {
      return NextResponse.json({ error: "Already attempted" }, { status: 409 });
    }

    // Grade server-side — never trust client-submitted correctness.
    const { data: problems, error: problemsError } = await supabase
      .from("POTWProblem")
      .select("id, prompt, choices, correctIndex, correctIndices, multiSelect, imageUrl, orderIndex")
      .eq("weekId", weekId)
      .order("orderIndex");
    if (problemsError || !problems || problems.length === 0) {
      return NextResponse.json({ error: "No problems found for this week" }, { status: 404 });
    }

    const submitted = new Map(
      (Array.isArray(answers) ? (answers as SubmittedAnswer[]) : []).map((a) => [a.problemId, a])
    );

    const gradedAnswers = problems.map((p) => {
      const answer = submitted.get(p.id);
      const selectedIndices = Array.isArray(answer?.selectedIndices) ? [...new Set(answer.selectedIndices.filter(i => Number.isInteger(i) && i >= 0 && i < p.choices.length))] : Number.isInteger(answer?.selectedIndex) ? [answer!.selectedIndex] : [];
      const selectedIndex = selectedIndices[0] ?? -1;
      const correctIndices: number[] = p.multiSelect ? p.correctIndices : [p.correctIndex];
      return {
        problemId: p.id,
        selectedIndex,
        selectedIndices,
        correct: selectedIndices.length === correctIndices.length && correctIndices.every(i => selectedIndices.includes(i)),
      };
    });

    const score = gradedAnswers.filter((a) => a.correct).length;
    const totalProblems = problems.length;

    const { data: attempt, error: insertError } = await supabase
      .from("POTWAttempt")
      .insert({
        weekId,
        userId: user.id,
        score,
        totalProblems,
        answers: gradedAnswers,
        violationCount: Number.isFinite(violationCount) ? Math.max(0, Math.trunc(violationCount)) : 0,
        awayMs: Number.isFinite(awayMs) ? Math.max(0, Math.trunc(awayMs)) : 0,
        durationMs: Number.isFinite(durationMs) ? Math.max(0, Math.min(2147483647, Math.trunc(durationMs))) : 0,
        copyCount: Number.isFinite(copyCount) ? Math.max(0, Math.min(2147483647, Math.trunc(copyCount))) : 0,
        pasteCount: Number.isFinite(pasteCount) ? Math.max(0, Math.min(2147483647, Math.trunc(pasteCount))) : 0,
      })
      .select()
      .single();
    if (insertError) throw insertError;

    return NextResponse.json({
      success: true,
      score,
      totalProblems,
      answers: gradedAnswers,
      problems,
      submittedAt: attempt.submittedAt,
    });
  } catch {
    return NextResponse.json({ error: "Failed to submit attempt" }, { status: 500 });
  }
}
