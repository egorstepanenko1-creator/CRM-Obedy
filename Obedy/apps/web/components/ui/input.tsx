"use client";

import * as React from "react";
import { cn } from "../../lib/utils";

function Input(props: React.ComponentProps<"input">) {
  const { className, type, ...rest } = props;
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm outline-none disabled:opacity-50 focus:ring-2 focus:ring-ring",
        className
      )}
      {...rest}
    />
  );
}

export { Input };
