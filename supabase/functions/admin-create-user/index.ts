import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

serve(async (req) => {
  // 1️⃣ Extract Authorization header
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response("Unauthorized", { status: 401 });
  }

  // 2️⃣ Create client WITH auth context correctly bound
  const userClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    {
      auth: {
        persistSession: false, // 🔑 CRITICAL LINE
      },
      global: {
        headers: {
          Authorization: authHeader,
        },
      },
    }
  );

  // 3️⃣ Role check via SECURITY DEFINER function
  const { data: isAdmin, error: roleError } =
    await userClient.rpc("is_tech_admin");

  if (roleError) {
    return new Response(
      `Role check error: ${roleError.message}`,
      { status: 500 }
    );
  }

  if (!isAdmin) {
    return new Response("Forbidden", { status: 403 });
  }

  // 4️⃣ Escalate privileges ONLY after authorization
  const adminClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { email, password, role } = await req.json();

  if (!["student", "teacher", "techAdmin"].includes(role)) {
    return new Response("Invalid role", { status: 400 });
  }

  // 5️⃣ Create auth user
  const { data, error } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    return new Response(error.message, { status: 400 });
  }

  // 6️⃣ Update profile role
  const { error: updateError } = await adminClient
    .from("profiles")
    .update({ role })
    .eq("id", data.user.id);

  if (updateError) {
    return new Response(updateError.message, { status: 400 });
  }

  return new Response(
    JSON.stringify({ success: true }),
    {
      headers: { "Content-Type": "application/json" },
      status: 200,
    }
  );
});
