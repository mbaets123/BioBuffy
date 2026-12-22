import { useId, type Ref } from "react";
import { cn } from "@/lib/utils";
import "./buffy.css";

export type BuffyMood = "neutraal" | "blij" | "trots" | "denkt" | "aanmoedigen";

interface BuffyProps {
  mood?: BuffyMood;
  /** Met romp en T-shirt. Tekent door tot onder het kader (voor als hij springt), dus zet hem
      dan in een vak met overflow-hidden. */
  body?: boolean;
  /** De breedte, bijvoorbeeld "w-9" */
  className?: string;
  ref?: Ref<SVGSVGElement>;
}

/**
 * Buffy als tekening. Elke laag heeft een eigen klasse (by-hoofd, by-oor-l, by-pupil, by-lid...),
 * zodat hij kan knikken, knipperen en kijken: zie buffy.css en lib/motion/buffy-gestures.ts.
 * Altijd decoratie voor schermlezers: wat hij bedoelt staat er in tekst bij.
 */
export function Buffy({ mood = "neutraal", body = false, className, ref }: BuffyProps) {
  // Elk exemplaar heeft eigen clip-paden nodig; useId geeft op server en browser hetzelfde
  const id = useId();

  return (
    <svg
      ref={ref}
      viewBox={body ? "-4 8 208 244" : "2 10 196 180"}
      data-mood={mood}
      aria-hidden="true"
      focusable="false"
      className={cn("buffy block h-auto shrink-0 overflow-visible", className)}
    >
      {body && (
        <g>
          <path d="M27 222C20 234 17 244 17 254V310H47V254C47 246 49 240 52 234Z" fill="#6B4024" />
          <path d="M173 222C180 234 183 244 183 254V310H153V254C153 246 151 240 148 234Z" fill="#7A4A2A" />
          <path d="M76 186C50 188 31 202 23 227L51 240C53 226 58 216 66 210Z" fill="#E9E6DD" />
          <path d="M50 310V214C50 198 62 188 76 186H124C138 188 150 198 150 214V310Z" fill="#FBFAF6" />
          <path d="M124 186C150 188 169 202 177 227L149 240C147 226 142 216 134 210Z" fill="#FBFAF6" />
          <path d="M149 239C148 228 145 219 139 213" fill="none" stroke="#DAD6CA" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M70 185Q100 214 130 185" fill="#7A4A2A" stroke="#DAD6CA" strokeWidth="5" strokeLinecap="round" />
          <text x="100" y="239" textAnchor="middle" fontSize="24" letterSpacing="1" fill="#C0922F" className="font-heading">BUFFY</text>
        </g>
      )}
      <g className="by-hoofd">
        {/* hoorns */}
        <path d="M70 76C48 80 26 70 20 50C16 37 20 26 30 16C29 34 36 46 50 51C58 54 66 54 74 53Z" fill="#A08F78" />
        <path d="M20 50C16 37 20 26 30 16C29 26 31 34 35 40C30 43 25 47 20 50Z" fill="#D9CCB4" />
        <path d="M130 76C152 80 174 70 180 50C184 37 180 26 170 16C171 34 164 46 150 51C142 54 134 54 126 53Z" fill="#A08F78" />
        <path d="M180 50C184 37 180 26 170 16C171 26 169 34 165 40C170 43 175 47 180 50Z" fill="#D9CCB4" />
        <path d="M40 47L33 63M52 52L47 71M160 47L167 63M148 52L153 71" stroke="#80705B" strokeWidth="3" strokeLinecap="round" />
        {/* oren */}
        <g className="by-oor-l">
          <path d="M58 86C42 74 18 78 5 98C16 116 42 118 58 106Z" fill="#6B4024" />
          <path d="M52 93C40 85 25 88 15 98C25 108 40 109 52 102Z" fill="#C98A6B" />
        </g>
        <g className="by-oor-r">
          <path d="M142 86C158 74 182 78 195 98C184 116 158 118 142 106Z" fill="#6B4024" />
          <path d="M148 93C160 85 175 88 185 98C175 108 160 109 148 102Z" fill="#C98A6B" />
        </g>
        {/* hoofd, kin en haar */}
        <path d="M100 48C132 48 150 66 151 96C152 118 150 138 144 154C138 174 120 184 100 184C80 184 62 174 56 154C50 138 48 118 49 96C50 66 68 48 100 48Z" fill="#7A4A2A" />
        <path d="M56 154C62 174 80 184 100 184C120 184 138 174 144 154C140 146 130 142 100 142C70 142 60 146 56 154Z" fill="#925C36" />
        <path d="M49 84C48 56 68 38 98 38C130 36 152 54 151 84C147 73 139 66 129 64C127 70 124 73 119 75C117 70 112 66 106 65C104 71 99 76 92 78C91 72 86 67 79 66C74 73 66 78 59 78C55 78 51 80 49 84Z" fill="#46291A" />
        <path d="M84 47C96 42 112 43 122 49" fill="none" stroke="#6A4229" strokeWidth="4" strokeLinecap="round" />
        {/* ogen: pupil en oogleden zitten achter een uitsnede in de vorm van het oog */}
        {[{ side: "l", cx: 77, pupil: 79 }, { side: "r", cx: 123, pupil: 121 }].map(({ side, cx, pupil }) => (
          <g key={side} className="by-oog">
            <clipPath id={`${id}${side}`}><ellipse cx={cx} cy="103" rx="14.5" ry="16" /></clipPath>
            <ellipse cx={cx} cy="103" rx="16" ry="17.5" fill="#4E2C16" opacity=".55" />
            <g clipPath={`url(#${id}${side})`}>
              <ellipse cx={cx} cy="103" rx="14.5" ry="16" fill="#FFFDF8" />
              <g className="by-pupil">
                <circle cx={pupil} cy="105" r="9" fill="#6A3E1C" />
                <circle cx={pupil} cy="105" r="5.6" fill="#1C0F07" />
                <circle cx={pupil + 3} cy="101" r="2.8" fill="#fff" />
              </g>
              <rect className="by-lid" x={cx - 17} y="85" width="34" height="36" fill="#80502E" />
              <path className="by-onderlid" d={`M${cx - 17} 138V123Q${cx} 112 ${cx + 17} 123V138Z`} fill="#80502E" />
            </g>
            <path className="by-lachoog" d={`M${cx - 13} 108Q${cx} 90 ${cx + 13} 108`} fill="none" stroke="#2A150B" strokeWidth="6" strokeLinecap="round" />
          </g>
        ))}
        <path className="by-wenk-l" d="M62 83Q74 75 88 81" fill="none" stroke="#2A150B" strokeWidth="6" strokeLinecap="round" />
        <path className="by-wenk-r" d="M138 83Q126 75 112 81" fill="none" stroke="#2A150B" strokeWidth="6" strokeLinecap="round" />
        {/* drie monden, buffy.css kiest er een */}
        <g className="by-mond by-mond-lach">
          <path d="M70 149Q100 161 130 149Q128 177 100 178Q72 177 70 149Z" fill="#4A1717" />
          <path d="M84 170Q100 160 116 170Q110 177.5 100 178Q90 177.5 84 170Z" fill="#DB6B62" />
          <path d="M73 150.5Q100 161 127 150.5L125 157Q100 167 75 157Z" fill="#FFFDF8" />
        </g>
        <path className="by-mond by-mond-dicht" d="M76 157Q100 171 124 157" fill="none" stroke="#3A1E10" strokeWidth="5.5" strokeLinecap="round" />
        <path className="by-mond by-mond-peins" d="M84 164Q93 158 101 163T118 161" fill="none" stroke="#3A1E10" strokeWidth="5.5" strokeLinecap="round" />
        {/* neus */}
        <path d="M66 137C66 121 80 115 100 115C120 115 134 121 134 137C134 151 119 156 100 156C81 156 66 151 66 137Z" fill="#46302A" />
        <path d="M78 124C86 119 114 119 122 124C114 127 86 127 78 124Z" fill="#6B4E45" />
        <ellipse cx="85" cy="138" rx="7" ry="5" fill="#1E110D" transform="rotate(-18 85 138)" />
        <ellipse cx="115" cy="138" rx="7" ry="5" fill="#1E110D" transform="rotate(18 115 138)" />
      </g>
    </svg>
  );
}
