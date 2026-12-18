"use client";

import { useRef, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";

export default function BookPortraits({children, enlarged}: {children: ReactNode; enlarged: ReactNode}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <button className="book-portraits" type="button" aria-haspopup="dialog"
      aria-label="ดูรูปป้าทั้งสองคน"
      onClick={() => {setOpen(true); dialog.current?.showModal();}}>
      {children}
      <span><Maximize2 aria-hidden size={17}/></span>
    </button>
    <dialog ref={dialog} className="portrait-viewer" aria-label="ป้าชุมกับป้าชิด"
      onClick={event => {if (event.target === event.currentTarget) dialog.current?.close();}}
      onClose={() => setOpen(false)}>
      <form method="dialog"><span>ป้าชุมกับป้าชิด</span>
        <button type="submit" aria-label="ปิดหน้าต่าง"><X aria-hidden/></button>
      </form>
      {open && <div>{enlarged}</div>}
    </dialog>
  </>;
}
