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

  const { attempt_id } = await req.json();
  if (!attempt_id) {
    return new Response("attempt_id is required", { status: 400 });
  }

  /* ---------------- OWNERSHIP CHECK ---------------- */

  const { data: attempt, error: attemptError } = await supabase
    .from("quiz_attempts")
    .select("id, status")
    .eq("id", attempt_id)
    .single();

  if (attemptError || !attempt) {
    return new Response("Attempt not found", { status: 404 });
  }

  if (attempt.status === "completed") {
    return new Response("Attempt already completed", { status: 400 });
  }

  /* ---------------- SCORE CALCULATION ---------------- */

  const { data: answers, error: answersError } = await supabase
    .from("attempt_answers")
    .select("marks_awarded")
    .eq("attempt_id", attempt_id);

  if (answersError || !answers) {
    return new Response("Failed to calculate score", { status: 400 });
  }

  const score = answers.reduce(
    (sum, row) => sum + (row.marks_awarded ?? 0),
    0
  );

  /* ---------------- COMPLETE ATTEMPT ---------------- */

  const { error: updateError } = await supabase
    .from("quiz_attempts")
    .update({
      score,
      completed_at: new Date().toISOString(),
      status: "completed",
    })
    .eq("id", attempt_id);

  if (updateError) {
    return new Response(updateError.message, { status: 400 });
  }

  /* ---------------- RESPONSE ---------------- */

  return new Response(
    JSON.stringify({ score }),
    {
      headers: { "Content-Type": "application/json" },
      status: 200,
    }
  );
});
