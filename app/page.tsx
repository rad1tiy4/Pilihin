import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PilihinDashboard } from "@/components/PilihinDashboard";
import { fetchItems } from "@/lib/items";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function DashboardDataLoader() {
  if (!getSupabaseConfig().isConfigured) {
    redirect("/login?config=missing");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const initialItems = await fetchItems(supabase);

  return (
    <PilihinDashboard
      initialItems={initialItems}
      userId={user.id}
      userEmail={user.email ?? ""}
    />
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-6 h-14 w-full animate-pulse rounded-2xl bg-stone-200 dark:bg-zinc-900" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="h-96 animate-pulse rounded-2xl bg-stone-200 dark:bg-zinc-900 md:col-span-5" />
        <div className="h-96 animate-pulse rounded-2xl bg-stone-200 dark:bg-zinc-900 md:col-span-7" />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardDataLoader />
    </Suspense>
  );
}
