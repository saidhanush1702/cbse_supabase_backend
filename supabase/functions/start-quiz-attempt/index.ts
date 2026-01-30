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

  const { quiz_id } = await req.json();
  if (!quiz_id) {
    return new Response("quiz_id is required", { status: 400 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new Response("Unauthorized", { status: 401 });
  }

  /* ---------------- FETCH QUIZ ---------------- */

  const { data: quiz, error: quizError } = await supabase
    .from("quizzes")
    .select("id, mode, total_questions")
    .eq("id", quiz_id)
    .single();

  if (quizError || !quiz) {
    return new Response("Quiz not found", { status: 404 });
  }

  /* ---------------- CREATE ATTEMPT ---------------- */

  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .insert({
      quiz_id,
      user_id: user.id,
      mode: quiz.mode,
      total_questions: quiz.total_questions,
      max_score: quiz.total_questions,
    })
    .select()
    .single();

  if (attemptError) {
    return new Response(attemptError.message, { status: 400 });
  }

  /* ---------------- RESPONSE ---------------- */

  return new Response(
    JSON.stringify(attempt),
    {
      headers: { "Content-Type": "application/json" },
      status: 200,
    }
  );
});
