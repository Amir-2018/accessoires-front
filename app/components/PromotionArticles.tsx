"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Article } from "../interfaces/Article";
import { apiFetch } from "../lib/api";
import { discountedUnitPrice, isPromotionInDateRange } from "../lib/promotions";
import { formatPrice } from "../lib/store";
import { useToast } from "../lib/useToast";
import { ProductSkeletonGrid } from "./ProductSkeletonGrid";
import { faCartShopping, faMinus, faPlus } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "./Icon";

const CART_STORAGE_KEY = "zen:cart";

type SavedCart = {
  cart: Record<string, number>;
  articles: Article[];
};

type ArticlePage = {
  articles: Article[];
  pagination: { totalPages: number };
};

export function PromotionArticles({ slug }: { slug: string }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const { showToast } = useToast();

  useEffect(() => {
    function readCart() {
      try {
        const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? "null") as Partial<SavedCart> | null;
        setCart(parsed?.cart && typeof parsed.cart === "object" ? parsed.cart : {});
      } catch {
        setCart({});
      }
    }

    readCart();
    window.addEventListener("storage", readCart);
    window.addEventListener("zen:cart-updated", readCart);
    return () => {
      window.removeEventListener("storage", readCart);
      window.removeEventListener("zen:cart-updated", readCart);
    };
  }, []);

  function changeQty(article: Article, delta: number) {
    let saved: SavedCart | null = null;
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? "null") as Partial<SavedCart> | null;
      if (parsed?.cart && typeof parsed.cart === "object" && Array.isArray(parsed.articles)) saved = parsed as SavedCart;
    } catch {
      saved = null;
    }

    const currentCart = saved?.cart ?? {};
    const nextQty = Math.max(0, Math.min(article.stock, (currentCart[article.id] ?? 0) + delta));
    const nextCart = { ...currentCart, [article.id]: nextQty };
    const nextArticles = new Map((saved?.articles ?? []).map((savedArticle) => [savedArticle.id, savedArticle]));
    if (nextQty > 0) nextArticles.set(article.id, article);
    else nextArticles.delete(article.id);

    if (Object.values(nextCart).every((quantity) => quantity <= 0)) {
      localStorage.removeItem(CART_STORAGE_KEY);
      setCart({});
    } else {
      const nextSavedCart: SavedCart = { cart: nextCart, articles: Array.from(nextArticles.values()) };
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(nextSavedCart));
      setCart(nextCart);
    }
    window.dispatchEvent(new Event("zen:cart-updated"));
  }

  const cartCount = Object.values(cart).reduce((total, quantity) => total + Math.max(0, quantity), 0);

  useEffect(() => {
    let active = true;

    async function loadArticles() {
      setLoading(true);
      setError("");
      setArticles([]);
      try {
        // hello world
        const firstPage = await apiFetch<ArticlePage>(`/api/articles?promotion=${encodeURIComponent(slug)}&page=1&pageSize=24`);
        const remainingPages = await Promise.all(
          Array.from({ length: Math.max(0, firstPage.pagination.totalPages - 1) }, (_, index) =>
            apiFetch<ArticlePage>(`/api/articles?promotion=${encodeURIComponent(slug)}&page=${index + 2}&pageSize=24`),
          ),
        );
        if (active) setArticles([...firstPage.articles, ...remainingPages.flatMap((page) => page.articles)]);
      } catch (reason) {
        const errorMessage = reason instanceof Error ? reason.message : "Impossible de charger les articles de cette promotion.";
        if (active) {
          setError(errorMessage);
          showToast(errorMessage, "error", 6000);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadArticles();
    return () => { active = false; };
  }, [slug]);

  const groupedArticles = articles.reduce<Map<string, Article[]>>((groups, article) => {
    const categoryArticles = groups.get(article.categorie) ?? [];
    categoryArticles.push(article);
    groups.set(article.categorie, categoryArticles);
    return groups;
  }, new Map());
  const categories = [...groupedArticles.keys()].sort((first, second) => first.localeCompare(second, "fr"));

  return (
    <section className="promotion-articles" aria-labelledby="promotion-articles-heading">
      <div className="catalogue-category-heading">
        <div><h2 id="promotion-articles-heading">Articles de cette promotion</h2></div>
        <div className="heading-actions">
          {!loading && !error && <span>{articles.length} article{articles.length === 1 ? "" : "s"}</span>}
          <Link className="outline-button" href="/?view=panier"><Icon icon={faCartShopping} /> Voir le panier ({cartCount})</Link>
        </div>
      </div>
      {loading ? <ProductSkeletonGrid label="Chargement des articles de la promotion" />
        : error ? <p className="login-error" role="alert">{error}</p>
          : articles.length === 0 ? <p className="support-empty muted-label">Aucun article n’est associé à cette promotion.</p>
            : categories.map((category) => (
              <section className="catalogue-category-group" key={category}>
                <div className="catalogue-category-heading"><h3>{category}</h3><span>{groupedArticles.get(category)?.length ?? 0} article(s)</span></div>
                <div className="workflow-grid">
                  {groupedArticles.get(category)?.map((article) => {
                    const promotion = article.promotion && isPromotionInDateRange(article.promotion) ? article.promotion : null;
                    return (
                      <article className="workflow-card promotion-product-card" key={article.id}>
                        {article.image && <img className="catalogue-image" src={article.image} alt={article.nom} />}
                        <span className="workflow-tag">{article.categorie}</span>
                        <h2>{article.nom}</h2>
                        <p className="heading-sub">{article.description}</p>
                        <p className="promotion-product-price">
                          {promotion && promotion.discountPercent > 0
                            ? <><del>{formatPrice(article.prix)}</del><strong>{formatPrice(discountedUnitPrice(article.prix, promotion.discountPercent))}</strong><span className="product-discount-badge">-{promotion.discountPercent}%</span></>
                            : <strong>{formatPrice(article.prix)}</strong>}
                        </p>
                        <p className="muted-label">Stock : {article.stock}</p>
                        <div className="suggestion-actions promotion-cart-actions">
                          <button className="outline-button" onClick={() => changeQty(article, -1)} disabled={(cart[article.id] ?? 0) === 0} aria-label={`Retirer ${article.nom}`}><Icon icon={faMinus} /></button>
                          <strong>{cart[article.id] ?? 0}</strong>
                          <button className="outline-button" onClick={() => changeQty(article, 1)} disabled={(cart[article.id] ?? 0) >= article.stock} aria-label={`Ajouter ${article.nom}`}><Icon icon={faPlus} /></button>
                        </div>
                        <Link className="product-detail-link" href="/?view=panier"><Icon icon={faCartShopping} /> Passer commande</Link>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
    </section>
  );
}
