 "use client";

 import type { ReactNode } from "react";
 import { useEffect } from "react";
 import { useRouter, usePathname } from "next/navigation";
 import { DevBanner } from "../../components/DevBanner";
 import { ApiRequiredScreen } from "../../components/ApiRequiredScreen";
 import { AdminLayout } from "../../components/admin/AdminLayout";
 import { useAuth } from "../../lib/auth";
 import { USE_MOCK } from "../../lib/publicApi";

 export default function AdminRootLayout({ children }: { children: ReactNode }) {
   const { token, loading } = useAuth();
   const router = useRouter();
   const pathname = usePathname();

   if (USE_MOCK) {
     return (
       <div className="space-y-4">
         <DevBanner />
         <ApiRequiredScreen />
       </div>
     );
   }

   useEffect(() => {
     if (!loading && !token && pathname !== "/admin/login") {
       router.replace("/admin/login");
     }
   }, [loading, token, pathname, router]);

   const isLogin = pathname === "/admin/login";

   if (!loading && !token && pathname !== "/admin/login") {
     return (
       <div className="flex min-h-screen items-center justify-center px-4 text-sm text-muted-foreground">
         Переходим на экран входа…
       </div>
     );
   }

   return (
     <div className="min-h-screen">
       <DevBanner />
       {isLogin ? children : <AdminLayout>{children}</AdminLayout>}
     </div>
   );
 }

