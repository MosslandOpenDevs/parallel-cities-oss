import * as T from "three";
export function deckMask(mat) {
  // Hide decks and road strips only inside the four river corridors.
  const flags = { value: new T.Vector4() };
  mat.uniforms.closed = flags;
  mat.fragmentShader =
    "uniform vec4 closed;\n" +
    mat.fragmentShader.replace(
      "float dist=distance",
      `
 if(tag>2.5 && tag<4.5){
 vec2 p=w.xz;

 {
 if(closed.x>.5 && abs(p.x+925.-.586*p.y)<51. && p.y> -174. && p.y<605.)discard;
 if(closed.y>.5 && abs(p.x+31.-.51*p.y)<40. && p.y> -795. && p.y<222.)discard;
 if(closed.z>.5 && abs(p.x-950.-.81*p.y)<65. && p.y> -1210. && p.y< -412.)discard;
 if(closed.w>.5 && p.x>620. && p.x<1530. && p.y< -1570. && p.y> -2260.)discard;
 }}
 float dist=distance`,
    );
  return flags;
}
