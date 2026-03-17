"use client";

import * as React from "react";
import { cn } from "../../lib/utils";

export function SafeAreaContainer({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[480px] px-4 pb-24 pt-4 safe-area-padding", className)}
      {...props}
    >
      {children}
    </div>
  );
}
