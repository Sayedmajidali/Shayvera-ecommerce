import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { Price } from "@/components/store/price";
import { RatingStars } from "@/components/store/rating-stars";
import { WishlistButton } from "@/components/store/wishlist";
import { QuickViewButton } from "@/components/store/quick-view-store";
import { Shiny } from "@/components/bits/enhanced";
import { siteImageHref } from "@/lib/site-images";
import type { ProductCardData } from "@/server/modules/catalog/queries";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: ProductCardData;
  priority?: boolean;
  className?: string;
}) {
  const [primary, secondary] = product.images;
  return (
    <article
      className={cn(
        "group lift bg-card hover:border-border relative flex flex-col rounded-2xl border border-transparent p-2 pb-4",
        className,
      )}
      data-testid="product-card"
    >
      {/* Same destination as the title link below: hidden from keyboard and screen readers so each
          product is one tab stop and its name is announced once. */}
      <Link
        href={`/product/${product.slug}`}
        aria-hidden
        tabIndex={-1}
        className="relative block aspect-square overflow-hidden rounded-xl bg-white [mask-image:radial-gradient(white,black)]"
      >
        {primary ? (
          <>
            <Image
              src={primary.url}
              alt={primary.alt || product.name}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
              className="zoom-img object-contain"
            />
            {secondary && (
              <Image
                src={secondary.url}
                alt=""
                fill
                sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
                className="zoom-img bg-white object-contain opacity-0 transition-[opacity,transform] duration-700 group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          // Product without photos: the store's placeholder (Admin → Site images).
          <Image
            src={siteImageHref("productPlaceholder")}
            alt={product.name}
            fill
            unoptimized
            sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw"
            className="zoom-img object-cover"
          />
        )}
        <div className="absolute top-2 left-2 flex flex-col gap-1.5 sm:top-3 sm:left-3">
          {!product.inStock && <Badge variant="secondary">Sold out</Badge>}
          {product.inStock && product.compareAtPaise && <Badge variant="brand">Sale</Badge>}
          {product.inStock && product.isNew && !product.compareAtPaise && (
            <Badge variant="outline" className="bg-card">
              <Shiny text="New" color="#183d2e" shineColor="#a4c848" speed={2.5} />
            </Badge>
          )}
        </div>
        <span className="sr-only">{product.name}</span>
      </Link>
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2 sm:top-5 sm:right-5">
        <WishlistButton productId={product.id} productName={product.name} />
        {/* Revealed on hover/focus with pointer devices; always visible on touch screens. */}
        <div className="flex flex-col items-end gap-2 transition-[opacity,transform] duration-300 ease-[var(--ease-out)] [@media(hover:hover)]:translate-x-2 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:translate-x-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:translate-x-0 [@media(hover:hover)]:group-hover:opacity-100">
          <QuickViewButton slug={product.slug} name={product.name} />
          {product.defaultVariantId && product.inStock && (
            <AddToCartButton
              variantId={product.defaultVariantId}
              compact
              label={`Add ${product.name} to cart`}
              className="shadow-soft"
            />
          )}
        </div>
      </div>
      <div className="mt-2.5 flex flex-1 flex-col gap-1 px-1 sm:mt-3 sm:px-1.5">
        <p className="text-primary text-[11px] font-medium tracking-wider uppercase">
          {product.categoryName}
        </p>
        <h3 className="line-clamp-2 text-sm leading-snug font-medium sm:text-[15px]">
          <Link href={`/product/${product.slug}`} className="link-draw">
            {product.name}
          </Link>
        </h3>
        {product.ratingCount > 0 && (
          <RatingStars rating={product.rating} count={product.ratingCount} />
        )}
        <Price
          paise={product.pricePaise}
          compareAtPaise={product.compareAtPaise}
          from={product.variantCount > 1}
          className="mt-1"
        />
        {product.lowStock && <p className="text-brand text-xs font-medium">Only a few left</p>}
      </div>
    </article>
  );
}

export function ProductGrid({
  products,
  priorityCount = 0,
  heading,
  reveal = true,
  scroll = false,
}: {
  products: ProductCardData[];
  priorityCount?: number;
  /**
   * Screen-reader heading for pages with no visible h2 above the grid (cards use h3 titles, so this
   * keeps the outline h1 → h2 → h3). Omit where the surrounding section already has an h2.
   */
  heading?: string;
  /**
   * Fade cards in as they scroll into view. Off for grids at the top of a page (listings), where
   * the first row is already visible and a fade would only delay the largest paint.
   */
  reveal?: boolean;
  /** Phones: one sideways-scrolling row instead of a tall grid (grid from md up). */
  scroll?: boolean;
}) {
  const grid = (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:grid-cols-3 lg:gap-x-5 lg:gap-y-8 xl:grid-cols-4",
        scroll &&
          "max-md:-mx-4 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-4 max-md:[scrollbar-width:none] max-md:overflow-x-auto max-md:px-4 max-md:pb-2 sm:max-md:-mx-6 sm:max-md:scroll-px-6 sm:max-md:px-6 max-md:[&::-webkit-scrollbar]:hidden",
      )}
      data-reveal-stagger={reveal ? "" : undefined}
    >
      {products.map((p, i) => (
        <ProductCard
          key={p.id}
          product={p}
          priority={i < priorityCount}
          className={scroll ? "max-md:w-[44%] max-md:shrink-0 max-md:snap-start" : undefined}
        />
      ))}
    </div>
  );
  if (!heading) return grid;
  return (
    <>
      <h2 className="sr-only">{heading}</h2>
      {grid}
    </>
  );
}
