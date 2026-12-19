"use client";
import {translator} from "@/lib/restaurant-labels";
import {useLanguage} from "./Languages";

export default function FooterText({text}: {text: string}) {
  return translator(useLanguage())(text);
}
