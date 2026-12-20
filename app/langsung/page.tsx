import { Suspense } from "react";
import { PilihinDashboard } from "@/components/PilihinDashboard";
export default function Guest() {
  return (
    <Suspense
      fallback={
        <p role="status" className="loading">
          Menyiapkan jadwal...
        </p>
      }
    >
      <PilihinDashboard userId={null} userEmail="" initialItems={[]} />
    </Suspense>
  );
}
