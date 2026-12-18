import Home from "@/components/RestaurantHome";
const title="程逸府拉普莱百年木屋餐厅 | Lum Lum Laplae";
const description="查看泰北家常菜菜单、价格、营业时间、路线和订位方式。";
export const metadata={title:{absolute:title},description,openGraph:{title,description,url:"/zh"},alternates:{canonical:"/zh",languages:{th:"/",en:"/en","zh-Hans":"/zh"}}};
export default function Page(){return <Home entry="zh" preview={process.env.HOME_DESIGN_PREVIEW==="1" ? "book" : undefined} />}
