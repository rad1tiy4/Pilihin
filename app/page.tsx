import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PilihinDashboard } from "@/components/PilihinDashboard";
import { fetchItems } from "@/lib/items";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function DashboardDataLoader() {
  if (!getSupabaseConfig().isConfigured) {
    redirect("/langsung");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/langsung");
  }

  let initialItems;
  try {
    initialItems = await fetchItems(supabase);
  } catch {
    return (
      <main className="loading">
        <div role="alert" className="text-center">
          <p>Jadwal belum bisa dimuat. Cek koneksi kamu.</p>
          <form action="/" method="get">
            <button type="submit" className="btn light mt-4">
              Coba lagi
            </button>
          </form>
        </div>
      </main>
    );
  }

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
    <div role="status" className="loading">
      Menyiapkan jadwal...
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
