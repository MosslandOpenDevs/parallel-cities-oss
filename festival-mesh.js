import * as T from "three";
import { edge, width, mid, clamp } from "./festival-surface.js";
const { cos, sin, PI, abs, max, min } = Math;
const point = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const scaleFor = (site, mode) =>
  mode === "true" || mode === "eye"
    ? 1
    : Math.round(10 * clamp(1860 / (site.hi - site.lo), 1.1, 5)) / 10;

const vertex = `
varying float height;
varying vec3 direction;
varying vec3 local;
attribute float metres;
void main(){
 height=metres;
 direction=normal;
 local=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
const fragment = `
varying float height;
varying vec3 direction;
varying vec3 local;
uniform float lowLevel;
uniform float extent;
uniform float dark;
uniform float stepHeight;
uniform float through;
uniform float linework;
void main(){
 vec3 n=normalize(direction);
 float k=clamp((height-lowLevel)/extent,0.,1.);
 float crest=clamp(.53*dot(n,normalize(vec3(-.86,.65,.34)))+.66,.29,1.25);
 float sun=clamp(.8*dot(n,normalize(vec3(-.76,.46,-.9)))+.48,0.,1.);
 vec3 grass=mix(vec3(.09,.46,.42),vec3(.64,.8,.52),smoothstep(.04,.47,k));
 vec3 rock=mix(vec3(.85,.78,.58),vec3(.98,.98,.94),smoothstep(.55,.97,k));
 vec3 bright=mix(grass,rock,smoothstep(.35,.66,k));
 bright*=mix(vec3(.72,.81,1.),vec3(1.11,1.04,.96),sun)*(.7+.36*crest);
 vec3 deep=mix(vec3(.053,.178,.247),vec3(.215,.455,.46),smoothstep(.0,.58,k));
 deep=mix(deep,vec3(.61,.69,.73),smoothstep(.54,1.,k));
 deep*=mix(vec3(.48,.66,.91),vec3(1.,1.12,1.05),sun)*(.7+.36*crest);
 vec3 colour=mix(bright,deep,dark);
 if(height<=.5 && lowLevel<=.5)colour=mix(vec3(.40,.76,.88),vec3(.07,.23,.35),dark);
 // Topographic lines are interpolated over the same triangles as the rays.
 float band=height/stepHeight;
 float rate=max(.00001,fwidth(band));
 float dist=abs(fract(band+.5)-.5);
 float stroke=1.-smoothstep(.11,.8,dist/rate);
 float ink=stroke*(1.-smoothstep(.30,.82,rate));
 if(rate<.0001 || height<=.5)ink=0.;
 vec3 graphite=mix(vec3(.04,.28,.27),vec3(.84,.94,1.),dark);
 float factor=mix(.28,.16,dark);
 colour=mix(colour,graphite,factor*ink*linework);
 float haze=clamp((gl_FragCoord.z/gl_FragCoord.w-2.)/118.,0.,1.);
 vec3 fog=mix(vec3(.84,.94,.95),vec3(.24,.37,.53),dark);
 colour=mix(colour,fog,haze*through*.65);
 gl_FragColor=vec4(colour,1.);
}
`;
export function terrain(land, factor, night, through = false, lines = true) {
  const { site, values } = land;
  const geometry = new T.BufferGeometry(),
    xyz = [],
    idx = [];
  const h = (z) => ((z - site.lo) * factor) / 100;
  for (let j = 0; j < edge; j++)
    for (let i = 0; i < edge; i++) {
      const a = j * edge + i;
      xyz.push(i - mid, h(values[a]), j - mid);
      if (i < width && j < width)
        idx.push(a, a + edge, a + 1, a + 1, a + edge, a + edge + 1);
    }
  geometry.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute("metres", new T.Float32BufferAttribute(values, 1));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const range = site.hi - site.lo;
  const material = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      lowLevel: { value: site.lo },
      extent: { value: range },
      dark: { value: night ? 1 : 0 },
      stepHeight: { value: range > 900 ? 100 : range > 459 ? 50 : 25 },
      through: { value: through ? 1 : 0 },
      linework: { value: lines && !through ? 1 : 0 },
    },
  });
  const ground = new T.Mesh(geometry, material);
  const model = new T.Group();
  model.add(ground);
  if (!through) {
    // Cut edges are outside the elevation model and take no part in picking.
    const edges = [
      (i) => [i, 0],
      (i) => [i, width],
      (j) => [0, j],
      (j) => [width, j],
    ];
    const rim = [],
      q = [],
      colors = [];
    for (const edge of edges) {
      for (let i = 0; i <= width; i++) {
        const [x, z] = edge(i),
          j = rim.length / 3;
        const y = h(land.sample(x, z));
        rim.push(x - mid, y, z - mid, x - mid, -1.6, z - mid);
        const a = new T.Color(night ? 0x254654 : 0x537678),
          b = new T.Color(night ? 0x102534 : 0x214657);
        colors.push(a.r, a.g, a.b, b.r, b.g, b.b);
        if (i < width) q.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
      }
    }
    const sides = new T.BufferGeometry();
    sides.setAttribute("position", new T.Float32BufferAttribute(rim, 3));
    sides.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    sides.setIndex(q);
    model.add(
      new T.Mesh(
        sides,
        new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
      ),
    );
    const base = new T.Mesh(
      new T.BoxGeometry(96.08, 0.32, 96.08),
      new T.MeshBasicMaterial({ color: night ? 0x477d83 : 0x113441 }),
    );
    base.position.y = -1.7;
    model.add(base);
  }
  return {
    model,
    ground,
    dist: h,
    position: (p, level = 0) =>
      point(p[0] - mid, h(land.z(...p) + level), p[1] - mid),
  };
}

// Find a reproducible angle that spreads the seven lamps across the
// screen and keeps each virtual camera inside the composition.
export function frame(points, aspect, fov, complete = false) {
  const k = Math.tan((PI * fov) / 360);
  const center = new T.Box3().setFromPoints(points).getCenter(point());
  const shifted = points.map((p) => p.clone().sub(center));
  let best = null;
  for (let j = 0; j < 16; j++) {
    const angle = ((j + 0.26) * PI) / 8,
      beta = complete ? 0.69 : 0.844;
    const right = point(cos(angle), 0, -sin(angle)),
      up = point(-sin(angle) * sin(beta), cos(beta), -cos(angle) * sin(beta)),
      out = point(sin(angle) * cos(beta), sin(beta), cos(angle) * cos(beta));
    const rect = shifted.map((p) => ({
      x: p.dot(right),
      y: p.dot(up),
      z: p.dot(out),
    }));
    const radius = Math.max(
      ...rect.map(
        (p) =>
          p.z +
          max(
            abs(p.x) / (k * aspect * (complete ? 0.94 : 0.82)),
            abs(p.y) / (k * (complete ? 0.92 : 0.76)),
          ),
      ),
      45,
    );
    const xy = rect.map((p) => [
      p.x / (k * (radius - p.z)),
      p.y / (k * (radius - p.z)),
    ]);
    let score = -radius / 66;
    if (!complete) {
      const a = xy[0],
        b = xy[6];
      const span = abs(a[0] - b[0]);
      let nearest = 2,
        sep = 2;
      for (let i = 7; i < xy.length; i++)
        for (let v = 0; v < i; v++) {
          const d = Math.hypot(xy[i][0] - xy[v][0], xy[i][1] - xy[v][1]);
          if (v < 7) nearest = min(nearest, d);
          else sep = min(sep, d);
        }
      score +=
        0.78 * span +
        Math.min(0.5, nearest) * 2 +
        Math.min(0.6, sep) * 1.7 +
        (b[0] > a[0] ? 0.15 : 0);
      if (rect[7].z > rect[3].z) score += 0.21;
    }
    if (!best || score > best.score)
      best = {
        target: center,
        position: center.clone().addScaledVector(out, radius),
        score,
        radius,
      };
  }
  return best;
}
export function sight(camera, look, targets, aspect, zoom = 1) {
  const directions = targets.map((v) => v.clone().sub(look).normalize());
  const centre = directions[3].clone();
  const right = point()
    .crossVectors(centre, point(0, 1, 0))
    .normalize();
  const up = point().crossVectors(right, centre).normalize();
  const halfX = Math.max(
    ...directions.map((d) => abs(d.dot(right) / d.dot(centre))),
  );
  const halfY = Math.max(
    ...directions.map((d) => abs(d.dot(up) / d.dot(centre))),
  );
  camera.fov = clamp(
    (Math.atan(max(0.12, halfX / (aspect * 0.8), halfY / 0.66)) * 360) /
      PI /
      zoom,
    7,
    135,
  );
  camera.aspect = aspect;
  camera.position.copy(look);
  camera.up.set(0, 1, 0);
  camera.lookAt(targets[3]);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
