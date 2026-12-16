import type { Metadata } from "next";
import { paiseToRupeesString } from "@/lib/money";
import { notFound } from "next/navigation";
import { RotateCcw, ShieldCheck, Truck } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { ProductGrid } from "@/components/store/product-card";
import { ProductGallery } from "@/components/store/product-gallery";
import { ProductPurchase } from "@/components/store/product-purchase";
import { RatingStars } from "@/components/store/rating-stars";
import { VegMark } from "@/components/store/veg-mark";
import { formatINR } from "@/lib/money";
import { siteConfig } from "@/lib/site";
import { getProductBySlug, getRelatedProducts } from "@/server/modules/catalog/queries";
import { getStoreSettings } from "@/server/modules/settings/queries";
import { getCurrentUser } from "@/server/modules/auth/session";
import { getOwnReview } from "@/server/modules/catalog/reviews";
import { ReviewForm } from "@/components/store/review-form";
import { productSpecifications } from "@/server/modules/catalog/specifications";

export async function generateMetadata({
  params,
}: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: "Product not found" };
  const description =
    product.seoDescription ?? product.shortDescription ?? product.description.slice(0, 155);
  return {
    title: product.seoTitle ?? product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.name,
      description,
      images: product.images.slice(0, 1).map((i) => ({ url: i.url, alt: i.alt })),
    },
  };
}

export default async function ProductPage({ params, searchParams }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const unavailable = (await searchParams).unavailable === "1";
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const [related, settings, user] = await Promise.all([
    getRelatedProducts(product.id, product.category.id),
    getStoreSettings(),
    getCurrentUser(),
  ]);
  const ownReview = user ? await getOwnReview(user.id, product.id) : null;

  const specs = productSpecifications(product, settings);
  const prices = product.variants.map((v) => v.pricePaise);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription ?? product.description,
    image: product.images.map((i) => new URL(i.url, siteConfig.url).toString()),
    sku: product.variants[0]?.sku,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    category: product.category.name,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: paiseToRupeesString(Math.min(...prices)),
      highPrice: paiseToRupeesString(Math.max(...prices)),
      offerCount: product.variants.length,
      availability: product.variants.some((v) => v.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: new URL(`/product/${product.slug}`, siteConfig.url).toString(),
    },
    ...(product.ratingCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingAverage.toFixed(1),
            reviewCount: product.ratingCount,
          },
        }
      : {}),
  };

  return (
    <div className="container-page py-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Shop", href: "/shop" },
          { label: product.category.name, href: `/category/${product.category.slug}` },
          { label: product.name },
        ]}
      />
      <div className="mt-4 grid grid-cols-1 gap-8 sm:mt-8 sm:gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery
          images={product.images.map((i) => ({
            url: i.url,
            alt: i.alt,
            width: i.width,
            height: i.height,
          }))}
          name={product.name}
        />
        <div className="min-w-0 lg:py-4">
          {product.brand && (
            <p className="text-brand text-xs font-medium tracking-[0.2em] uppercase">
              {product.brand}
            </p>
          )}
          <div className="mt-2 flex items-start gap-3">
            <h1 className="heading-display text-3xl leading-tight sm:text-5xl">{product.name}</h1>
            <VegMark vegetarian={product.isVegetarian} className="mt-3" />
          </div>
          {product.ratingCount > 0 && (
            <a href="#reviews" className="mt-3 inline-flex">
              <RatingStars rating={product.ratingAverage} count={product.ratingCount} />
            </a>
          )}
          {product.shortDescription && (
            <p className="text-muted-foreground mt-3 text-base sm:mt-4 sm:text-lg">
              {product.shortDescription}
            </p>
          )}
          {unavailable && (
            <p
              role="alert"
              className="border-warning/40 bg-warning-soft mt-6 rounded-xl border px-4 py-3 text-sm"
            >
              That quantity isn’t available right now. Please choose another option or quantity.
            </p>
          )}
          <div className="mt-8">
            <ProductPurchase
              product={{ id: product.id, name: product.name }}
              variants={product.variants}
            />
          </div>
          <ul className="bg-card mt-8 grid gap-3 rounded-2xl border p-5 text-sm">
            <li className="flex items-center gap-3">
              <Truck className="text-brand size-4" aria-hidden />
              {settings.freeShippingThresholdPaise !== null
                ? `Free shipping above ${formatINR(settings.freeShippingThresholdPaise)}; otherwise ${formatINR(settings.shippingFlatPaise)}`
                : `Shipping ${formatINR(settings.shippingFlatPaise)} across India`}
            </li>
            {settings.codEnabled && (
              <li className="flex items-center gap-3">
                <ShieldCheck className="text-brand size-4" aria-hidden /> Cash on Delivery available
                on eligible orders
              </li>
            )}
            <li className="flex items-center gap-3">
              <RotateCcw className="text-brand size-4" aria-hidden /> Damaged or wrong item? We
              replace it free
            </li>
          </ul>
          <h2 className="sr-only">Product information</h2>
          <Accordion type="multiple" defaultValue={["description", "info"]} className="mt-8">
            <AccordionItem value="description">
              <AccordionTrigger>Description</AccordionTrigger>
              <AccordionContent className="text-muted-foreground space-y-3 leading-7 break-words whitespace-pre-line">
                {product.description}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="info">
              <AccordionTrigger>Specifications</AccordionTrigger>
              <AccordionContent>
                <table className="w-full text-sm" data-testid="product-specifications">
                  <caption className="sr-only">Specifications of {product.name}</caption>
                  <tbody className="divide-y">
                    {specs.map((row) => (
                      <tr key={row.label} className="align-top">
                        <th
                          scope="row"
                          className="text-muted-foreground w-32 py-2.5 pr-4 text-left font-normal sm:w-40"
                        >
                          {row.label}
                        </th>
                        <td
                          className={
                            row.kind === "mono"
                              ? "py-2.5 font-mono break-all"
                              : "py-2.5 break-words"
                          }
                        >
                          {row.kind === "veg" ? (
                            <span className="flex items-center gap-2">
                              <VegMark vegetarian={product.isVegetarian} /> {row.value}
                            </span>
                          ) : (
                            row.value
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="shipping">
              <AccordionTrigger>Shipping & returns</AccordionTrigger>
              <AccordionContent className="text-muted-foreground leading-7">
                Orders are dispatched within 1–2 business days and delivered in 3–7 business days
                across India. Being food products, items can’t be returned once opened — but if
                anything arrives damaged, leaking or incorrect, tell us within 48 hours and we’ll
                replace or refund it. See our shipping & returns policy for details.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <section id="reviews" className="mt-16 scroll-mt-24 sm:mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="heading-display text-3xl">Customer reviews</h2>
          <ReviewForm slug={product.slug} signedIn={!!user} existing={ownReview} />
        </div>
        {product.reviews.length === 0 ? (
          <p className="text-muted-foreground mt-4">No reviews yet.</p>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {product.reviews.map((r) => (
              <article key={r.id} className="bg-card rounded-2xl border p-6">
                <div className="flex items-center justify-between gap-2">
                  <RatingStars rating={r.rating} />
                  <time
                    className="text-muted-foreground text-xs"
                    dateTime={r.createdAt.toISOString()}
                  >
                    {r.createdAt.toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </time>
                </div>
                {r.title && <h3 className="mt-3 font-medium">{r.title}</h3>}
                <p className="text-muted-foreground mt-2 text-sm leading-6">{r.body}</p>
                <p className="text-muted-foreground mt-4 text-xs">
                  {r.user.name}
                  {r.verifiedPurchase && (
                    <span className="text-success ml-2">· Verified purchase</span>
                  )}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {related.length > 0 && (
        <section className="mt-16 sm:mt-24">
          <h2 className="heading-display mb-8 text-3xl">You may also like</h2>
          <ProductGrid products={related} />
        </section>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </div>
  );
}
