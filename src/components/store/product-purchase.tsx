"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { Price } from "@/components/store/price";
import { QuantityStepper } from "@/components/store/quantity-stepper";
import { WishlistButton } from "@/components/store/wishlist";
import { cn } from "@/lib/utils";

type Variant = {
  id: string;
  sku: string;
  name: string;
  options: Record<string, string>;
  pricePaise: number;
  compareAtPricePaise: number | null;
  stock: number;
};

const MAX_PER_LINE = 10;
const OPTION_ORDER = ["Weight", "Flavour", "Colour", "Color", "Material", "Size", "Pack"];

export function ProductPurchase({
  product,
  variants,
}: {
  product: { id: string; name: string };
  variants: Variant[];
}) {
  const router = useRouter();
  const optionNames = useMemo(() => {
    const names: string[] = [];
    for (const v of variants)
      for (const k of Object.keys(v.options)) if (!names.includes(k)) names.push(k);
    // jsonb does not preserve key order; present options in a conventional order.
    const rank = (n: string) => {
      const i = OPTION_ORDER.indexOf(n);
      return i === -1 ? OPTION_ORDER.length : i;
    };
    return names.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  }, [variants]);

  const initial = variants.find((v) => v.stock > 0) ?? variants[0]!;
  const [selected, setSelected] = useState<Record<string, string>>(initial.options);
  const [selectedVariantId, setSelectedVariantId] = useState(initial.id);
  const [qty, setQty] = useState(1);

  // Some catalogs use the variant name (e.g. "100g", "200g") without structured
  // options. In that case there are no option keys to render, so select by name/id.
  const variant =
    optionNames.length === 0
      ? (variants.find((v) => v.id === selectedVariantId) ?? initial)
      : variants.find((v) => optionNames.every((n) => v.options[n] === selected[n]));

  const valuesFor = (name: string) =>
    [...new Set(variants.map((v) => v.options[name]).filter(Boolean))] as string[];

  /** Whether choosing `value` for `name` (keeping other selections) yields an in-stock variant. */
  const available = (name: string, value: string) =>
    variants.some(
      (v) =>
        v.options[name] === value &&
        v.stock > 0 &&
        optionNames.every((n) => n === name || v.options[n] === selected[n]),
    );

  const maxQty = Math.min(MAX_PER_LINE, variant?.stock ?? 0);
  const soldOut = !variant || variant.stock <= 0;

  // On phones, once the buttons have scrolled up out of view, keep price + Add to cart at the bottom.
  const actions = useRef<HTMLDivElement>(null);
  const [pastActions, setPastActions] = useState(false);
  useEffect(() => {
    const el = actions.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setPastActions(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  // Leave room under the page footer while the bar is showing.
  useEffect(() => {
    if (!pastActions || !window.matchMedia("(max-width: 1023px)").matches) return;
    document.body.style.paddingBottom = "5.5rem";
    return () => {
      document.body.style.paddingBottom = "";
    };
  }, [pastActions]);

  return (
    <div className="space-y-6">
      {variant && (
        <Price paise={variant.pricePaise} compareAtPaise={variant.compareAtPricePaise} size="lg" />
      )}
      <p className="text-muted-foreground -mt-4 text-xs">Inclusive of all taxes</p>

      {optionNames.length === 0 && variants.length > 1 && (
        <fieldset>
          <legend className="mb-2.5 text-sm">
            <span className="font-medium">Choose an option</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => {
              const isSelected = variant?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedVariantId(v.id);
                    setQty(1);
                  }}
                  className={cn(
                    "relative rounded-full border px-4 py-2 text-sm transition",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-card hover:border-foreground/40",
                    v.stock <= 0 &&
                      !isSelected &&
                      "text-muted-foreground line-through decoration-1",
                  )}
                >
                  {v.name}
                  {v.stock <= 0 && <span className="sr-only"> (out of stock)</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {optionNames.map((name) => (
        <fieldset key={name}>
          <legend className="mb-2.5 text-sm">
            <span className="font-medium">{name}:</span>{" "}
            <span className="text-muted-foreground">{selected[name]}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {valuesFor(name).map((value) => {
              const isSelected = selected[name] === value;
              const ok = available(name, value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelected((s) => ({ ...s, [name]: value }));
                    setQty(1);
                  }}
                  className={cn(
                    "relative rounded-full border px-4 py-2 text-sm transition",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-card hover:border-foreground/40",
                    !ok && !isSelected && "text-muted-foreground line-through decoration-1",
                  )}
                >
                  {value}
                  {!ok && <span className="sr-only"> (out of stock)</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="text-sm" aria-live="polite">
        {!variant ? (
          <p className="text-muted-foreground">This combination is not available.</p>
        ) : soldOut ? (
          <p className="text-destructive font-medium">Sold out</p>
        ) : variant.stock <= 5 ? (
          <p className="text-brand font-medium">Only {variant.stock} left in stock</p>
        ) : (
          <p className="text-success flex items-center gap-1.5">
            <Check className="size-4" /> In stock, ready to ship
          </p>
        )}
      </div>

      <div ref={actions} className="flex flex-wrap items-center gap-3">
        <QuantityStepper
          value={qty}
          onChange={setQty}
          max={Math.max(1, maxQty)}
          disabled={soldOut}
        />
        <AddToCartButton
          variantId={variant && !soldOut ? variant.id : null}
          quantity={qty}
          disabled={soldOut}
          className="min-w-48 flex-1 sm:flex-none"
          label={soldOut ? "Sold out" : "Add to cart"}
        />
        {/* Buy now checks out only this item; the cart is left untouched. */}
        <Button
          type="button"
          size="lg"
          variant="brand"
          disabled={soldOut || !variant}
          className="min-w-36 flex-1 sm:flex-none"
          onClick={() =>
            variant && router.push(`/checkout?buy=${encodeURIComponent(variant.id)}&qty=${qty}`)
          }
        >
          <Zap /> Buy now
        </Button>
        <WishlistButton productId={product.id} productName={product.name} variant="full" />
      </div>
      {variant && <p className="text-muted-foreground text-xs">SKU: {variant.sku}</p>}

      {pastActions && variant && (
        <div
          className="bg-background/95 animate-in slide-in-from-bottom fixed inset-x-0 bottom-0 z-40 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.15)] backdrop-blur duration-300 lg:hidden"
          data-testid="sticky-purchase"
        >
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {product.name}
                {variant.name && variant.name !== product.name ? ` · ${variant.name}` : ""}
              </p>
              <Price paise={variant.pricePaise} compareAtPaise={variant.compareAtPricePaise} />
            </div>
            <AddToCartButton
              variantId={!soldOut ? variant.id : null}
              quantity={qty}
              disabled={soldOut}
              className="shrink-0"
              label={soldOut ? "Sold out" : "Add to cart"}
            />
          </div>
        </div>
      )}
    </div>
  );
}
