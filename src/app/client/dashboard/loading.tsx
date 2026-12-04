// src/app/client/dashboard/loading.tsx
export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Hero Skeleton */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-950 via-blue-800 to-sky-600 p-6 sm:p-8 shadow-xl">
        <div className="flex items-center gap-4 animate-pulse">
          <div className="w-20 h-20 rounded-2xl bg-white/20" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-32 bg-white/30 rounded" />
            <div className="h-6 w-48 bg-white/30 rounded" />
            <div className="h-3 w-64 bg-white/20 rounded" />
          </div>
        </div>
      </div>

      {/* Stats Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100" />
            <div className="h-3 w-16 bg-slate-100 rounded mt-2" />
            <div className="h-6 w-12 bg-slate-200 rounded mt-1" />
          </div>
        ))}
      </div>

      {/* Tabs Skeleton */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2">
        <div className="flex gap-2 animate-pulse">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-9 w-24 rounded-xl bg-slate-100"
            />
          ))}
        </div>
      </div>

      {/* Content Skeleton */}
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
            <div className="h-4 w-32 bg-slate-100 rounded mb-4" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 rounded-xl bg-slate-100" />
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
            <div className="h-4 w-40 bg-slate-100 rounded mb-4" />
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100" />
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 animate-pulse">
            <div className="h-4 w-28 bg-slate-100 rounded mb-4" />
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-lg bg-slate-100" />
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400 animate-pulse">
        ዳሽቦርድ በመጫን ላይ...
      </p>
    </div>
  );
}
