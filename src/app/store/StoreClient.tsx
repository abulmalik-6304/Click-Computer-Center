// src/app/store/StoreClient.tsx
"use client";

import { useMemo, useState } from "react";
import ProductCard from "@/components/public/ProductCard";
import WebProductDetailModal, {
  WebStoreProduct,
} from "@/components/store/WebProductDetailModal";

interface WebProduct {
  id: string;
  itemId: string;
  name: string;
  price: number;
  description: string;
  image: string;
  category: string;
  code?: string;
  unitType?: string;
  stock: number;
  featured: boolean;
  displayOrder?: number;
  addedAt?: string;
}

export default function StoreClient({
  initialProducts,
  categories,
  whatsappNumber = "",
}: {
  initialProducts: WebProduct[];
  categories: string[];
  whatsappNumber?: string;
}) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedProduct, setSelectedProduct] = useState<WebProduct | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return initialProducts.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.code || "").toLowerCase().includes(q);
      const matchCat =
        categoryFilter === "all" ||
        p.category.toLowerCase() === categoryFilter.toLowerCase();
      return matchQ && matchCat;
    });
  }, [initialProducts, search, categoryFilter]);

  const modalProduct: WebStoreProduct | null = useMemo(() => {
    if (!selectedProduct) return null;
    return {
      webProductId: selectedProduct.id,
      itemId: selectedProduct.itemId,
      displayName: selectedProduct.name,
      displayPrice: selectedProduct.price,
      showOnWeb: true,
      featured: selectedProduct.featured,
      webDescription: selectedProduct.description,
      webImage: selectedProduct.image,
      displayOrder: selectedProduct.displayOrder ?? 999,
      addedAt: selectedProduct.addedAt ?? "",
      category: selectedProduct.category,
      itemCode: selectedProduct.code,
      stock: selectedProduct.stock,
      unitType: selectedProduct.unitType,
    };
  }, [selectedProduct]);

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-900 to-emerald-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl sm:text-4xl font-bold">🛒 Store</h1>
          <p className="mt-2 text-slate-300">
            Browse our selection of quality products — tap any item for details
            and WhatsApp ordering
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Filters */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search products…"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                categoryFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              All ({initialProducts.length})
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  categoryFilter === cat
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Products grid */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-4xl mb-3">📦</p>
            <p className="text-slate-500">No products found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((p) => (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedProduct(p)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedProduct(p);
                  }
                }}
                className="cursor-pointer rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <ProductCard product={p} />
              </div>
            ))}
          </div>
        )}
      </div>

      {modalProduct && (
        <WebProductDetailModal
          product={modalProduct}
          whatsappNumber={
            whatsappNumber || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || ""
          }
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </main>
  );
}
