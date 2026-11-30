// src/lib/require-client-auth.ts
export async function checkClientAuthOrRedirect(
  router: any,
  currentPath?: string
): Promise<{ authenticated: boolean; customer: any | null }> {
  try {
    const res = await fetch("/api/client/me", { cache: "no-store" });
    const data = await res.json();
    if (data?.authenticated && data?.customer) {
      return { authenticated: true, customer: data.customer };
    }
  } catch {
    // fallback to redirect
  }

  const nextUrl =
    currentPath ||
    (typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "/store");
  router.push(`/client/login?next=${encodeURIComponent(nextUrl)}`);
  return { authenticated: false, customer: null };
}
