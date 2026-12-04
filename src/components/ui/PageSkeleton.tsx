export function PageSkeleton({
  variant = "table",
}: {
  variant?: "dashboard" | "table" | "form" | "detail"
}) {
  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10 animate-title-slide">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-7 w-56 rounded-xl skeleton-shimmer" />
          <div className="h-3.5 w-80 max-w-full rounded-lg skeleton-shimmer" />
        </div>
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
          <div className="h-9 w-32 rounded-xl skeleton-shimmer" />
        </div>
      </div>

      {/* KPI Row */}
      {(variant === "dashboard" || variant === "table") && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3 shadow-2xs"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 rounded-md skeleton-shimmer" />
                <div className="h-9 w-9 rounded-xl skeleton-shimmer" />
              </div>
              <div className="h-8 w-20 rounded-lg skeleton-shimmer" />
              <div className="h-3 w-32 rounded-md skeleton-shimmer" />
            </div>
          ))}
        </div>
      )}

      {/* Main Content Block */}
      {variant === "dashboard" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <div className="h-5 w-44 rounded-lg skeleton-shimmer" />
            <div className="h-64 w-full rounded-xl skeleton-shimmer" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <div className="h-5 w-36 rounded-lg skeleton-shimmer" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 w-full rounded-xl skeleton-shimmer" />
            ))}
          </div>
        </div>
      )}

      {variant === "table" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="h-9 w-64 rounded-xl skeleton-shimmer" />
            <div className="flex gap-2">
              <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
              <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
            </div>
          </div>
          <div className="divide-y divide-slate-100 p-4 space-y-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4 pt-3 first:pt-0">
                <div className="h-4 w-24 rounded-md skeleton-shimmer shrink-0" />
                <div className="h-4 flex-1 rounded-md skeleton-shimmer" />
                <div className="h-6 w-20 rounded-full skeleton-shimmer shrink-0" />
                <div className="h-4 w-24 rounded-md skeleton-shimmer shrink-0 hidden sm:block" />
              </div>
            ))}
          </div>
        </div>
      )}

      {variant === "form" && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 max-w-4xl space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-3.5 w-28 rounded-md skeleton-shimmer" />
                <div className="h-11 w-full rounded-xl skeleton-shimmer" />
              </div>
            ))}
          </div>
          <div className="h-32 w-full rounded-2xl skeleton-shimmer" />
          <div className="flex justify-end gap-3 pt-2">
            <div className="h-10 w-24 rounded-xl skeleton-shimmer" />
            <div className="h-10 w-36 rounded-xl skeleton-shimmer" />
          </div>
        </div>
      )}

      {variant === "detail" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
            <div className="h-6 w-52 rounded-lg skeleton-shimmer" />
            <div className="grid grid-cols-2 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-xl skeleton-shimmer" />
              ))}
            </div>
            <div className="h-40 rounded-xl skeleton-shimmer" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
            <div className="h-5 w-36 rounded-lg skeleton-shimmer" />
            <div className="h-44 rounded-xl skeleton-shimmer" />
            <div className="h-10 rounded-xl skeleton-shimmer" />
          </div>
        </div>
      )}
    </div>
  )
}
