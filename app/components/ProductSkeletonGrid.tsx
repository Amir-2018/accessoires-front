export function ProductSkeletonGrid({ label }: { label: string }) {
  return (
    <div className="workflow-grid product-skeleton-grid" role="status" aria-label={label}>
      {Array.from({ length: 6 }, (_, index) => (
        <article className="workflow-card product-skeleton-card" key={index} aria-hidden="true">
          <span className="product-skeleton-block product-skeleton-image" />
          <span className="product-skeleton-block product-skeleton-tag" />
          <span className="product-skeleton-block product-skeleton-title" />
          <span className="product-skeleton-block product-skeleton-description" />
          <span className="product-skeleton-block product-skeleton-description-short" />
          <span className="product-skeleton-block product-skeleton-price" />
          <span className="product-skeleton-block product-skeleton-action" />
        </article>
      ))}
    </div>
  );
}
