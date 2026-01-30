import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

serve(async (req) => {
  /* ---------------- AUTH ---------------- */

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    {
      auth: { persistSession: false },
      global: { headers: { Authorization: authHeader } },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  /* ---------------- FETCH COMPLETED ATTEMPTS ---------------- */

  const { data: attempts, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("id, quiz_id")
    .eq("user_id", user.id)
    .eq("status", "completed");

  if (attemptError) {
    return new Response(attemptError.message, { status: 400 });
  }

  if (!attempts || attempts.length === 0) {
    return new Response(
      JSON.stringify({
        overall: {
          total_quizzes: 0,
          total_questions: 0,
          attempted_questions: 0,
          skipped_questions: 0,
          correct_answers: 0,
          wrong_answers: 0,
          accuracy: 0,
        },
        subjects: [],
      }),
      { status: 200 }
    );
  }

  const attemptIds = attempts.map(a => a.id);
  const quizIds = attempts.map(a => a.quiz_id);

  /* ---------------- QUIZ SNAPSHOT ---------------- */

  const { data: quizQuestions } = await supabase
    .from("quiz_questions")
    .select("quiz_id, question_id")
    .in("quiz_id", quizIds);

  const totalQuestions = quizQuestions?.length ?? 0;

  /* ---------------- ANSWERS ---------------- */

  const { data: answers } = await supabase
    .from("attempt_answers")
    .select("attempt_id, question_id, marks_awarded")
    .in("attempt_id", attemptIds);

  const attemptedQuestions = answers?.length ?? 0;
  const skippedQuestions = totalQuestions - attemptedQuestions;

  const correctAnswers =
    answers?.filter(a => (a.marks_awarded ?? 0) > 0).length ?? 0;

  const wrongAnswers = attemptedQuestions - correctAnswers;

  /* ---------------- QUESTION META ---------------- */

  const { data: questionMeta } = await supabase
    .from("questions")
    .select("id, subject");

  const questionMap = new Map(
    questionMeta?.map(q => [q.id, q]) ?? []
  );

  /* ---------------- SUBJECT-WISE STATS ---------------- */

  const subjectStats: Record<string, any> = {};

  // Total questions per subject
  quizQuestions?.forEach(q => {
    const meta = questionMap.get(q.question_id);
    if (!meta) return;

    if (!subjectStats[meta.subject]) {
      subjectStats[meta.subject] = {
        total_questions: 0,
        attempted_questions: 0,
        skipped_questions: 0,
        correct_answers: 0,
        wrong_answers: 0,
        accuracy: 0,
      };
    }

    subjectStats[meta.subject].total_questions += 1;
  });

  // Attempted / correct / wrong per subject
  answers?.forEach(a => {
    const meta = questionMap.get(a.question_id);
    if (!meta) return;

    const stat = subjectStats[meta.subject];
    stat.attempted_questions += 1;

    if ((a.marks_awarded ?? 0) > 0) {
      stat.correct_answers += 1;
    } else {
      stat.wrong_answers += 1;
    }
  });

  // Skipped + accuracy per subject
  Object.values(subjectStats).forEach(stat => {
    stat.skipped_questions =
      stat.total_questions - stat.attempted_questions;

    stat.accuracy =
      stat.total_questions > 0
        ? Number(
            ((stat.correct_answers / stat.total_questions) * 100).toFixed(2)
          )
        : 0;
  });

  /* ---------------- OVERALL ACCURACY ---------------- */

  const overallAccuracy =
    totalQuestions > 0
      ? Number(((correctAnswers / totalQuestions) * 100).toFixed(2))
      : 0;

  /* ---------------- RESPONSE ---------------- */

  return new Response(
    JSON.stringify({
      overall: {
        total_quizzes: attempts.length,
        total_questions: totalQuestions,
        attempted_questions: attemptedQuestions,
        skipped_questions: skippedQuestions,
        correct_answers: correctAnswers,
        wrong_answers: wrongAnswers,
        accuracy: overallAccuracy,
      },
      subjects: Object.entries(subjectStats).map(
        ([subject, stats]) => ({
          subject,
          ...stats,
        })
      ),
    }),
    {
      headers: { "Content-Type": "application/json" },
      status: 200,
    }
  );
});
