"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type HeroImage = { url: string; alt?: string };

/** How long each image is held before crossfading to the next. */
const INTERVAL_MS = 5500;

/**
 * Slow crossfading hero images.
 *
 * All images are stacked and cross-faded by opacity rather than swapped, so
 * there is never a blank frame while the next one decodes. Only the first is
 * given `priority`; the rest load lazily since they aren't seen for seconds.
 *
 * Under `prefers-reduced-motion` it settles on the first image and stops — no
 * rotation and no zoom.
 */
export function HeroSlideshow({
  images,
  alt,
}: {
  images: HeroImage[];
  alt: string;
}) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const rotates = images.length > 1 && !reduceMotion;

  useEffect(() => {
    if (!rotates) return;

    const timer = setInterval(
      () => setIndex((current) => (current + 1) % images.length),
      INTERVAL_MS,
    );

    return () => clearInterval(timer);
  }, [rotates, images.length]);

  if (images.length === 0) return null;

  return (
    <div className="absolute inset-0">
      {images.map((image, position) => {
        const active = position === index;

        return (
          <Image
            key={`${image.url}-${position}`}
            src={image.url}
            alt={position === 0 ? alt : ""}
            fill
            priority={position === 0}
            sizes="(max-width: 1024px) 90vw, 42vw"
            className={cn(
              "object-cover transition-opacity duration-[1600ms] ease-[cubic-bezier(0.4,0,0.2,1)]",
              active ? "opacity-100" : "opacity-0",
              // The slow drift only runs on the image currently showing
              active && rotates && "animate-[hero-zoom_9s_ease-out_forwards]",
              !rotates && "animate-[hero-zoom_24s_ease-out_forwards]",
            )}
          />
        );
      })}

      {rotates && (
        <div className="absolute inset-x-0 bottom-5 z-10 flex justify-center gap-2.5">
          {images.map((image, position) => (
            <button
              key={`dot-${image.url}-${position}`}
              type="button"
              onClick={() => setIndex(position)}
              aria-label={`Show image ${position + 1} of ${images.length}`}
              aria-current={position === index}
              className={cn(
                "h-px w-7 transition-colors duration-500",
                position === index ? "bg-gold" : "bg-ivory/30 hover:bg-ivory/60",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
