import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

serve(async (req) => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { lobby_id } = await req.json();

  const { data } = await supabase
    .from("quiz_attempts")
    .select("user_id, score, max_score")
    .eq("mode", "multiplayer")
    .order("score", { ascending: false });

  const leaderboard = data.map((row, index) => ({
    user_id: row.user_id,
    score: row.score,
    max_score: row.max_score,
    rank: index + 1,
  }));

  return new Response(JSON.stringify({ leaderboard }), { status: 200 });
});
