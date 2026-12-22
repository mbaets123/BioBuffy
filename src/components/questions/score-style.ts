import type { Score } from "@/lib/evaluate";
import type { BuffyMood } from "@/components/buffy/Buffy";

/** Kleur, kop en gezicht van Buffy per oordeel; ook voor meerkeuze en invul (goed/fout). */
export const SCORE_STYLE: Record<Score, { title: string; mood: BuffyMood; card: string; box: string }> = {
  goed: { title: "Goed zo!", mood: "blij", card: "border-[#8AB9AE] bg-[#8AB9AE]/10", box: "border-[#8AB9AE] bg-[#8AB9AE]/20" },
  deels: { title: "Deels goed, je bent er bijna!", mood: "aanmoedigen", card: "border-gres-yellow bg-gres-yellow/5", box: "border-gres-yellow bg-gres-yellow/15" },
  // De kaart zelf blijft wit: rood is er alleen voor de optie die niet klopte
  fout: { title: "Nog niet goed.", mood: "aanmoedigen", card: "", box: "border-gres-yellow/60 bg-gres-yellow/10" },
};
