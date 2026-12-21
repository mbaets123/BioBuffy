"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { clearStored } from "@/lib/use-stored-state";

/** Wist alles wat de site in deze browser bewaart: voortgang, gesprekken, lopende toets. */
export function ClearDeviceData() {
  const [step, setStep] = useState<"start" | "confirm" | "done">("start");

  return (
    <div role="status" className="flex flex-wrap items-center gap-2">
      {step === "start" && (
        <Button onClick={() => setStep("confirm")} variant="outline">🗑️ Wis alles op dit apparaat</Button>
      )}
      {step === "confirm" && (
        <>
          <span className="w-full text-sm">Je voortgang, gesprekken en een toets die nog niet af is zijn dan echt weg. Doorgaan?</span>
          <Button
            onClick={() => {
              clearStored(["biobuffy-", "biobuffel-"]);
              setStep("done");
            }}
            className="bg-gres-red text-white"
          >
            Ja, wis alles
          </Button>
          <Button onClick={() => setStep("start")} variant="outline">Nee, bewaar</Button>
        </>
      )}
      {step === "done" && <p className="text-sm font-semibold">✅ Alles is gewist op dit apparaat.</p>}
    </div>
  );
}
