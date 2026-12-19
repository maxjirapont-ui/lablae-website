import RestaurantHome from "@/components/RestaurantHome";
import {homeMetadata} from "@/lib/home";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return homeMetadata("zh");
}

export default function Home() {
  return <RestaurantHome language="zh" />;
}
