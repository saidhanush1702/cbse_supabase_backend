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

  /* ---------------- FETCH QUIZ SCORES ---------------- */

  const { data, error } = await supabase
    .from("quiz_attempts")
    .select(`
      id,
      quiz_id,
      score,
      max_score,
      completed_at,
      quizzes (
        title,
        subject,
        total_questions
      )
    `)
    .eq("user_id", user.id)
    .eq("status", "completed")
    .order("completed_at", { ascending: false });

  if (error) {
    return new Response(error.message, { status: 400 });
  }

  /* ---------------- FORMAT RESPONSE ---------------- */

  const results = data.map((row) => ({
    quiz_id: row.quiz_id,
    title: row.quizzes.title,
    subject: row.quizzes.subject,
    total_questions: row.quizzes.total_questions,
    score: row.score,
    max_score: row.max_score,
    accuracy:
      row.max_score > 0
        ? Number(((row.score / row.max_score) * 100).toFixed(2))
        : 0,
    completed_at: row.completed_at,
  }));

  /* ---------------- RESPONSE ---------------- */

  return new Response(
    JSON.stringify({
      total_quizzes: results.length,
      quizzes: results,
    }),
    {
      headers: { "Content-Type": "application/json" },
      status: 200,
    }
  );
});
