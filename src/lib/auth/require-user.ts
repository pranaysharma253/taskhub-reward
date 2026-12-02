import { getAuth } from "@/lib/auth/server";
import { db } from "@/lib/db";

export async function requireUser() {
  const { data: session } = await getAuth().getSession();
  const user = session?.user;
  if (!user?.id) return null;
  await db`INSERT INTO public.user_profiles (user_id, display_name)
    VALUES (${user.id}::uuid, ${user.name || ""})
    ON CONFLICT (user_id) DO UPDATE SET display_name = EXCLUDED.display_name, updated_at = now()`;
  const [profile] = await db`SELECT role FROM public.user_profiles WHERE user_id = ${user.id}::uuid LIMIT 1`;
  return { ...user, role: profile?.role ?? "user" };
}

export async function requireAdmin() {
  const user = await requireUser();
  return user?.role === "admin" ? user : null;
}
