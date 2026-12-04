import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ClientReviewsGallery } from "../components/ClientReviewsGallery";

export const metadata: Metadata = {
  title: "Avis clients | Ouou Accessoires",
  description: "Découvrez les avis partagés par les clients Ouou Accessoires sur Facebook et WhatsApp.",
};

export default function ClientReviewsPage() {
  return (
    <main className="client-reviews-page">
      <header className="client-reviews-nav">
        <Link className="topbar-brand topbar-brand-link" href="/">
          <Image className="brand-logo-nav" src="/logo.jpg" alt="" width={32} height={32} /> Ouou Accessoires
        </Link>
      </header>
      <div className="client-reviews-content">
        <ClientReviewsGallery />
      </div>
      <footer className="client-reviews-footer">
        <span>OUOU ACCESSOIRES</span>
        <span>© {new Date().getFullYear()} Tous droits réservés.</span>
      </footer>
    </main>
  );
}
