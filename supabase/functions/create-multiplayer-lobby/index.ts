import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

function generateCode() {
  return Math.random().toString(36).substring(2, 7).toUpperCase();
}

serve(async (req) => {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return new Response("Unauthorized", { status: 401 });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { auth: { persistSession: false }, global: { headers: { Authorization: authHeader } } }
  );

  const { quiz_id } = await req.json();

  // fetch quiz
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("mode")
    .eq("id", quiz_id)
    .single();

  if (!quiz || quiz.mode !== "multiplayer") {
    return new Response("Invalid quiz mode", { status: 400 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const lobby_code = generateCode();

  const { data, error } = await supabase
    .from("multiplayer_lobbies")
    .insert({
      quiz_id,
      lobby_code,
      host_id: user.id,
    })
    .select()
    .single();

  if (error) return new Response(error.message, { status: 400 });

  return new Response(
    JSON.stringify({
      lobby_id: data.id,
      lobby_code: data.lobby_code,
    }),
    { status: 200 }
  );
});
