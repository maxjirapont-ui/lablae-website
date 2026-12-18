import Home from "@/components/RestaurantHome";
const title="Lum Lum Laplae | Northern Thai food in Uttaradit";
const description="Explore our menu, prices, directions and table reservations in Laplae.";
export const metadata={title:{absolute:title},description,openGraph:{title,description,url:"/en"},alternates:{canonical:"/en",languages:{th:"/",en:"/en","zh-Hans":"/zh"}}};
export default function Page(){return <Home entry="en" preview={process.env.HOME_DESIGN_PREVIEW==="1" ? "book" : undefined} />}
