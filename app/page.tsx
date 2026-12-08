import { ShopHome } from "./components/ShopHome";
import type { ShopView } from "./components/shop-shell";

type HomeProps = {
  searchParams: Promise<{ view?: string }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const validViews: ShopView[] = ["catalogue", "detail", "panier", "commandes", "messages"];
  const initialView = validViews.find((view) => view === params.view) ?? "catalogue";
  return <ShopHome initialView={initialView} />;
}
