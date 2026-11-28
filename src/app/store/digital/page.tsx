// src/app/store/digital/page.tsx
import type { Metadata } from "next";
import { LanguageProvider } from "@/components/public/LanguageProvider";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import DigitalStoreClient from "./DigitalStoreClient";
import { toDriveImageUrl } from "@/lib/drive-url";

export const revalidate = 60;

function getBaseUrl() {
  if (process.env.NEXTAUTH_URL) {
    return process.env.NEXTAUTH_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

async function getProducts() {
  try {
    const baseUrl = getBaseUrl();
    const res = await fetch(
      `${baseUrl}/api/public/digital-products?limit=100`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return { products: [], categories: [] };
    return await res.json();
  } catch {
    return { products: [], categories: [] };
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { product?: string };
}): Promise<Metadata> {
  const baseUrl = getBaseUrl();
  const productId = searchParams?.product;

  if (!productId) {
    return {
      title: "💎 Digital Products | Click Computer Center",
      description:
        "Instant download digital templates, PSD designs, and files from Click Computer Center.",
      openGraph: {
        title: "💎 Digital Products | Click Computer Center",
        description:
          "Instant download digital templates, PSD designs, and files — Pay once, download immediately.",
        url: `${baseUrl}/store/digital`,
        siteName: "Click Computer Center",
        images: [`${baseUrl}/logo.png`],
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: "💎 Digital Products | Click Computer Center",
        description:
          "Instant download digital templates, PSD designs, and files.",
        images: [`${baseUrl}/logo.png`],
      },
    };
  }

  const data = await getProducts();
  const product = (data.products || []).find(
    (p: any) => String(p.id) === String(productId)
  );

  if (!product) {
    return {
      title: "💎 Digital Products | Click Computer Center",
    };
  }

  const formattedPrice = `${Number(product.price || 0).toLocaleString()} ETB`;
  const title = `💎 ${product.title} — ${formattedPrice} | 💳 Buy & Download`;
  const description = product.description
    ? `${product.description.slice(0, 150)} • Instant Download at Click Computer Center`
    : `💳 Buy & Download ${product.title} (${formattedPrice}) instantly from Click Computer Center.`;

  let rawImage = product.thumbnailImage
    ? toDriveImageUrl(product.thumbnailImage)
    : `${baseUrl}/logo.png`;

  if (rawImage && rawImage.startsWith("/")) {
    rawImage = `${baseUrl}${rawImage}`;
  }

  const productUrl = `${baseUrl}/store/digital?product=${encodeURIComponent(
    String(product.id)
  )}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: productUrl,
      siteName: "Click Computer Center",
      images: [
        {
          url: rawImage,
          width: 1200,
          height: 630,
          alt: product.title,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [rawImage],
    },
  };
}

export default async function DigitalStorePage() {
  const data = await getProducts();
  return (
    <LanguageProvider>
      <PublicNav />
      <DigitalStoreClient
        initialProducts={data.products || []}
        categories={data.categories || []}
      />
      <PublicFooter />
    </LanguageProvider>
  );
}
