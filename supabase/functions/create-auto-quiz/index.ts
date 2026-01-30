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
    title,
    mode,
    subject,
    grade,
    chapter_number,
    difficulty,
    total_questions,
  } = await req.json();

  /* ---------------- BASIC VALIDATION ---------------- */

  if (!title || !subject || !total_questions) {
    return new Response("Missing required fields", { status: 400 });
  }

  if (!["test", "revision", "multiplayer"].includes(mode)) {
    return new Response("Invalid mode", { status: 400 });
  }

  /* ---------------- ROLE VALIDATION ---------------- */

  if (mode === "multiplayer") {
    const { data: isAdmin } = await supabase.rpc("is_tech_admin");

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .single();

    if (error || (!isAdmin && profile?.role !== "teacher")) {
      return new Response("Forbidden", { status: 403 });
    }
  }

  /* ---------------- CREATE QUIZ ---------------- */

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const timePerQuestion = mode === "test" ? 120 : null;

  const { data: quiz, error: quizError } = await supabase
    .from("quizzes")
    .insert({
      title,
      mode,
      question_selection: "auto",
      subject,
      grade: grade ?? null,
      chapter_number: chapter_number ?? null,
      difficulty: difficulty ?? null,
      total_questions,
      time_per_question: timePerQuestion,
      created_by: user?.id,
    })
    .select()
    .single();

  if (quizError) {
    return new Response(quizError.message, { status: 400 });
  }

  /* ---------------- QUESTION COUNT (SAFE) ---------------- */

  let countQuery = supabase
    .from("questions")
    .select("id", { count: "exact", head: true })
    .ilike("subject", subject.trim())
    .eq("disabled", false);

  if (grade) countQuery = countQuery.eq("grade", grade);
  if (chapter_number) countQuery = countQuery.eq("chapter_number", chapter_number);
  if (difficulty) countQuery = countQuery.eq("difficulty", difficulty);

  const { count } = await countQuery;

  if (!count || count < total_questions) {
    return new Response(
      `Not enough questions available (found ${count ?? 0})`,
      { status: 400 }
    );
  }

  /* ---------------- FETCH QUESTIONS (NO random()) ---------------- */

  let fetchQuery = supabase
    .from("questions")
    .select("id")
    .ilike("subject", subject.trim())
    .eq("disabled", false)
    .limit(total_questions * 2); // fetch extra for shuffle safety

  if (grade) fetchQuery = fetchQuery.eq("grade", grade);
  if (chapter_number) fetchQuery = fetchQuery.eq("chapter_number", chapter_number);
  if (difficulty) fetchQuery = fetchQuery.eq("difficulty", difficulty);

  const { data: questions, error: questionError } = await fetchQuery;

  if (questionError || !questions || questions.length === 0) {
    return new Response("Failed to fetch questions", { status: 400 });
  }

  /* ---------------- RANDOMIZE IN JS (SAFE) ---------------- */

  for (let i = questions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [questions[i], questions[j]] = [questions[j], questions[i]];
  }

  const selectedQuestions = questions.slice(0, total_questions);

  /* ---------------- SNAPSHOT QUESTIONS ---------------- */

  const quizQuestions = selectedQuestions.map((q, index) => ({
    quiz_id: quiz.id,
    question_id: q.id,
    position: index + 1,
  }));

  const { error: insertError } = await supabase
    .from("quiz_questions")
    .insert(quizQuestions);

  if (insertError) {
    return new Response(insertError.message, { status: 400 });
  }

  /* ---------------- RESPONSE ---------------- */

  return new Response(
    JSON.stringify({
      quiz_id: quiz.id,
      mode,
      total_questions: quizQuestions.length,
    }),
    {
      headers: { "Content-Type": "application/json" },
      status: 200,
    }
  );
});
