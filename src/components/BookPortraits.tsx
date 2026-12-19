"use client";
import {translator} from "@/lib/restaurant-labels";
import {useLanguage} from "./Languages";


import { useRef, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";

export default function BookPortraits({children, enlarged}: {children: ReactNode; enlarged: ReactNode}) {
  const t = translator(useLanguage());
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <button className="book-portraits" type="button" aria-haspopup="dialog"
      aria-label={t("ดูรูปป้าทั้งสองคน")}
      onClick={() => {setOpen(true); dialog.current?.showModal();}}>
      {children}
      <span><Maximize2 aria-hidden size={17}/></span>
    </button>
    <dialog ref={dialog} className="portrait-viewer" aria-label={t("ป้าชุมกับป้าชิด")}
      onClick={event => {if (event.target === event.currentTarget) dialog.current?.close();}}
      onClose={() => setOpen(false)}>
      <form method="dialog"><span>{t("ป้าชุมกับป้าชิด")}</span>
        <button type="submit" aria-label={t("ปิดหน้าต่าง")}><X aria-hidden/></button>
      </form>
      {open && <div>{enlarged}</div>}
    </dialog>
  </>;
}
