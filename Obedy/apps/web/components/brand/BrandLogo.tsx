"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "../../lib/utils";
import { UI_TEXT } from "../../lib/i18n";

const LOGO_SVG = "/brand/logo.svg";
const LOGO_PNG = "/brand/logo.png";

type BrandLogoProps = {
  size?: number;
  showText?: boolean;
  className?: string;
  /** When true, wrap logo (and optional text) in a Link to /menu. Used in Header. */
  asLink?: boolean;
};

export function BrandLogo({
  size = 48,
  showText = false,
  className,
  asLink = false,
}: BrandLogoProps) {
  const [source, setSource] = React.useState<"svg" | "png">("svg");
  const [showPlaceholder, setShowPlaceholder] = React.useState(false);
  const [imageLoaded, setImageLoaded] = React.useState(false);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  const handleError = React.useCallback(() => {
    if (source === "svg") {
      if (imgRef.current) {
        imgRef.current.style.display = "none";
        imgRef.current.src = LOGO_PNG;
      }
      setSource("png");
      setImageLoaded(false);
    } else {
      if (imgRef.current) imgRef.current.style.display = "none";
      setShowPlaceholder(true);
    }
  }, [source]);

  const handleLoad = React.useCallback(() => {
    if (imgRef.current) imgRef.current.style.display = "";
    setImageLoaded(true);
  }, []);

  const imgSrc = source === "svg" ? LOGO_SVG : LOGO_PNG;
  const sizePx = `${size}px`;
  const textSizeClass = size <= 28 ? "text-sm" : size <= 48 ? "text-lg" : "text-2xl";

  const content = (
    <>
      {!showPlaceholder && (
        <img
          ref={imgRef}
          src={imgSrc}
          alt=""
          className={cn("object-contain", !imageLoaded && "opacity-0")}
          style={{ width: sizePx, height: sizePx }}
          onError={handleError}
          onLoad={handleLoad}
        />
      )}
      {showPlaceholder && (
        <div
          className="flex items-center justify-center rounded-full bg-primary/20 text-primary"
          style={{ width: sizePx, height: sizePx }}
          aria-hidden
        >
          <span
            className={cn("font-bold", size <= 28 ? "text-sm" : size <= 48 ? "text-xl" : "text-2xl")}
          >
            Л
          </span>
        </div>
      )}
      {showText && (
        <span className={cn("font-semibold tracking-tight text-foreground", textSizeClass)}>
          {UI_TEXT.brandName}
        </span>
      )}
    </>
  );

  const wrapperClass = cn(
    "flex items-center justify-center gap-2",
    showText && !asLink && "flex-col",
    className
  );

  if (asLink) {
    return (
      <Link
        href="/menu"
        className={cn(wrapperClass, "shrink-0 text-muted-foreground hover:text-foreground")}
      >
        {content}
      </Link>
    );
  }

  return <div className={wrapperClass}>{content}</div>;
}
