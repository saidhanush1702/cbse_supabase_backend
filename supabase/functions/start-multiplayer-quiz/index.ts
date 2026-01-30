import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

serve(async (req) => {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return new Response("Unauthorized", { status: 401 });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { lobby_id } = await req.json();

  const { data: lobby } = await supabase
    .from("multiplayer_lobbies")
    .select("quiz_id")
    .eq("id", lobby_id)
    .single();

  const { data: participants } = await supabase
    .from("lobby_participants")
    .select("user_id")
    .eq("lobby_id", lobby_id);

  const startedAt = new Date().toISOString();

  await supabase
    .from("multiplayer_lobbies")
    .update({ status: "started", started_at: startedAt })
    .eq("id", lobby_id);

  for (const p of participants) {
    await supabase.from("quiz_attempts").insert({
      quiz_id: lobby.quiz_id,
      user_id: p.user_id,
      mode: "multiplayer",
      total_questions: 0,
      max_score: 0,
      started_at: startedAt,
    });
  }

  return new Response(
    JSON.stringify({
      started_at: startedAt,
      total_participants: participants.length,
    }),
    { status: 200 }
  );
});
