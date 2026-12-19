import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Check,
  CreditCard,
  Landmark,
  Leaf,
  MapPin,
  PackageCheck,
  Quote,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { ProductGrid } from "@/components/store/product-card";
import { SplitHeading } from "@/components/motion/split-heading";
import {
  Shiny,
  Spotlight,
  TiltTile,
  TrustLoop,
  VelocityTicker,
  type TrustItem,
} from "@/components/bits/enhanced";
import { PantryGallery, type PantryPhoto } from "@/components/bits/pantry-gallery";
import { Certifications } from "@/components/store/certifications";
import { RatingStars } from "@/components/store/rating-stars";
import { formatINR } from "@/lib/money";
import { getHomeData } from "@/server/modules/catalog/queries";
import { getStoreSettings } from "@/server/modules/settings/queries";
import { getSiteImages } from "@/server/modules/settings/site-images";
import { siteConfig } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = { alternates: { canonical: "/" } };

function SectionHeading({
  eyebrow,
  title,
  href,
  cta,
}: {
  eyebrow: string;
  title: string;
  href?: string;
  cta?: string;
}) {
  return (
    <div data-reveal className="mb-6 flex items-end justify-between gap-4 sm:mb-10">
      <div>
        <p className="text-brand flex items-center gap-2 text-xs font-semibold tracking-[0.22em] uppercase">
          <span className="bg-leaf h-px w-6" aria-hidden />
          {eyebrow}
        </p>
        <h2 className="heading-display mt-2 text-3xl sm:text-[2.6rem] sm:leading-tight">{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="group text-primary flex shrink-0 items-center gap-1.5 text-sm font-semibold"
        >
          <span className="link-draw">{cta ?? "View all"}</span>
          <span className="bg-primary/10 group-hover:bg-primary group-hover:text-primary-foreground flex size-7 items-center justify-center rounded-full transition-colors duration-300">
            <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}
    </div>
  );
}

const TICKER = ["Spices", "Dry fruits", "Makhana", "Herbal", "Food", "Nuts", "Masalas"];

/** Brand ticker band (CSS marquee, runs on the compositor). */
function Ticker() {
  return <VelocityTicker words={TICKER.join(" · ") + " ·"} fallback={<CssTicker />} />;
}

function CssTicker() {
  const items = [...TICKER, ...TICKER];
  return (
    <div className="marquee-wrap overflow-hidden py-4">
      <div className="marquee">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center">
            {items.map((t, i) => (
              <span
                key={`${copy}-${i}`}
                className="heading-display flex items-center gap-6 px-6 text-xl whitespace-nowrap italic sm:text-2xl"
              >
                {t}
                <Image
                  src="/brand/mark.svg"
                  alt=""
                  width={30}
                  height={20}
                  unoptimized
                  className="h-5 w-auto opacity-80 brightness-0 invert"
                />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [{ categories, featured, bestsellers, newArrivals, testimonials }, settings, site] =
    await Promise.all([getHomeData(), getStoreSettings(), getSiteImages()]);
  // Admin → Site images can replace the hero photo; otherwise a featured product photo is used.
  const productHero = featured.flatMap((p) => p.images.slice(0, 1))[0];
  // One hero photo, shown whole: the frame takes the photo's own shape (portrait 4:5 to wide 2:1).
  const heroImage = site.heroPrimary
    ? {
        url: site.heroPrimary.url,
        alt: site.heroPrimary.alt || "Shayvera Food",
        ratio:
          site.heroPrimary.width && site.heroPrimary.height
            ? Math.min(2, Math.max(0.8, site.heroPrimary.width / site.heroPrimary.height))
            : 0.8,
      }
    : productHero && { ...productHero, ratio: 0.8 };
  const featuredCategories = categories.filter((c) => c.isFeatured).slice(0, 4);
  // Real product photos for the "From our pantry" gallery (one per product, no duplicates).
  const seen = new Set<string>();
  const pantry: PantryPhoto[] = [...featured, ...bestsellers, ...newArrivals]
    .filter((p) => p.images[0] && !seen.has(p.slug) && seen.add(p.slug))
    .slice(0, 8)
    .map((p, i) => ({
      slug: p.slug,
      name: p.name,
      img: p.images[0]!.url,
      alt: p.images[0]!.alt,
      tall: i % 3 === 0,
    }));
  // Only claims the store can stand behind, driven by its settings.
  const trust: TrustItem[] = [
    { label: "Secure payments by Razorpay", icon: <ShieldCheck /> },
    { label: "UPI", icon: <Smartphone /> },
    { label: "Credit & debit cards", icon: <CreditCard /> },
    { label: "Net banking", icon: <Landmark /> },
    ...(settings.codEnabled ? [{ label: "Cash on Delivery", icon: <Banknote /> }] : []),
    ...(settings.freeShippingThresholdPaise !== null
      ? [
          {
            label: `Free shipping over ${formatINR(settings.freeShippingThresholdPaise)}`,
            icon: <Truck />,
          },
        ]
      : []),
    ...(settings.fssaiLicense ? [{ label: "FSSAI licensed", icon: <BadgeCheck /> }] : []),
    { label: "Hygienically packed", icon: <PackageCheck /> },
    { label: "Ships across India", icon: <MapPin /> },
  ];

  return (
    <>
      {/* Hero: an inset deep-green panel with the photo on a cream card. */}
      <section className="container-page pt-4 pb-10 sm:pt-6 sm:pb-14">
        <div
          className={`bg-deep-aura text-deep-foreground relative grid items-center gap-8 overflow-hidden rounded-[2rem] px-5 pt-10 pb-6 sm:px-10 sm:pt-14 sm:pb-10 lg:gap-12 lg:rounded-[2.5rem] lg:px-14 lg:py-14 xl:px-16 ${heroImage && heroImage.ratio > 1.1 ? "lg:grid-cols-[1fr_1.15fr]" : "lg:grid-cols-[1.1fr_1fr]"}`}
        >
          <Image
            src="/brand/mark.svg"
            alt=""
            width={440}
            height={296}
            unoptimized
            className="pointer-events-none absolute -bottom-16 -left-20 w-[360px] opacity-[0.06] brightness-0 invert select-none lg:w-[520px]"
          />
          <div className="relative">
            <p className="animate-fade-up text-leaf inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] whitespace-nowrap uppercase sm:text-[11px] sm:tracking-[0.2em]">
              <span className="bg-leaf size-1.5 rounded-full" aria-hidden />
              Spices · Dry fruits · Makhana · Herbal
            </p>
            <h1 className="reveal-words reveal-words-load heading-display mt-5 text-[2.5rem] leading-[1.05] text-white sm:mt-6 sm:text-6xl xl:text-[4.25rem]">
              <span className="rw" style={{ "--w": 0 } as React.CSSProperties}>
                Rooted in trust,
              </span>{" "}
              <span className="rw" style={{ "--w": 3 } as React.CSSProperties}>
                <em className="text-leaf whitespace-nowrap">crafted with care.</em>
              </span>
            </h1>
            <p
              className="animate-fade-up mt-5 max-w-md text-base leading-7 text-white/75 sm:mt-6 sm:text-lg sm:leading-8"
              style={{ animationDelay: "380ms" }}
            >
              Simple, authentic food made from ingredients we can trust — carefully selected,
              processed with care and hygienically packed for Indian kitchens.
            </p>
            <div
              className="animate-fade-up mt-7 flex flex-wrap gap-3 sm:mt-8"
              style={{ animationDelay: "500ms" }}
            >
              <Link
                href="/shop"
                className="text-deep inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium whitespace-nowrap shadow-sm transition hover:bg-white/90 active:scale-[0.97] sm:px-7 sm:text-[15px] [&_svg]:size-4 [&_svg]:transition-transform hover:[&_svg]:translate-x-1"
              >
                Shop the pantry <ArrowRight />
              </Link>
              <Link
                href="/about"
                className="inline-flex h-12 items-center rounded-full border border-white/30 px-5 text-sm font-medium whitespace-nowrap text-white transition hover:bg-white/10 active:scale-[0.97] sm:px-7 sm:text-[15px]"
              >
                Our promise
              </Link>
            </div>
            <ul
              className="animate-fade-up mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-white/70 sm:mt-10 sm:gap-x-6 sm:text-sm"
              style={{ animationDelay: "620ms" }}
            >
              {[
                "Hygienically packed",
                "Carefully sourced",
                settings.codEnabled ? "Cash on Delivery" : "Secure payments",
              ].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="text-leaf size-4" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          {heroImage && (
            <figure
              className={`mx-auto w-full lg:mr-0 ${heroImage.ratio > 1.1 ? "max-w-xl lg:max-w-none" : "max-w-[17rem] sm:max-w-md"}`}
            >
              <div
                className="relative w-full overflow-hidden rounded-[1.5rem] bg-[#fbf8f1] shadow-2xl shadow-black/25 lg:rounded-[2rem]"
                style={{ aspectRatio: heroImage.ratio }}
              >
                <Image
                  src={heroImage.url}
                  alt={heroImage.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 40vw, (min-width: 640px) 36rem, 100vw"
                  className="object-contain"
                  data-testid="home-primary-hero-image"
                />
              </div>
              <figcaption className="mt-4 flex items-center gap-3 text-[13px] leading-snug text-white/85 italic sm:mt-5 sm:text-sm">
                <Image
                  src="/brand/mark.svg"
                  alt=""
                  width={45}
                  height={30}
                  unoptimized
                  className="h-6 w-auto shrink-0 brightness-0 invert"
                />
                What we wouldn’t feed our own family, we won’t sell to yours.
              </figcaption>
            </figure>
          )}
        </div>
      </section>

      <Ticker />

      {/* Value props */}
      <section className="container-page py-10 sm:py-14">
        <div data-reveal-stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              icon: Truck,
              title: "Free shipping",
              text:
                settings.freeShippingThresholdPaise !== null
                  ? `On orders above ${formatINR(settings.freeShippingThresholdPaise)}`
                  : "Fast delivery across India",
            },
            {
              icon: ShieldCheck,
              title: "Secure payments",
              text: settings.codEnabled
                ? "UPI, cards & Cash on Delivery"
                : "UPI, cards & netbanking",
            },
            {
              icon: RotateCcw,
              title: "Freshness promise",
              text: "Damaged or wrong item? We replace it",
            },
            {
              icon: Leaf,
              title: "Hygienically packed",
              text: "Sourced responsibly, processed carefully",
            },
          ].map(({ icon: Icon, title, text }) => (
            <Spotlight
              key={title}
              className="group flex flex-col items-start gap-3 p-4 sm:flex-row sm:p-5"
            >
              <div className="bg-leaf-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-300">
                <Icon
                  className="size-5 transition-transform duration-500 group-hover:-rotate-12"
                  aria-hidden
                />
              </div>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-muted-foreground mt-0.5 text-sm leading-snug">{text}</p>
              </div>
            </Spotlight>
          ))}
        </div>
      </section>

      {/* Featured categories */}
      {featuredCategories.length > 0 && (
        <section className="container-page pt-2 pb-14 sm:pt-6 sm:pb-20">
          <SectionHeading
            eyebrow="Explore"
            title="Shop by category"
            href="/shop"
            cta="All products"
          />
          <div data-reveal-stagger className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {featuredCategories.map((c) => (
              <TiltTile
                key={c.slug}
                href={`/category/${c.slug}`}
                className="bg-muted relative aspect-[4/5] rounded-3xl"
              >
                {c.imageUrl && (
                  <Image
                    src={c.imageUrl}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 24vw, 48vw"
                    className="zoom-img object-cover"
                  />
                )}
                <div className="from-deep/95 via-deep/60 absolute inset-0 bg-gradient-to-t via-40% to-transparent transition-opacity duration-500 group-hover:opacity-90" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5 text-white sm:p-5">
                  <div className="transition-transform duration-500 ease-[var(--ease-out)] group-hover:-translate-y-1">
                    <h3 className="heading-display text-lg leading-tight sm:text-2xl">{c.name}</h3>
                    <p className="mt-1 text-sm text-white/80">
                      {c._count.products} products
                      <span className="ml-1.5 inline-block -translate-x-1 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100">
                        · Explore
                      </span>
                    </p>
                  </div>
                  <span className="group-hover:bg-brand flex size-8 shrink-0 items-center justify-center rounded-full bg-white/25 transition-[background-color,transform] duration-300 group-hover:-rotate-45 sm:size-9">
                    <ArrowRight className="size-4" aria-hidden />
                  </span>
                </div>
              </TiltTile>
            ))}
          </div>
        </section>
      )}

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="container-page pb-14 sm:pb-20">
          <SectionHeading eyebrow="Curated" title="Our favourites" href="/shop?sort=featured" />
          <ProductGrid products={featured.slice(0, 8)} scroll />
        </section>
      )}

      {/* Promo banner */}
      <section className="container-page pb-14 sm:pb-20">
        <div
          data-reveal
          className="bg-deep-aura text-deep-foreground relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-12 sm:py-14 lg:px-16"
        >
          {site.promoBanner && (
            <>
              <Image
                src={site.promoBanner.url}
                alt=""
                fill
                sizes="(min-width: 1280px) 1216px, 100vw"
                className="object-cover"
              />
              {/* Keeps the offer text legible over any photo. */}
              <div className="from-deep/95 via-deep/80 to-deep/40 absolute inset-0 bg-gradient-to-r" />
            </>
          )}
          <Image
            src="/brand/mark.svg"
            alt=""
            width={440}
            height={296}
            unoptimized
            className="animate-float pointer-events-none absolute -right-16 -bottom-20 w-80 opacity-10 brightness-0 invert select-none sm:w-[26rem]"
          />
          <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-leaf text-xs font-semibold tracking-[0.25em] uppercase">
                Welcome offer
              </p>
              <SplitHeading
                text="10% off your first order"
                className="heading-display mt-3 text-3xl sm:text-5xl"
                splitType="chars"
                effect="rise"
              />
              <p className="mt-4 max-w-md text-white/75">
                Use code{" "}
                <span className="rounded-md border border-dashed border-white/40 bg-white/10 px-2 py-0.5 font-mono font-semibold text-white">
                  <Shiny text="WELCOME10" color="#ffffff" shineColor="#d9ee9c" />
                </span>{" "}
                at checkout on orders above ₹999.
              </p>
            </div>
            <div className="lg:justify-self-end">
              <Button asChild size="lg" variant="brand">
                <Link href="/shop">
                  Start shopping <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Bestsellers & new arrivals */}
      <section className="container-page pb-14 sm:pb-20">
        <SectionHeading eyebrow="Loved by many" title="Bestsellers" href="/shop?sort=bestselling" />
        <ProductGrid products={bestsellers} scroll />
      </section>
      <section className="container-page pb-14 sm:pb-20">
        <SectionHeading eyebrow="Just landed" title="New arrivals" href="/shop?sort=newest" />
        <ProductGrid products={newArrivals} scroll />
      </section>

      {/* From our pantry (React Bits Masonry) */}
      {pantry.length >= 4 && (
        <section className="container-page pb-14 sm:pb-20">
          <SectionHeading
            eyebrow="From our pantry"
            title="A closer look"
            href="/shop"
            cta="Shop all"
          />
          <PantryGallery photos={pantry} />
        </section>
      )}

      {/* Trust strip (React Bits LogoLoop) */}
      <section className="border-y py-6">
        <TrustLoop items={trust} />
      </section>

      {/* Certifications (logos editable in Admin → Site images) */}
      <Certifications />

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="bg-card border-y py-14 sm:py-20">
          <div className="container-page">
            <SectionHeading eyebrow="Kind words" title="From our customers" />
            <div
              data-reveal-stagger
              className={`-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:gap-5 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden ${testimonials.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}
            >
              {testimonials.map((t) => (
                <figure
                  key={t.id}
                  className="lift bg-background hover:border-primary/20 relative flex w-[85%] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border p-6 sm:p-7 md:w-auto"
                >
                  <Quote
                    className="text-leaf/30 absolute -top-2 -right-2 size-24 rotate-12"
                    aria-hidden
                  />
                  <Quote className="text-brand size-6" aria-hidden />
                  <RatingStars rating={t.rating} className="mt-4" />
                  <blockquote className="mt-3 flex-1 text-[15px] leading-7">
                    {t.title && <p className="font-medium">{t.title}</p>}
                    <p className="text-muted-foreground">{t.body}</p>
                  </blockquote>
                  <figcaption className="mt-6 border-t pt-4 text-sm">
                    <span className="font-medium">{t.user.name}</span>
                    <span className="text-muted-foreground"> on </span>
                    <Link href={`/product/${t.product.slug}`} className="link-draw text-primary">
                      {t.product.name}
                    </Link>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="container-page pt-14 sm:pt-20">
        <div
          data-reveal
          className="bg-leaf-soft/60 border-leaf/30 relative mx-auto max-w-4xl overflow-hidden rounded-[2rem] border px-6 py-12 text-center sm:px-12"
        >
          <Image
            src="/brand/mark.svg"
            alt=""
            width={66}
            height={44}
            unoptimized
            className="mx-auto h-11 w-auto"
          />
          <SplitHeading
            text="Recipes & offers from our kitchen"
            className="heading-display mt-4 text-3xl sm:text-4xl"
            splitType="words"
            effect="blur"
            textAlign="center"
            delay={70}
          />
          <p data-reveal data-reveal-delay="250" className="text-muted-foreground mt-3">
            New harvests, simple recipes and members-only offers — once a month.
          </p>
          <div className="mt-6 flex justify-center">
            <NewsletterForm />
          </div>
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Organization",
                name: settings.storeName,
                url: siteConfig.url,
                sameAs: [siteConfig.instagram.url],
                email: settings.supportEmail,
                ...(settings.supportPhone ? { telephone: settings.supportPhone } : {}),
              },
              {
                "@type": "WebSite",
                name: settings.storeName,
                url: siteConfig.url,
                potentialAction: {
                  "@type": "SearchAction",
                  target: `${siteConfig.url}/search?q={search_term_string}`,
                  "query-input": "required name=search_term_string",
                },
              },
            ],
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
