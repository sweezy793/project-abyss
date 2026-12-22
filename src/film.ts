// Vector theatre, animated in local coordinates. All shot timing and character acting is in the scene.
import { species } from "./data";
import { random } from "./geography";
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join("");
function pip(fish: number) {
  const s = species[fish],
    fin = "#" + s.fin.toString(16),
    base = "#" + s.body.toString(16).padStart(6, "0");
  return `<g>
 <g fill="${fin}">
 <path d="M-50 -28Q-94 -128 30 -74L61 -28Z"/>
 <path d="M-47 13Q-86 58 -74 74L37 40Z"/>
 <g><animateTransform attributeName="transform" type="scale" values="1 1;.76 1.08;1 1" dur=".55s" repeatCount="indefinite"/>
 <path d="M-51 2Q-117 -71 -198 -54Q-182 -14 -144 5Q-179 35 -178 76Q-114 68 -51 2"/>
 <path d="M-82 1L-184 -48M-82 1L-159 65" stroke="#fff5b9" stroke-width="6" opacity=".44"/></g></g>
 <path fill="${base}" d="M-124 5C-76 -11 -42 -101 49 -65C104 -44 125 0 95 34Q61 77 -17 53Q-75 23 -124 5"/>
 <path fill="#102a68" opacity=".56" d="M-121 5C-70 -15 -40 -96 49 -65Q-7 -62 -44 -3Z"/>
 <path fill="#affbe3" d="M-79 16Q20 62 102 12Q79 91 -24 48Z"/>
 <path fill="${fin}" d="M9 13Q-30 3 -61 31Q-8 69 9 13"><animateTransform attributeName="transform" type="rotate" values="-10;18;-10" dur=".66s" repeatCount="indefinite"/></path>
 <circle cx="55" cy="-13" r="33" fill="#fed570"/><circle cx="58" cy="-14" r="27" fill="#061532"/>
 <circle cx="69" cy="-26" r="9" fill="white"/><circle cx="44" cy="-2" r="4" fill="#8aeaf8"/>
 <path d="M80 17Q95 26 105 12" stroke="#0f3556" stroke-width="4" fill="none"/>
 ${repeat(14, (i) => `<circle cx="${10 - i * 5}" cy="${-25 + 14 * Math.sin(i * 6.95)}" r="${2 + (i % 4)}" fill="#8afbf1"/>`)}
 </g>`;
}
const pine = `<g>
 <path fill="#123050" d="M-205 39Q-9 -33 191 56L317 545H-378Z"/>
 <path fill="#c7ece7" d="M-164 72Q-284 77 -380 204L-432 502H301Q326 120 132 74L34 394Z"/>
 <path fill="#569aaf" d="M-206 90L-231 178 -168 187 -209 226 10 427L-139 66ZM168 118L213 191 171 200 199 239 29 414Z"/>
 <path fill="#213f54" d="M-112 -20H132L18 403Z"/><path fill="#388b97" d="M-60 66H64L24 332Z"/>
 <g><animateTransform attributeName="transform" type="rotate" values="0;-3;0" dur="3.2s" repeatCount="indefinite"/>
 <path fill="#b4d6e1" d="M-174 -54Q-219 -81 -210 -167L-262 -158Q-255 -194 -193 -246L-242 -248Q-187 -311 -109 -316L-127 -344Q-43 -351 8 -318Q58 -351 174 -309L146 -293Q227 -280 234 -198L203 -210Q239 -133 189 -88Z"/>
 <path fill="#f6aa7c" d="M-172 -142C-190 -335 180 -352 174 -151L171 -48Q139 132 -26 96Q-146 96 -167 -28Z"/>
 <ellipse cx="164" cy="-67" rx="45" ry="52" fill="#c96557"/>
 <path fill="#d77558" d="M25 -299Q172 -306 166 -170L144 -158 139 -64 104 -34 165 -15 196 -180Z"/>
 <path fill="#fff1d3" d="M-184 -172Q-228 -272 -124 -318L-168 -339Q-88 -364 -48 -331Q29 -387 169 -321L144 -302 227 -273Q160 -221 62 -239L91 -206Q21 -202 -28 -261Q-67 -218 -184 -172"/>
 <path fill="#f3ede4" d="M-155 -62Q-126 -18 -72 -25Q-10 -54 43 -17Q118 3 142 -112L172 -132 158 16Q149 81 95 127L103 98Q47 166 -62 176L-48 152Q-157 145 -192 59L-178 64Q-193 3 -155 -62"/>
 <path fill="#85afc6" d="M159 -60Q101 145 -153 104L-47 157 -65 182Q48 173 99 108L95 137Q189 48 159 -60"/>
 <path fill="#633243" d="M-98 25Q-51 42 20 16Q-36 108 -98 25"/><path fill="#ed967c" d="M-70 53Q-51 45 -26 54Q-50 69 -70 53"/>
 ${[-134, 43]
   .map(
     (
       x,
     ) => `<g transform="translate(${x},-108)"><ellipse rx="71" ry="69" fill="#e6ffff" fill-opacity=".24" stroke="#142f4b" stroke-width="13"/>
 <g><animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .04;1 1;1 1" keyTimes="0;.6;.635;.68;1" dur="3.9s" repeatCount="indefinite"/>
 <ellipse cx="-16" cy="7" rx="13" ry="22" fill="#142c42"/><circle cx="-20" cy="0" r="4" fill="white"/></g>
 <path d="M-54 -91Q-12 -110 32 -90" stroke="#fff2d9" stroke-width="22" stroke-linecap="round" fill="none"/>
 <path d="M-49 -28Q-27 -56 10 -51" stroke="white" stroke-width="7" fill="none" opacity=".53"/></g>`,
   )
   .join("")}
 <path d="M-68 -121Q-44 -135 -22 -124M110 -110L177 -124" stroke="#152c42" stroke-width="13" fill="none"/>
 <path fill="#e27b57" d="M-47 -96Q-106 -45 -74 -37Q-43 -19 -21 -51Z"/>
 <path fill="#fffbdf" d="M-44 -32Q-80 -57 -153 3Q-107 25 -45 -2Q-9 23 65 -6Q3 -53 -44 -32"/>
 </g></g>`;
const hand = `<g><animateTransform attributeName="transform" type="translate" values="30 14;0 0;30 14;0 0;30 14;0 0;30 14;30 14" keyTimes="0;.09;.18;.27;.36;.45;.54;1" dur="5.5s" fill="freeze"/>
 <path fill="#cc775e" d="M343 251Q244 249 168 177L46 47Q15 15 51 -14Q69 -34 118 -9L224 55Q282 11 338 46L410 112Q452 166 413 259Z"/>
 <path fill="#ffbb84" d="M206 126L50 38Q19 4 53 -18Q81 -46 144 1L267 67Q289 12 357 70L401 157Q292 107 206 126"/>
 <path fill="#ffd6a7" d="M50 5Q74 -24 108 3L87 27Z"/><path fill="#d6faff" d="M270 259L414 161 555 423H391Z"/>
 </g>`;
function guard(direction: number) {
  return `<g transform="scale(${direction} 1)">
 <path fill="#081521" d="M-90 -64Q-60 -177 26 -142Q105 -113 77 -23L45 2 244 113 164 249 42 197 77 538H-80L-91 229  -172 506 -238 456 -210 125 -146 33 -58 9Z"/>
 <path fill="#243950" d="M-86 -83Q-8 -154 73 -77L63 -27 30 -55 -87 -26Z"/>
 <path fill="#ff764e" d="M0 -75L86 -63 63 -48 0 -57Z"/>
 <path d="M-42 51L173 167" stroke="#12293f" stroke-width="91" stroke-linecap="round"/>
 <path d="M-73 35L-105 182M-100 -126L-150 -211" stroke="#5c5968" stroke-width="11"/></g>`;
}
function sub() {
  return `<g><path fill="#061b2b" d="M-355 -12L-275 -26 -191 -73 -32 -80 -37 -131 42 -137 63 -80C400 -76 470 81 145 84L-57 67 -243 26 -331 67 -316 2Z"/>
 <path d="M-218 -54Q57 -104 308 -24L134 -43 -185 -19Z" fill="#144056"/>
 ${repeat(9, (i) => `<circle r="4" cx="${i * 37 - 93}" cy="-15" fill="#fa7355"/>`)}
 <path fill="#e3fefc" opacity=".17" d="M303 -5L1071 69 1052 358Z"/></g>`;
}
export function shot(frame: number, fish: number) {
  const rng = random(921);
  const lab = frame < 3,
    storm = frame === 1 || frame === 2;
  const glass = `<path d="M-100 674Q115 118 781 121Q1525 108 1721 646" stroke="#b4fcf8" opacity=".22" stroke-width="52" fill="none"/>
 <path d="M10 549Q188 211 501 175" stroke="#d0ffff" opacity=".41" stroke-width="11" fill="none"/>`;
  return `<svg class="film" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">
 <defs><radialGradient id="lab" cx=".48" cy=".12" r=".89"><stop stop-color="${storm ? "#fa683f" : "#7af2ea"}"/><stop offset=".59" stop-color="${storm ? "#88384d" : "#116888"}"/><stop offset="1" stop-color="#041d37"/></radialGradient>
 <linearGradient id="tank" x2="0" y2="1"><stop stop-color="#58fffa" stop-opacity=".04"/><stop offset="1" stop-color="#02162c" stop-opacity=".72"/></linearGradient></defs>
 <rect width="1600" height="900" fill="url(#lab)"/>
 ${repeat(19, () => `<path fill="white" opacity=".038" d="M${rng() * 1750} 0l${rng() * 102 + 12} 0 -460 1000 -175 0Z"/>`)}
 ${
   lab
     ? `<path fill="#0a2740" fill-rule="evenodd" d="M0 0H1600V900H0ZM800 -68A790 490 0 1 0 801 -68"/>
 <path d="M355 0V900M1250 0V900M807 0V900" stroke="#07314a" stroke-width="24"/>
 <path stroke="#88f9fa" opacity=".41" stroke-width="6" d="M366 0V900M1262 0V900M819 0V900"/>
 <rect y="638" width="1600" height="262" fill="#081827"/>
 ${[0, 1]
   .map(
     (j) => `<g transform="translate(${50 + j * 1130},465)">
 <rect width="356" height="217" rx="24" fill="#193454"/><rect x="19" y="18" width="316" height="167" rx="15" fill="#042542"/>
 ${repeat(23, (i) => `<rect x="${34 + 12 * i}" y="55" width="6" height="${25 + rng() * 89}" fill="${storm ? "#fd8057" : "#43d4d5"}"/>`)}
 </g>`,
   )
   .join("")}`
     : ""
 }
 ${storm ? '<rect width="1600" height="900" fill="#f42e1c" opacity=".18"><animate attributeName="opacity" values="0;.35;0" dur=".84s" repeatCount="indefinite"/></rect>' : ""}
 ${
   frame === 0 || frame === 4
     ? `<g transform="translate(1100 400) rotate(6)">${pine}</g><g transform="translate(735 394)">${hand}</g>
 ${glass}
 <g transform="translate(480 413)"><animateTransform attributeName="transform" type="translate" values="280 508;610 406;615 421;614 410;616 418" dur="5.5s" fill="freeze"/>${pip(fish)}</g>
 ${repeat(3, (i) => `<circle cx="787" cy="398" r="1" stroke="white" fill="none" stroke-width="4" opacity="0"><animate attributeName="r" from="8" to="133" dur="1.16s" begin="${0.48 + i * 0.99}s"/><animate attributeName="opacity" from=".9" to="0" dur="1.16s" begin="${0.48 + i * 0.99}s"/></circle>`)}
 `
     : frame === 1
       ? `<g transform="translate(0 255)"><animateTransform attributeName="transform" type="translate" values="1850 330;900 280;540 269" dur="5.7s" fill="freeze"/>${sub()}</g>
 <g><animateTransform attributeName="transform" type="translate" values="0 0;16 0;647 -34;1100 -30" keyTimes="0;.4;.78;1" dur="5.5s" fill="freeze"/>
 <g transform="translate(773 431) scale(.72) rotate(-16)">${pine}</g>
 <g transform="translate(571 330)"><animateTransform attributeName="transform" type="translate" values="-220 320;571 330;571 330" keyTimes="0;.32;1" dur="5.5s" fill="freeze"/>${guard(1)}</g>
 <g transform="translate(997 340)"><animateTransform attributeName="transform" type="translate" values="1870 340;997 340;997 340" keyTimes="0;.28;1" dur="5.5s" fill="freeze"/>${guard(-1)}</g></g>
 ${glass}<g transform="translate(339 611) scale(.6)">${pip(fish)}</g>`
       : frame === 2
         ? `
 <circle cx="839" cy="374" r="256" fill="#071d34" stroke="#613d51" stroke-width="35"/>
 <circle cx="839" cy="374" r="166" fill="#137996" stroke="#062437" stroke-width="65"/>
 ${repeat(19, (i) => `<g transform="translate(779 414) rotate(${i * 19})"><path d="M0 0L-44 -139 14 -170 -62 -296 3 -588" fill="none" stroke="#fff5b3" stroke-width="6" stroke-dasharray="900" stroke-dashoffset="900"><animate attributeName="stroke-dashoffset" from="900" to="0" dur=".57s" begin="${rng() * 0.64}s" fill="freeze"/></path></g>`)}
 <rect width="1600" height="900" fill="#fff7cd" opacity="0"><animate attributeName="opacity" values="0;1;0" begin="1.14s" dur=".57s" fill="freeze"/></rect>
 <g opacity="0"><animate attributeName="opacity" from="0" to="1" begin="1.37s" dur=".18s" fill="freeze"/><rect width="1600" height="900" fill="#086783"/>
 <circle cx="839" cy="374" r="200" fill="#061d36" stroke="#b5fcff" stroke-width="8"/>
 ${repeat(62, (i) => `<g transform="translate(834 375) rotate(${i * 79})"><path d="M0 0L31 51 6 78Z" fill="#cdfbff" opacity=".55"><animateTransform attributeName="transform" type="translate" values="0 80;52 1200" dur="${1 + rng() * 3}s" begin="1.4s" fill="freeze"/></path></g>`)}
 <g><animateTransform attributeName="transform" type="translate" values="-177 703;560 507;843 380;842 375" dur="4s" begin="1.32s" fill="freeze"/>
 <g><animateTransform attributeName="transform" type="scale" values="1.4;1;.46;0" dur="4s" begin="1.32s" fill="freeze"/>${pip(fish)}</g></g></g>
 `
         : `
 <g><animateTransform attributeName="transform" type="translate" values="503 237;1950 73" dur="6.5s" fill="freeze"/>${sub()}</g>
 ${repeat(5, (i) => `<g transform="translate(${335 + i * 109} ${668 + (i % 2) * 96}) rotate(-12)"><rect x="-72" y="-103" width="154" height="311" rx="53" fill="#13324a"/><rect x="-70" y="-50" width="150" height="26" fill="#fc8251"><animate attributeName="opacity" values=".1;.97;.1" dur="1.3s" repeatCount="indefinite"/></rect></g>`)}
 <g><animateTransform attributeName="transform" type="translate" values="221 273;700 364;850 495;1013 627" dur="5.6s" fill="freeze"/><g transform="scale(.38)">${pip(fish)}</g></g>`
 }
 <rect width="1600" height="900" fill="url(#tank)" opacity=".41"/>
 ${repeat(48, () => `<circle cx="${1600 * rng()}" cy="940" r="${2 + rng() * 10}" fill="none" stroke="#a6fcf4" stroke-width="2" opacity="${0.21 + rng() * 0.53}"><animate attributeName="cy" from="951" to="-45" dur="${3 + rng() * 10}s" begin="-${rng() * 10}s" repeatCount="indefinite"/></circle>`)}
 ${repeat(26, (i) => `<path d="M${(i % 2 ? 0 : 1210) + rng() * 391} 923q${rng() * 160 - 140} -237 -41 -${112 + rng() * 414}q-119 215 -13 544Z" fill="${i % 3 === 0 ? "#0b5361" : "#071f36"}"><animateTransform attributeName="transform" type="skewX" values="0;2;0" dur="${2 + rng() * 4}s" repeatCount="indefinite"/></path>`)}
 </svg>`;
}
