"use client";

import { useEffect } from "react";
import { LAST_PARAGRAPH_KEY } from "@/lib/progress";
import { writeStored } from "@/lib/use-stored-state";

/** Onthoudt op dit apparaat welke paragraaf het laatst open was. Toont zelf niets. */
export function RememberParagraph({ paragraphId }: { paragraphId: string }) {
  useEffect(() => writeStored(LAST_PARAGRAPH_KEY, paragraphId), [paragraphId]);
  return null;
}
