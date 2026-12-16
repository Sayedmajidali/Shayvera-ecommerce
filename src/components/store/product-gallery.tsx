"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { siteImageHref } from "@/lib/site-images";

type Img = { url: string; alt: string; width: number | null; height: number | null };

/** Swipe left/right with touch (pointer events; mouse and pen are left to click/zoom). */
function useSwipe(onPrev: () => void, onNext: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "touch") start.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s || e.pointerType !== "touch") return;
      const dx = e.clientX - s.x;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y))
        (dx < 0 ? onNext : onPrev)();
    },
    onPointerCancel: () => {
      start.current = null;
    },
  };
}

function NavButton({
  dir,
  onClick,
  className,
}: {
  dir: "prev" | "next";
  onClick: () => void;
  className?: string;
}) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "prev" ? "Previous image" : "Next image"}
      className={cn(
        "bg-background/95 hover:bg-background text-foreground focus-visible:ring-ring/40 absolute top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-full shadow-sm transition outline-none hover:scale-105 focus-visible:ring-[3px] active:scale-95",
        dir === "prev" ? "left-3" : "right-3",
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}

/**
 * Product images: thumbnails, cross-fade between images, swipe on touch screens, and a fullscreen
 * viewer with previous/next and keyboard navigation.
 */
export function ProductGallery({ images, name }: { images: Img[]; name: string }) {
  const [active, setActive] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const count = images.length;
  const prev = useCallback(() => setActive((i) => (i - 1 + count) % count), [count]);
  const next = useCallback(() => setActive((i) => (i + 1) % count), [count]);
  const swipe = useSwipe(prev, next);
  const current = images[active];
  const thumbs = useRef<HTMLDivElement>(null);

  // Keep the active thumbnail visible in the scrolling strip (without scrolling the page).
  useEffect(() => {
    const strip = thumbs.current;
    const thumb = strip?.children[active] as HTMLElement | undefined;
    if (!strip || !thumb || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({
      left: thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [active]);

  // One frame shape for every image (taken from the first one, kept between portrait 4:5 and
  // landscape 5:4), so the page doesn't jump while swiping between images of different shapes.
  const first = images[0];
  const ratio =
    first?.width && first.height ? Math.min(1.25, Math.max(0.8, first.width / first.height)) : 0.8;

  if (!current) {
    return (
      <div className="bg-muted relative aspect-[4/5] overflow-hidden rounded-3xl">
        <Image
          src={siteImageHref("productPlaceholder")}
          alt={name}
          fill
          unoptimized
          priority
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col-reverse items-start gap-4 md:flex-row">
      {count > 1 && (
        <div
          ref={thumbs}
          className="flex max-w-full snap-x [scrollbar-width:none] gap-2 overflow-x-auto p-1 sm:gap-3 md:flex-col md:overflow-visible md:p-0 [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Product images"
        >
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Show image ${i + 1} of ${count}`}
              onClick={() => setActive(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                  e.preventDefault();
                  next();
                } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                  e.preventDefault();
                  prev();
                }
              }}
              className={cn(
                "relative aspect-[4/5] w-14 shrink-0 snap-start overflow-hidden rounded-xl border-2 transition duration-300 hover:-translate-y-0.5 sm:w-16 md:w-20",
                i === active
                  ? "border-primary ring-primary/20 ring-4"
                  : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      <div
        className="group bg-muted shadow-soft relative aspect-[var(--gallery-aspect)] w-full min-w-0 touch-pan-y overflow-hidden rounded-3xl md:aspect-[4/5] md:flex-1"
        data-testid="gallery-main"
        style={{ "--gallery-aspect": String(ratio) } as React.CSSProperties}
        {...swipe}
      >
        <div
          className="absolute inset-0 cursor-zoom-in"
          onClick={() => setFullscreen(true)}
          aria-hidden
        >
          <Image
            key={current.url}
            src={current.url}
            alt={current.alt || name}
            fill
            priority
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="animate-in fade-in-0 duration-300"
            style={{ objectFit: "contain" }}
          />
        </div>
        {/* Real (non-hidden) image description for assistive technology. */}
        <span className="sr-only">{current.alt || name}</span>
        {count > 1 && (
          <>
            <NavButton
              dir="prev"
              onClick={prev}
              className="[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
            />
            <NavButton
              dir="next"
              onClick={next}
              className="[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
            />
            <p className="bg-background/95 absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums">
              {active + 1} / {count}
            </p>
          </>
        )}
        <button
          type="button"
          onClick={() => setFullscreen(true)}
          aria-label="View images fullscreen"
          className="bg-background/95 hover:bg-background focus-visible:ring-ring/40 absolute right-3 bottom-3 z-10 flex size-10 items-center justify-center rounded-full shadow-sm transition outline-none hover:scale-105 focus-visible:ring-[3px] active:scale-95"
        >
          <Expand className="size-4" aria-hidden />
        </button>
      </div>

      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent
          className="h-dvh max-h-dvh w-screen max-w-none gap-0 rounded-none border-0 bg-black p-0 text-white sm:max-w-none sm:rounded-none [&>button:last-child]:top-4 [&>button:last-child]:right-4 [&>button:last-child]:z-20 [&>button:last-child]:bg-white/10 [&>button:last-child]:p-2 [&>button:last-child]:text-white [&>button:last-child]:opacity-100"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") next();
            else if (e.key === "ArrowLeft") prev();
          }}
          data-testid="gallery-lightbox"
        >
          <DialogTitle className="sr-only">{name} — images</DialogTitle>
          <DialogDescription className="sr-only">
            Use the left and right arrow keys to move between images.
          </DialogDescription>
          <div className="relative flex h-full min-h-0 min-w-0 flex-col" {...swipe}>
            <div className="relative flex-1">
              <Image
                key={current.url}
                src={current.url}
                alt={current.alt || name}
                fill
                sizes="100vw"
                className="animate-in fade-in-0 zoom-in-95 object-contain duration-300"
              />
              {count > 1 && (
                <>
                  <NavButton
                    dir="prev"
                    onClick={prev}
                    className="bg-white/15 text-white hover:bg-white/25"
                  />
                  <NavButton
                    dir="next"
                    onClick={next}
                    className="bg-white/15 text-white hover:bg-white/25"
                  />
                </>
              )}
            </div>
            {count > 1 && (
              <div className="flex [scrollbar-width:none] items-center justify-center-safe gap-2 overflow-x-auto p-4 [&::-webkit-scrollbar]:hidden">
                {images.map((img, i) => (
                  <button
                    key={img.url}
                    type="button"
                    aria-label={`Show image ${i + 1} of ${count}`}
                    aria-pressed={i === active}
                    onClick={() => setActive(i)}
                    className={cn(
                      "relative aspect-[4/5] w-12 shrink-0 overflow-hidden rounded-lg border-2 transition",
                      i === active
                        ? "border-white"
                        : "border-transparent opacity-50 hover:opacity-90",
                    )}
                  >
                    <Image src={img.url} alt="" fill sizes="48px" className="object-cover" />
                  </button>
                ))}
                <span className="ml-3 shrink-0 text-sm text-white/70 tabular-nums">
                  {active + 1} / {count}
                </span>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
