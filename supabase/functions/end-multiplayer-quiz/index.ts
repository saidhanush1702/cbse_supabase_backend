import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

serve(async (req) => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { lobby_id } = await req.json();

  await supabase
    .from("multiplayer_lobbies")
    .update({
      status: "ended",
      ended_at: new Date().toISOString(),
    })
    .eq("id", lobby_id);

  return new Response("Quiz ended", { status: 200 });
});
