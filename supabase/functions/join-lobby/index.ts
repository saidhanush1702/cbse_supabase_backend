import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

serve(async (req) => {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return new Response("Unauthorized", { status: 401 });

  // 🔹 User client (RLS applies)
  const userClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { auth: { persistSession: false }, global: { headers: { Authorization: authHeader } } }
  );

  // 🔹 Service client (bypasses RLS)
  const adminClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { lobby_code } = await req.json();

  // ✅ Fetch lobby using service role
  const { data: lobby } = await adminClient
    .from("multiplayer_lobbies")
    .select("id, quiz_id, status")
    .eq("lobby_code", lobby_code.trim())
    .single();

  if (!lobby) {
    return new Response("Lobby not found", { status: 404 });
  }

  if (lobby.status !== "waiting") {
    return new Response("Lobby already started or ended", { status: 400 });
  }

  const {
    data: { user },
  } = await userClient.auth.getUser();

  // Insert participant using USER client (RLS enforced)
  const { error } = await userClient
    .from("lobby_participants")
    .insert({
      lobby_id: lobby.id,
      user_id: user.id,
    });

  if (error) return new Response(error.message, { status: 400 });

  return new Response(
    JSON.stringify({
      lobby_id: lobby.id,
      quiz_id: lobby.quiz_id,
    }),
    { status: 200 }
  );
});
