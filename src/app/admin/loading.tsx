/**
 * Note: a `loading.tsx` makes its whole subtree stream, which commits HTTP 200
 * before `notFound()` can run — so a missing product renders the 404 page with
 * a 200 status. That's tolerable here (the dashboard is never indexed) but is
 * why there is deliberately NO loading.tsx in the (storefront) group, where a
 * soft 404 would damage search results.
 */
export default function AdminLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <span className="size-6 animate-spin rounded-full border border-line border-t-gold" />
    </div>
  );
}
