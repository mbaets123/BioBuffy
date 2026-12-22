import { cn } from "@/lib/utils";
import { Buffy } from "./Buffy";

interface BuffyThinkingProps {
  /** Wat Buffy doet. Staat er altijd bij, want de tekening zelf zegt een schermlezer niets.
      Zet het in een role="status" die er al stond, dan wordt het ook voorgelezen. */
  children: React.ReactNode;
  className?: string;
  buffyClassName?: string;
}

/** Het ene teken van "Buffy is bezig": in de chat, bij nakijken en bij een vraag bedenken. */
export function BuffyThinking({ children, className, buffyClassName = "w-12" }: BuffyThinkingProps) {
  return (
    <div className={cn("flex items-center gap-3 text-sm font-medium", className)}>
      <Buffy mood="denkt" className={cn("buffy-peinst", buffyClassName)} />
      <span>{children}</span>
    </div>
  );
}
