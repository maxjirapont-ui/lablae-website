export default function Languages({path}:{path:string}) {
  const section = path === "/menu" ? "#menu" : path === "/directions" ? "#visit" : "";
  return <div aria-label="Language" role="group" className="flex items-center text-sm rounded-full border border-accent/50">
    {([["/","ไทย","th"],["/en","EN","en"],["/zh","中文","zh-Hans"]] as const).map(([url,label,lang])=>{
      const current = url === "/" ? !["/en","/zh"].includes(path) : path === url;
      return <a key={url} href={current ? path : url+section} lang={lang} hrefLang={lang} aria-current={current?"true":undefined}
        className={"px-2 py-2 rounded-full whitespace-nowrap "+(current?"bg-accent text-wood-dark":"text-cream hover:underline")}>{label}</a>
    })}
  </div>
}
