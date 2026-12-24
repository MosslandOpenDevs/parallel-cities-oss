// Destination stamps drawn in a 64-unit grid.
const symbols={
  seoul:["#176e98","M22 54Q23 23 30 6L32 15L35 6Q41 24 42 54ZM27 54L31 22M37 54L34 22M5 44H22M42 44H59M10 44V53M54 44V53"],
  london:["#b82c45","M54 29A22 22 0 1 1 10 29A22 22 0 1 1 54 29M20 54L32 29L44 54M32 7V29M10 29H54M17 14L47 44M47 14L17 44"],
  newyork:["#aa6117","M17 54V30H21V22H25V13H30L32 4L34 13H39V22H43V30H47V54ZM24 34V49M32 27V49M40 34V49M5 54V40H12V54M52 54V34H59V54"],
  paris:["#177d77","M4 45L32 12L60 45L32 55ZM32 12V55M11 37L32 45L53 37M18 29L32 34L46 29M18 50L32 12L46 50"],
  tokyo:["#cb3661","M5 17H20V32H5ZM24 25V8H39V25ZM43 32V15H59V32ZM8 39L53 55M11 35L56 51M8 51L53 35M11 55L56 39"],
  dubai:["#99651c","M15 55V40H20V31H24V22H28V12H32V4V18H36V27H40V37H44V45H49V55ZM28 54V33M35 54V39"]
};
export function stamps(){
  for(const [key,[ink,path]] of Object.entries(symbols)){
    const svg=`<svg viewBox="0 0 64 64" aria-hidden="true" style="color:${ink}"><circle cx="32" cy="32" r="32" fill="#fff4db"/><path d="${path}" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>`;
    document.querySelector("#"+key).insertAdjacentHTML("afterbegin",svg);
    document.querySelector("#go"+key[0].toUpperCase()+key.slice(1)).insertAdjacentHTML("afterbegin",svg);
  }
}
