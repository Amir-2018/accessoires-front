"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { apiFetch, ApiError } from "../lib/api";

type ReviewSource = "facebook" | "whatsapp";

type ClientReview = {
  id: string;
  source: ReviewSource;
  imageUrl: string;
  altText: string | null;
};

type GalleryError =
  | { kind: "server" }
  | { kind: "message"; message: string };

function isClientReview(value: unknown): value is ClientReview {
  if (!value || typeof value !== "object") return false;
  const review = value as Record<string, unknown>;
  return typeof review.id === "string"
    && (review.source === "facebook" || review.source === "whatsapp")
    && typeof review.imageUrl === "string"
    && review.imageUrl.length > 0
    && (review.altText === null || typeof review.altText === "string");
}

function getSourceLabel(source: ReviewSource) {
  return source === "facebook" ? "Facebook" : "WhatsApp";
}

export function ClientReviewsGallery() {
  const [reviews, setReviews] = useState<ClientReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<GalleryError | null>(null);
  const [selectedReview, setSelectedReview] = useState<ClientReview | null>(null);

  useEffect(() => {
    let active = true;

    async function loadReviews() {
      try {
        const data = await apiFetch<{ reviews: unknown[] }>("/api/client-reviews");
        if (!Array.isArray(data.reviews)) {
          throw new Error("La réponse du serveur pour les avis clients est invalide.");
        }
        const validReviews = data.reviews.filter(isClientReview);
        if (validReviews.length !== data.reviews.length) {
          throw new Error("La réponse du serveur pour les avis clients est invalide.");
        }
        if (active) setReviews(validReviews);
      } catch (reason) {
        if (active) {
          setError(reason instanceof ApiError && reason.status >= 500
            ? { kind: "server" }
            : { kind: "message", message: reason instanceof Error ? reason.message : "Impossible de charger les avis clients." });
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadReviews();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedReview) return;

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedReview(null);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [selectedReview]);

  return (
    <section className="client-reviews-gallery" aria-labelledby="client-reviews-title">
      <header className="client-reviews-heading">
        <p className="eyebrow">VOS MOTS, NOTRE PLUS BELLE RÉCOMPENSE</p>
        <h1 id="client-reviews-title">Avis clients</h1>
        <p>Découvrez les retours partagés par notre communauté sur Facebook et WhatsApp.</p>
      </header>

      {loading ? <p className="client-reviews-state" role="status">Chargement des avis clients…</p>
        : error ? error.kind === "server" ? (
          <div className="client-reviews-server-error" role="alert">
            <Image src="/server-error.svg" alt="Illustration d’une erreur serveur" width={360} height={250} />
            <h2>Une erreur serveur est survenue</h2>
            <p>Le service est temporairement indisponible. Réessayez dans quelques instants.</p>
          </div>
        ) : <p className="client-reviews-state client-reviews-error" role="alert">{error.message}</p>
          : reviews.length === 0 ? <p className="client-reviews-state">Aucun avis client n’est publié pour le moment.</p>
            : <div className="client-reviews-grid">
              {reviews.map((review) => (
                <article className="client-review-card" key={review.id}>
                  <button
                    className="client-review-image-button"
                    type="button"
                    onClick={() => setSelectedReview(review)}
                    aria-label={`Agrandir la capture d’avis ${getSourceLabel(review.source)}`}
                  >
                    <Image
                      fill
                      unoptimized
                      sizes="(max-width: 600px) 100vw, 33vw"
                      src={review.imageUrl}
                      alt={review.altText || `Capture d’un avis client publié sur ${getSourceLabel(review.source)}`}
                    />
                  </button>
                  <span className={`client-review-source client-review-source-${review.source}`}>
                    {getSourceLabel(review.source)}
                  </span>
                </article>
              ))}
            </div>}

      {selectedReview && (
        <div
          className="client-review-lightbox"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedReview(null);
          }}
        >
          <section className="client-review-lightbox-dialog" role="dialog" aria-modal="true" aria-label={`Avis client ${getSourceLabel(selectedReview.source)}`}>
            <button className="client-review-lightbox-close" type="button" onClick={() => setSelectedReview(null)} autoFocus aria-label="Fermer l’avis">
              ×
            </button>
            <div className="client-review-lightbox-image">
              <Image
                fill
                unoptimized
                sizes="90vw"
                src={selectedReview.imageUrl}
                alt={selectedReview.altText || `Capture d’un avis client publié sur ${getSourceLabel(selectedReview.source)}`}
              />
            </div>
            <span className={`client-review-source client-review-source-${selectedReview.source}`}>
              {getSourceLabel(selectedReview.source)}
            </span>
          </section>
        </div>
      )}
    </section>
  );
}
