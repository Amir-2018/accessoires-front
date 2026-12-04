"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { faPen, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { apiFetch } from "../lib/api";
import { ConfirmDialog } from "./ConfirmDialog";
import { Icon } from "./Icon";

type ReviewSource = "facebook" | "whatsapp";

type ClientReview = {
  id: string;
  source: ReviewSource;
  imageUrl: string;
  altText: string;
  isPublished: boolean;
  consentConfirmedAt: string | null;
  sortOrder: number;
  createdAt: string;
};

type ReviewForm = {
  source: ReviewSource;
  altText: string;
  isPublished: boolean;
  hasConsent: boolean;
  image: File | null;
};

const emptyForm: ReviewForm = {
  source: "facebook",
  altText: "",
  isPublished: false,
  hasConsent: false,
  image: null,
};

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function sortReviews(reviews: ClientReview[]) {
  return [...reviews].sort((first, second) =>
    first.sortOrder - second.sortOrder
    || first.createdAt.localeCompare(second.createdAt)
    || first.id.localeCompare(second.id),
  );
}

export function ClientReviewsAdmin() {
  const [reviews, setReviews] = useState<ClientReview[]>([]);
  const [form, setForm] = useState<ReviewForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reviewToDelete, setReviewToDelete] = useState<ClientReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    apiFetch<{ reviews: ClientReview[] }>("/api/client-reviews/admin")
      .then((data) => {
        if (active) setReviews(sortReviews(data.reviews));
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Impossible de charger les avis clients.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
  }

  function editReview(review: ClientReview) {
    setEditingId(review.id);
    setForm({
      source: review.source,
      altText: review.altText,
      isPublished: review.isPublished,
      hasConsent: Boolean(review.consentConfirmedAt),
      image: null,
    });
    setError("");
    setSuccess("");
  }

  function selectImage(file: File | undefined, input: HTMLInputElement) {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      input.value = "";
      setForm((current) => ({ ...current, image: null, hasConsent: false }));
      setError("Choisissez une image JPEG, PNG ou WebP.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      input.value = "";
      setForm((current) => ({ ...current, image: null, hasConsent: false }));
      setError("La capture ne doit pas dépasser 5 Mo.");
      return;
    }
    setError("");
    setSuccess("");
    setForm((current) => ({ ...current, image: file, hasConsent: false }));
  }

  async function saveReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingId && !form.image) {
      setError("Sélectionnez la capture de l’avis à ajouter.");
      return;
    }
    if (form.isPublished && !form.hasConsent) {
      setError("Confirmez l’autorisation de publier cette capture.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const body = new FormData();
      body.append("source", form.source);
      body.append("altText", form.altText.trim());
      body.append("isPublished", String(form.isPublished));
      body.append("consentConfirmed", String(form.hasConsent));
      body.append("sortOrder", String(reviews.find((review) => review.id === editingId)?.sortOrder ?? 0));
      if (form.image) body.append("image", form.image);

      const isEditing = editingId !== null;
      const data = await apiFetch<{ review: ClientReview }>(
        isEditing ? `/api/client-reviews/${editingId}` : "/api/client-reviews",
        { method: isEditing ? "PATCH" : "POST", body },
      );
      setReviews((current) => sortReviews([
        ...current.filter((review) => review.id !== data.review.id),
        data.review,
      ]));
      resetForm();
      setSuccess(isEditing ? "L’avis client a été modifié." : "L’avis client a été ajouté.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Enregistrement de l’avis impossible.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteReview(review: ClientReview) {
    setError("");
    setSuccess("");
    try {
      await apiFetch(`/api/client-reviews/${review.id}`, { method: "DELETE" });
      setReviews((current) => current.filter((item) => item.id !== review.id));
      if (editingId === review.id) resetForm();
      setSuccess("L’avis client a été supprimé.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Suppression de l’avis impossible.");
    }
  }

  return (
    <div className="view-content knowledge-workspace client-reviews-admin">
      <div className="page-heading">
        <div>
          <p className="eyebrow">BOUTIQUE</p>
          <h1>Avis clients</h1>
          <p className="heading-sub">Ajoutez et gérez les captures partagées sur Facebook ou WhatsApp.</p>
        </div>
        <button className="dark-button" type="button" onClick={resetForm}><Icon icon={faPlus} /> Nouvel avis</button>
      </div>

      {error && <p className="login-error" role="alert">{error}</p>}
      {success && <p className="promotion-success" role="status">{success}</p>}

      <div className="client-reviews-admin-layout">
        <section className="panel client-reviews-admin-list" aria-labelledby="client-reviews-admin-list-title">
          <div className="list-header">
            <strong id="client-reviews-admin-list-title">Captures enregistrées</strong>
            <span className="muted-label">{reviews.length}</span>
          </div>
          {loading ? <p className="support-empty muted-label">Chargement des avis…</p>
            : reviews.length === 0 ? <p className="support-empty muted-label">Aucun avis ajouté.</p>
              : <div className="client-reviews-admin-items">
                {reviews.map((review) => (
                  <article className="client-reviews-admin-item" key={review.id}>
                    <Image
                      className="client-reviews-admin-thumb"
                      src={review.imageUrl}
                      alt={review.altText}
                      width={100}
                      height={130}
                      unoptimized
                    />
                    <div className="client-reviews-admin-item-info">
                      <strong>{review.source === "facebook" ? "Facebook" : "WhatsApp"}</strong>
                      <span className={`client-reviews-admin-status${review.isPublished ? " published" : ""}`}>
                        {review.isPublished ? "Publié" : "Brouillon"}
                      </span>
                      <small>{review.altText}</small>
                    </div>
                    <div className="knowledge-actions">
                      <button className="icon-button" type="button" onClick={() => editReview(review)} aria-label={`Modifier l’avis ${review.altText}`} title="Modifier">
                        <Icon icon={faPen} />
                      </button>
                      <button className="icon-button danger-button" type="button" onClick={() => setReviewToDelete(review)} aria-label={`Supprimer l’avis ${review.altText}`} title="Supprimer">
                        <Icon icon={faTrash} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>}
        </section>

        <form className="panel knowledge-form client-reviews-admin-form" onSubmit={saveReview}>
          <div className="list-header">
            <strong>{editingId ? "Modifier l’avis" : "Ajouter un avis"}</strong>
            {editingId && <button className="outline-button" type="button" onClick={resetForm}>Annuler</button>}
          </div>
          <label className="login-field">
            <span>Source de l’avis</span>
            <select value={form.source} onChange={(event) => {
              const source = event.target.value;
              if (source === "facebook" || source === "whatsapp") setForm((current) => ({ ...current, source }));
            }}>
              <option value="facebook">Facebook</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
          </label>
          <label className="login-field">
            <span>Capture d’écran</span>
            <input required={!editingId} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => selectImage(event.target.files?.[0], event.currentTarget)} />
            {form.image ? <small className="muted-label">{form.image.name}</small>
              : editingId ? <small className="muted-label">Laissez vide pour conserver l’image actuelle.</small>
                : <small className="muted-label">JPEG, PNG ou WebP — 5 Mo maximum.</small>}
          </label>
          <label className="login-field">
            <span>Description accessible de l’image</span>
            <input required maxLength={240} value={form.altText} onChange={(event) => setForm((current) => ({ ...current, altText: event.target.value }))} placeholder="Capture d’un avis client sur Facebook" />
          </label>
          <label className="client-review-publish-option">
            <input type="checkbox" checked={form.isPublished} onChange={(event) => setForm((current) => ({ ...current, isPublished: event.target.checked }))} />
            <span>Afficher dans la galerie publique</span>
          </label>
          <label className="client-review-consent-option">
            <input type="checkbox" checked={form.hasConsent} onChange={(event) => setForm((current) => ({ ...current, hasConsent: event.target.checked }))} />
            <span>Je confirme l’autorisation de publier cette capture. Les numéros, identifiants, photos de profil et autres informations privées sont masqués, sauf consentement explicite.</span>
          </label>
          <button className="dark-button" type="submit" disabled={saving}>
            {saving ? "Enregistrement…" : editingId ? "Enregistrer les modifications" : "Ajouter l’avis"}
          </button>
        </form>
      </div>

      {reviewToDelete && (
        <ConfirmDialog
          title="Supprimer cet avis client ?"
          description="La capture sera retirée de la galerie et supprimée."
          onCancel={() => setReviewToDelete(null)}
          onConfirm={() => {
            const review = reviewToDelete;
            setReviewToDelete(null);
            void deleteReview(review);
          }}
        />
      )}
    </div>
  );
}
