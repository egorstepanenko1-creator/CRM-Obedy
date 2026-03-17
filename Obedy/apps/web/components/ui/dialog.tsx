"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogClose = DialogPrimitive.Close;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;

export function DialogOverlay(props: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  const { className, ...rest } = props;
  return <DialogPrimitive.Overlay className={cn("fixed inset-0 z-50 bg-black/50", className)} {...rest} />;
}

export function DialogContent(
  props: React.ComponentProps<typeof DialogPrimitive.Content> & { showCloseButton?: boolean }
) {
  const { className, children, showCloseButton = true, ...rest } = props;
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 border bg-background p-6 shadow-lg rounded-lg",
          className
        )}
        {...rest}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close className="absolute right-4 top-4" aria-label="Закрыть">
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

export function DialogHeader(props: React.ComponentProps<"div">) {
  const { className, ...rest } = props;
  return <div className={cn("flex flex-col gap-2 text-center sm:text-left", className)} {...rest} />;
}

export function DialogFooter(props: React.ComponentProps<"div">) {
  const { className, ...rest } = props;
  return <div className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...rest} />;
}
