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

  /* ---------------- INPUT ---------------- */

  const { attempt_id, question_id, answer } = await req.json();

  if (!attempt_id || !question_id) {
    return new Response("attempt_id and question_id are required", { status: 400 });
  }

  /* ---------------- ATTEMPT VALIDATION ---------------- */

  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("id, status, started_at, quiz_id")
    .eq("id", attempt_id)
    .single();

  if (attemptError || !attempt) {
    return new Response("Attempt not found", { status: 404 });
  }

  if (attempt.status !== "in_progress") {
    return new Response("Attempt is not active", { status: 400 });
  }

  /* ---------------- TIMER ENFORCEMENT ---------------- */

  const { data: quiz } = await supabase
    .from("quizzes")
    .select("time_per_question, total_questions")
    .eq("id", attempt.quiz_id)
    .single();

  if (quiz?.time_per_question) {
    const allowedSeconds = quiz.time_per_question * quiz.total_questions;
    const elapsedSeconds =
      (Date.now() - new Date(attempt.started_at).getTime()) / 1000;

    if (elapsedSeconds > allowedSeconds) {
      await supabase
        .from("quiz_attempts")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", attempt_id);

      return new Response("Time expired", { status: 403 });
    }
  }

  /* ---------------- FETCH QUESTION ---------------- */

  const { data: question, error: questionError } = await supabase
    .from("questions")
    .select("correct_answer, max_marks")
    .eq("id", question_id)
    .single();

  if (questionError || !question) {
    return new Response("Question not found", { status: 404 });
  }

  /* ---------------- SCORING ---------------- */

  const isCorrect =
    JSON.stringify(answer) === JSON.stringify(question.correct_answer);

  const marks = isCorrect ? question.max_marks : 0;

  /* ---------------- UPSERT ANSWER ---------------- */

  const { error: answerError } = await supabase
    .from("attempt_answers")
    .upsert({
      attempt_id,
      question_id,
      answer,
      is_correct: isCorrect,
      marks_awarded: marks,
    });

  if (answerError) {
    return new Response(answerError.message, { status: 400 });
  }

  /* ---------------- RESPONSE ---------------- */

  return new Response(
    JSON.stringify({ correct: isCorrect, marks }),
    {
      headers: { "Content-Type": "application/json" },
      status: 200,
    }
  );
});
