"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/admin/dashboard");
  }, [router]);
  return (
    <div className="flex min-h-[200px] items-center justify-center text-slate-500">
      Перенаправление…
    </div>
  );
}
