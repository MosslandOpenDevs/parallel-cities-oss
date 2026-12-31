// Miniature scenes identify one architectural or historical clue apiece.
// Their layout and proportions are original, schematic and independent
// of the reference coordinates used in the clue map.
const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos } = Math;
const ivory = 0xfff6dc,
  stone = 0xe7d7b3,
  pale = 0xfffcf1,
  sand = 0xddaa74,
  brass = 0xf3a833,
  gold = 0xffc857,
  wood = 0x895343,
  brown = 0x57393a,
  ink = 0x19364c,
  dark = 0x26475a,
  slate = 0x3c6177,
  tile = 0x175b6e,
  sea = 0x4696a1,
  surf = 0x99dfd5,
  deep = 0x146c87,
  red = 0xd84d31,
  red2 = 0xbc4736,
  brick = 0xcb6847,
  clay = 0xdf8359,
  blue = 0x277ec1,
  aqua = 0x209b94,
  jade = 0x187652,
  sage = 0x8cbd76,
  fern = 0x3f9a69,
  grass = 0xb1cb86,
  peach = 0xf8c99c,
  copper = 0x548b82;
const forN = (n, f) => {
  for (let i = 0; i < n; i++) f(i, n);
};
const two = (f) => {
  f(-1);
  f(1);
};

export function cityPiece(id, k) {
  const { still, live, box, post, rod, tree, ball, group, person } = k;
  const anim = [];
  const b = (x, y, z, w, h, d, color, round = false) =>
    box(still, x, y, z, w, h, d, color, round);
  const c = (x, y, z, r, h, color, top = 1, n = 24) =>
    post(still, x, y, z, r, h, color, top, n);
  const line = (a, d, r, color) => rod(still, a, d, r, color);
  const disk = (x, y, z, w, h, d, color) =>
    ball(still, x, y, z, w, h, d, color);
  const oak = (x, z, h = 1.6, t = fern, palm = false) =>
    tree(still, x, z, h, t, palm);
  const ring = (x, y, z, R, r, n, color) => {
    forN(n, (i, n) => {
      const a = (tau * i) / n,
        d = (tau * (i + 1)) / n;
      line(
        [x + R * sin(a), y, z + R * cos(a)],
        [x + R * sin(d), y, z + R * cos(d)],
        r,
        color,
      );
    });
  };
  const steps = (x, z, w, h, depth, n, tone = stone, y = 0) => {
    forN(n, (i, n) =>
      b(
        x,
        y + (h * (i + 0.5)) / n,
        z - (depth * (i + 0.5)) / n,
        w,
        h / n + 0.005,
        depth / n + 0.01,
        tone,
      ),
    );
  };
  const jamb = (x, y, z, r, h, tone = ivory) => {
    c(x, y + h / 2, z, r, h, tone, 0.89, 14);
    for (const a of [0.05, 0.94])
      c(x, y + a * h, z, r * 1.27, 0.101 * h, pale, 1, 14);
  };
  const arch = (x, y, z, w, h, color = ivory) => {
    const R = w / 2;
    two((s) => b(x + s * R, y + (h - R) / 2, z, 0.102, h - R, 0.12, color));
    forN(10, (i, n) => {
      const a = (pi * i) / n,
        d = (pi * (i + 1)) / n;
      line(
        [x + R * cos(a), y + h - R + R * sin(a), z],
        [x + R * cos(d), y + h - R + R * sin(d), z],
        0.061,
        color,
      );
    });
  };
  const clock = (x, y, z, r) => {
    const frame = c(x, y, z, r, 0.11, brass);
    frame.rotation.x = pi / 2;
    const face = c(x, y, z + 0.051, r * 0.885, 0.06, pale);
    face.rotation.x = pi / 2;
    forN(12, (i, n) => {
      const a = (i * tau) / n;
      b(
        x + r * 0.73 * sin(a),
        y + r * 0.73 * cos(a),
        z + 0.092,
        0.021,
        r * 0.17,
        0.026,
        ink,
      ).rotation.z = -a;
    });
    const needle = group(live, x, y, z + 0.116);
    box(needle, 0, r * 0.31, 0, 0.041, r * 0.68, 0.041, ink);
    line(
      [x, y, z + 0.103],
      [x - r * 0.413, y + r * 0.23, z + 0.103],
      0.027,
      ink,
    );
    disk(x, y, z + 0.127, 0.05, 0.05, 0.04, red);
    anim.push((t) => (needle.rotation.z = -0.56 - t * 0.33));
  };
  const facade = (x, z, w, h, d, tone, roof, cols = 7, y = 0, rows = 2) => {
    b(x, y + h / 2, z, w, h, d, tone, true);
    b(x, y + 0.129, z, w + 0.105, 0.239, d + 0.12, stone, true);
    b(x, y + h - 0.079, z, w + 0.179, 0.149, d + 0.113, ivory, true);
    b(x, y + h + 0.067, z, w + 0.123, 0.156, d + 0.087, roof, true);
    forN(cols, (i, n) =>
      forN(rows, (j, a) => {
        const px = x + ((i + 0.5) / n - 0.5) * w * 0.93;
        const py = y + 0.145 + (h * 0.876 * (j + 0.5)) / a;
        const edge = z + d / 2;
        const pwidth = (w * 0.51) / n,
          ph = (h * 0.44) / a;
        b(px, py, edge + 0.012, pwidth + 0.076, ph + 0.083, 0.09, ivory, true);
        b(
          px,
          py,
          edge + 0.065,
          pwidth,
          ph,
          0.067,
          (j + i) % 5 ? slate : ink,
          true,
        );
        b(px, py, edge + 0.103, 0.023, ph, 0.02, pale);
        b(
          px,
          py - ph * 0.57,
          edge + 0.112,
          pwidth + 0.107,
          0.053,
          0.114,
          stone,
        );
      }),
    );
  };
  const visitor = (x, z, color, a = 0.61, y = 0.053) => {
    const g = person(still, x, z, color);
    g.position.y = y;
    g.scale.setScalar(a);
  };
  const stroll = (z, from, to, v, shade, h = 0.061) => {
    const g = person(live, from, z, shade);
    g.scale.setScalar(0.65);
    anim.push((t) => {
      g.position.x = from + (to - from) * (0.5 + 0.5 * sin(t * 0.37 + v));
      g.position.y = h + 0.024 * Math.abs(sin(t * 6.25));
    });
  };
  const boat = (z, x, shade) => {
    const hull = group(live, x, 0.09, z);
    box(hull, 0, 0.064, 0, 1.365, 0.199, 0.539, shade, true);
    box(hull, -0.03, 0.246, 0, 0.799, 0.196, 0.408, pale, true);
    box(hull, -0.03, 0.355, 0, 0.76, 0.062, 0.421, ink, true);
    forN(4, (j) =>
      box(hull, 0.178 * j - 0.319, 0.244, 0.203, 0.128, 0.106, 0.035, deep),
    );
    anim.push((t) => {
      hull.position.x = x + 1.58 * sin(t * 0.415);
      hull.position.y = 0.078 + 0.028 * sin(t * 1.662);
      hull.rotation.z = 0.024 * sin(t * 2.07);
    });
  };
  const coast = (start = 1.14, shade = sea) => {
    b(0, 0.031, (2.575 + start) / 2, 9.31, 0.052, 2.575 - start, shade, true);
    b(0, 0.06, start, 9.34, 0.171, 0.13, stone, true);
    forN(21, (i) =>
      b(
        -4.035 + ((i * 43) % 20) * 0.407,
        0.063,
        start + 0.174 + ((2.26 - start) * ((i * 7) % 17)) / 17,
        0.17 + 0.199 * (i % 3),
        0.013,
        0.032,
        i % 2 ? surf : deep,
      ),
    );
  };
  const plot = (x, z, w, d, color = grass) =>
    b(x, 0.041, z, w, 0.086, d, color, true);
  const rampart = (x, z, w, h, tone) => {
    b(x, h / 2, z, w, h, 0.415, tone);
    b(x, h, z, w + 0.027, 0.086, 0.476, sand);
    const n = Math.ceil(w / 0.31);
    forN(n, (j) =>
      b(
        x - w / 2 + ((j + 0.5) * w) / n,
        h + 0.11,
        z,
        0.144,
        0.173,
        0.294,
        tone,
      ),
    );
  };
  const bulb = (x, y, z, r, shade) => {
    c(x, y + 0.29 * r, z, r * 0.913, 0.58 * r, ivory);
    forN(16, (j, n) => {
      const a = (j * tau) / n;
      b(
        x + 0.91 * r * sin(a),
        y + 0.29 * r,
        z + 0.91 * r * cos(a),
        r * 0.136,
        r * 0.296,
        r * 0.055,
        deep,
      ).rotation.y = a;
    });
    disk(x, y + 0.594 * r, z, r, 0.87 * r, r, shade);
    c(x, y + 1.347 * r, z, 0.355 * r, r * 0.297, shade, 0.12);
    c(x, y + 1.547 * r, z, 0.051 * r, 0.288 * r, brass, 0.432, 9);
    disk(x, y + 1.721 * r, z, 0.092 * r, 0.105 * r, 0.092 * r, brass);
  };
  const displayFlag = (x, y, z, shade) => {
    c(x, y + 0.606, z, 0.027, 1.212, ink);
    const flag = group(live, x, y + 0.979, z);
    box(flag, 0.282, 0, 0, 0.554, 0.36, 0.036, shade);
    anim.push((t) => (flag.rotation.y = 0.217 * Math.sin(2.8 * t)));
  };
  // Inset enamel base and corner studs.
  const soils = {
    kyoto: grass,
    doha: 0xeac797,
    marrakesh: 0xe3ad77,
    samarkand: 0xeed497,
    cartagena: grass,
    quebec: grass,
    edinburgh: 0xa6bd89,
    cuenca: 0xb6c577,
    brisbane: grass,
    alexandria: 0xe4c598,
  };
  b(0, -0.329, 0, 9.42, 0.292, 5.26, 0x406a76, true);
  b(0, -0.189, 0, 9.447, 0.087, 5.287, brass, true);
  b(0, -0.088, 0, 9.462, 0.194, 5.31, soils[id] ?? 0xe4dcca, true);
  two((s) => two((d) => c(s * 4.43, 0.019, d * 2.349, 0.058, 0.031, brass)));
  switch (id) {
    case "kyoto": {
      // Three distinct streams fall from the shaded ledge into the same basin.
      b(0, 0.53, -1.445, 7.88, 1.1, 1.85, 0x787f65, true);
      forN(9, (i) => {
        const x = i * 0.91 - 3.671;
        disk(
          x,
          0.43,
          -0.78,
          0.579,
          0.469 + 0.254 * (i % 3),
          0.486,
          i % 3 ? 0x869777 : 0x697566,
        );
      });
      b(0, 0.124, 1.054, 5.71, 0.22, 2.268, stone, true);
      b(0, 0.221, 1.054, 5.35, 0.093, 1.986, 0x419eab, true);
      b(0, 1.176, -0.933, 5.723, 0.266, 2.181, wood, true);
      b(0, 1.349, -0.908, 5.68, 0.111, 2.21, sand, true);
      forN(5, (i) => {
        const x = (i - 2) * 1.293;
        b(x, 1.95, -1.07, 0.128, 1.19, 0.155, red);
        b(x, 2.53, -0.95, 0.345, 0.132, 0.299, wood);
      });
      two((s) => {
        b(2.44 * s, 1.928, 0.074, 0.159, 1.257, 0.167, red2);
        b(2.443 * s, 0.634, 0.022, 0.198, 1.191, 0.179, brown);
        b(
          0,
          2.905,
          -0.903 + s * 0.69,
          6.197,
          0.163,
          1.66,
          slate,
          true,
        ).rotation.x = 0.395 * s;
        b(0, 2.637, -0.906 + s * 1.43, 6.295, 0.102, 0.121, tile, true);
        for (const zz of [-1.71, 0.26])
          oak(s * 3.635, zz, zz > 0 ? 2.13 : 2.87, s < 0 ? 0xc6532d : 0x548b50);
        b(s * 2.663, 1.58, -0.71, 0.09, 0.085, 1.481, red);
        steps(s * 3.63, 2.05, 1.18, 0.78, 1.35, 7, 0xd1bc8c);
      });
      b(0, 3.275, -0.907, 5.961, 0.192, 0.244, ink, true);
      b(0, 2.471, -0.211, 5.664, 0.174, 0.176, red);
      b(0, 1.712, -0.413, 5.061, 0.102, 0.122, red);
      forN(3, (i) => {
        const x = (i - 1) * 1.27;
        b(x, 1.385, 0.396, 0.294, 0.113, 1.339, stone, true);
        b(x, 1.444, 0.394, 0.177, 0.023, 1.351, surf);
        const curve = (t) => [x, 1.43 - 1.158 * t * t, 1.03 + 0.333 * t];
        forN(10, (j, n) =>
          line(curve(j / n), curve((j + 1) / n), 0.047, 0xbceef1),
        );
        forN(4, (j) => {
          const drop = ball(live, x, 0.32, 1.36, 0.055, 0.079, 0.058, pale);
          anim.push((t) =>
            drop.position.set(...curve((j * 0.25 + t * 1.26 + i * 0.12) % 1)),
          );
        });
        ring(x, 0.277, 1.361, 0.249, 0.021, 18, surf);
      });
      visitor(-3.194, 2.234, red, 0.59);
      visitor(3.16, 2.086, ink, 0.65);
      break;
    }
    case "doha": {
      const petals = [0xf1d5ac, 0xe8bf8a, 0xf4dcb9, 0xf9e6c7, 0xd7a978];
      // Interleaved tilted discs around a small courtyard.
      facade(0.13, -1.16, 3.43, 1.47, 1.301, ivory, sand, 9);
      two((s) => {
        facade(1.359 * s, -1.02, 0.914, 1.857, 1.63, stone, ivory, 2);
        forN(5, (i) => {
          const a = i * 0.656;
          const x = s * (2.418 + 0.998 * cos(a)),
            z = -0.472 + 1.056 * sin(a);
          b(x, 0.614, z, 1.255, 1.224, 1.067, 0xe6bd91, true);
          const plate = c(
            x,
            1.165 + 0.194 * sin(i * 2),
            z,
            1.085 + 0.33 * (i % 3 === 1),
            0.227,
            petals[(i + (s + 1)) % 5],
            0.929,
            36,
          );
          plate.rotation.z = s * (i % 2 ? -0.971 : 0.492);
          plate.rotation.x = -0.342 - 0.237 * cos(a);
        });
        oak(4.009 * s, 1.282, 1.435, fern, true);
      });
      b(0, 0.463, 0.879, 2.923, 0.924, 0.958, ink, true);
      forN(15, (i) =>
        b((i - 7) * 0.171, 0.467, 1.382, 0.021, 0.908, 0.038, brass),
      );
      forN(5, (i) => {
        const plate = c(
          (i - 2) * 0.92,
          1.157 + 0.617 * cos(i * 1.84),
          1.153,
          1.096 + 0.234 * (i % 2),
          0.154,
          petals[i],
          0.89,
          43,
        );
        plate.rotation.x = 0.38 + 0.512 * sin(i * 1.132);
        plate.rotation.z = -0.313 + sin(i * 1.63) * 0.721;
      });
      plot(0, 2.067, 5.73, 0.343, ivory);
      stroll(2.094, -2.2, 2.2, 0.35, red, 0.11);
      break;
    }
    case "saigon": {
      facade(0, -0.828, 7.871, 2.313, 2.051, ivory, 0x648e80, 17);
      b(0, 1.38, 0.336, 7.493, 1.06, 0.164, slate);
      forN(39, (i) => {
        const x = (i - 19) * 0.19;
        forN(3, (j) => {
          const center = 1.014 + 0.373 * j;
          b(x, center, 0.506, 0.077, 0.371, 0.157, pale, true);
          b(x, center - 0.128, 0.545, 0.146, 0.074, 0.15, ivory, true);
          b(x, center + 0.107, 0.545, 0.134, 0.052, 0.143, stone, true);
        });
      });
      b(0, 1.998, 0.447, 7.844, 0.119, 0.56, stone);
      b(0, 0.786, 0.51, 7.844, 0.143, 0.908, pale);
      b(0, 2.518, -0.75, 2.99, 0.371, 1.465, ivory);
      b(0, 2.59, -0.014, 2.517, 0.172, 0.043, slate);
      displayFlag(0, 2.74, -0.789, red);
      two((s) => {
        plot(2.785 * s, 1.546, 2.791, 1.665, grass);
        forN(6, (i) =>
          disk(
            s * (1.787 + i * 0.385),
            0.203,
            1.663,
            0.241,
            0.227,
            0.29,
            i % 2 ? fern : jade,
          ),
        );
        oak(s * 4.267, 0.56, 2.153, fern, true);
      });
      steps(0, 1.387, 2.325, 0.474, 0.973, 6, stone);
      c(0, 0.11, 1.948, 0.721, 0.204, stone);
      c(0, 0.218, 1.948, 0.617, 0.024, sea);
      forN(5, (i, n) => {
        const drop = ball(live, 0, 0.3, 1.9, 0.046, 0.066, 0.046, surf);
        anim.push((t) => {
          const f = (t * 0.742 + i * 0.341) % 1;
          drop.position.set(
            0.5 * f * cos((tau * i) / n),
            0.268 + 1.634 * f * (1 - f),
            1.943 + 0.5 * f * sin((tau * i) / n),
          );
        });
      });
      break;
    }
    case "samarkand": {
      // The open side reveals two concentric shells.
      two((s) => {
        facade(2.738 * s, -0.99, 2.176, 1.407, 1.731, stone, deep, 4);
        c(3.6 * s, 1.36, -0.339, 0.186, 2.72, sand, 0.779);
        forN(5, (i) =>
          c(
            3.6 * s,
            0.413 + 0.514 * i,
            -0.339,
            0.211 - 0.012 * i,
            0.118,
            i % 2 ? deep : aqua,
          ),
        );
        c(3.6 * s, 2.631, -0.339, 0.261, 0.196, tile);
        c(3.6 * s, 2.853, -0.339, 0.242, 0.279, aqua, 0.19);
        oak(4 * s, 0.961, 1.076, jade);
        forN(4, (j) =>
          plot(
            s * (1.067 + j * 0.75),
            1.777,
            0.566,
            1.164,
            j % 2 ? grass : sage,
          ),
        );
      });
      c(0, 0.694, -0.45, 1.671, 1.359, sand, 1, 8).rotation.y = pi / 8;
      c(0, 1.482, -0.45, 1.292, 0.5, deep);
      c(0, 1.791, -0.45, 1.362, 0.181, aqua);
      forN(36, (i, n) => {
        const a = (i * tau) / n;
        b(
          1.294 * sin(a),
          1.481,
          -0.45 + 1.294 * cos(a),
          0.111,
          0.312,
          0.062,
          i % 2 ? gold : surf,
        ).rotation.y = a;
      });
      disk(0, 1.889, -0.45, 0.869, 0.893, 0.869, ivory);
      forN(32, (i, n) => {
        const a = (i * tau) / n;
        if (a < 0.77 || a > tau - 0.524) return;
        const xy = (f) => {
          const r = 1.25 * cos(1.544 * f) + 0.224 * sin(pi * f);
          return [
            r * sin(a),
            1.928 + 1.476 * sin(f * 1.458),
            -0.45 + r * cos(a),
          ];
        };
        forN(8, (j, n) =>
          line(xy(j / n), xy((j + 1) / n), 0.14, i % 2 ? 0x258ab5 : 0x2574ad),
        );
      });
      c(0, 3.487, -0.45, 0.07, 0.533, brass, 0.13);
      disk(0, 3.609, -0.45, 0.126, 0.125, 0.126, gold);
      b(0, 0.651, 1.102, 1.211, 1.297, 0.318, tile);
      arch(0, 0.034, 1.309, 0.885, 1.134, ivory);
      steps(0, 2.246, 1.371, 0.202, 1.073, 4);
      stroll(2.43, -2, 1.8, 0, brick);
      break;
    }

    case "edinburgh": {
      forN(8, (i, n) => {
        const a = (i * tau) / n;
        disk(
          2.988 * cos(a),
          0.166,
          1.35 * sin(a),
          1.443,
          0.63 + 0.27 * sin(i * 1.65),
          0.916,
          i % 2 ? 0x919581 : 0x818473,
        );
      });
      b(0, 0.47, -0.36, 7.846, 0.939, 2.843, 0xc1b191, true);
      rampart(-1.593, 0.977, 4.4, 1.45, 0xbbad91);
      facade(-0.953, -1.017, 3.06, 1.475, 1.838, stone, slate, 5, 0.919);
      for (const i of [-1, 1]) {
        let x = 2.83 * i,
          y = i < 0 ? 2.31 : 1.855;
        b(x, y / 2, -0.473, 1.39, y, 1.78, 0xd5c3a2, true);
        b(x, y, -0.473, 1.564, 0.242, 1.966, stone, true);
        forN(5, (j) =>
          two((s) =>
            b(
              x + 0.31 * (j - 2),
              y + 0.192,
              -0.461 + 0.82 * s,
              0.21,
              0.233,
              0.26,
              stone,
            ),
          ),
        );
        two((s) => b(x + s * 0.32, y - 0.459, 0.422, 0.121, 0.306, 0.106, ink));
      }
      displayFlag(-1.358, 2.583, -1.126, slate);
      c(1.765, 0.62, 0.928, 1.541, 1.246, 0xb8a185, 1, 18);
      c(1.765, 1.267, 0.928, 1.588, 0.124, stone, 1, 18);
      const timeGun = group(still, 1.637, 1.674, 1.104);
      timeGun.rotation.y = 0.472;
      two((s) => {
        let wheel = post(
          timeGun,
          s * 0.355,
          -0.091,
          0,
          0.247,
          0.108,
          dark,
          1,
          14,
        );
        wheel.rotation.z = pi / 2;
        ball(timeGun, 0.429 * s, -0.091, 0, 0.059, 0.125, 0.131, sand);
      });
      box(timeGun, 0, 0, 0, 0.67, 0.185, 1.011, slate, true);
      rod(timeGun, [0, 0.119, -0.47], [0, 0.358, 1.197], 0.167, ink);
      disk(-0.319, 1.909, 0.159, 0.691, 0.683, 0.094, ivory);
      clock(-0.319, 1.91, 0.318, 0.631);
      const ping = group(live, 2.209, 2.031, 2.155);
      forN(3, (j) => {
        const w = group(ping);
        forN(13, (i, n) => {
          const p = (v) => [
            0.065 * v,
            0.219 * cos(tau * v),
            0.219 * sin(tau * v),
          ];
          rod(w, p(i / n), p((i + 1) / n), 0.017, brass);
        });
        anim.push((t) => {
          const f = (t * 0.421 + j / 3) % 1;
          w.visible = f < 0.839;
          w.position.set(f * 0.8, f * 0.29, f * 1.037);
          w.rotation.y = -1.017;
          w.scale.setScalar(0.812 + f * 1.8);
        });
      });
      visitor(1.057, 1.49, brick, 0.587, 1.337);
      oak(-3.53, 1.55, 1.14, fern);
      break;
    }
    case "newdelhi": {
      // A stepped gnomon and radial instrument.
      plot(0, 0, 9.17, 4.939, grass);
      const stoneRed = 0xc75c39;
      const side = -0.384;
      forN(28, (i, n) => {
        const f = (i + 0.5) / n,
          h = 0.13 + f * 3.039;
        b(
          -3.641 + 4.298 * f,
          h / 2 + 0.051,
          side,
          4.308 / n,
          h,
          0.91,
          stoneRed,
        );
        b(-3.641 + 4.298 * f, h + 0.076, side, 4.32 / n, 0.062, 0.812, ivory);
      });
      two((s) =>
        line(
          [-3.674, 0.235, side + 0.49 * s],
          [0.686, 3.364, side + 0.49 * s],
          0.071,
          brick,
        ),
      );
      forN(2, (i) => {
        b(1.04 + i * 0.55, 1.64, side, 0.453, 3.178, 0.904, stoneRed);
        b(1.04 + i * 0.55, 3.252, side, 0.53, 0.123, 1.043, ivory);
      });
      forN(33, (i, n) => {
        const a = pi * (i / (n - 1) - 0.5);
        const x = -0.21 + 3.39 * sin(a),
          z = 1.89 * cos(a) - 0.323;
        const y = 0.311 + 1.066 * (1 - cos(a));
        b(x, y / 2, z, 0.4, y, 0.282, red2).rotation.y = a;
        b(x, y + 0.037, z, 0.391, 0.057, 0.293, ivory).rotation.y = a;
        b(
          x,
          y + 0.069,
          z,
          0.028,
          0.019,
          i % 4 ? 0.098 : 0.221,
          ink,
        ).rotation.y = a;
      });
      c(3.381, 0.209, -0.5, 0.927, 0.31, brick);
      c(3.381, 0.418, -0.5, 0.848, 0.189, ivory);
      c(3.381, 1.19, -0.5, 0.113, 1.584, red2, 0.92, 11);
      const hand = group(live, 3.381, 0.528, -0.5);
      box(hand, 0, 0.015, 0.418, 0.052, 0.02, 0.85, ink);
      anim.push((t) => (hand.rotation.y = t * 0.29));
      oak(-3.857, -1.628, 1.756, jade);
      oak(-4.098, 1.081, 1.281, fern);
      stroll(2.19, -1.5, 2.78, 1, slate, 0.117);
      break;
    }
    case "sanfrancisco": {
      coast(1.164);
      facade(0, -0.586, 8.349, 1.503, 1.713, 0xe1d3b9, 0x687d76, 15, 0, 2);
      forN(12, (i) => {
        const x = 0.672 * (i - 5.5);
        b(x, 0.458, 0.419, 0.43, 0.761, 0.121, slate, true);
        arch(x, 0, 0.508, 0.513, 1.012, stone);
      });
      b(0, 1.611, -0.249, 1.174, 3.222, 1.181, ivory, true);
      b(0, 2.124, -0.249, 1.239, 0.132, 1.298, sand);
      b(0, 3.133, -0.249, 1.35, 0.137, 1.353, stone);
      clock(0, 2.627, 0.397, 0.43);
      b(0, 3.357, -0.227, 0.859, 0.31, 0.884, ivory);
      forN(4, (i) =>
        b(0.177 * (i - 1.5), 3.318, 0.227, 0.103, 0.194, 0.101, slate),
      );
      c(0, 3.807, -0.225, 0.841, 0.642, 0x629284, 0.05, 4).rotation.y = pi / 4;
      c(0, 4.159, -0.225, 0.067, 0.313, gold, 0.31, 9);
      for (const x of [-3.8, -2.2, 2.2, 3.8]) {
        c(x, 0.39, 0.956, 0.032, 0.78, ink);
        disk(x, 0.847, 0.956, 0.098, 0.119, 0.098, pale);
      }
      boat(1.948, 1.368, brick);
      boat(1.699, -2.064, tile);
      stroll(0.825, -1.58, 2.08, 0.32, red);
      break;
    }
    case "dunedin": {
      facade(0, -1.238, 7.801, 1.822, 1.294, 0x564943, slate, 13);
      forN(9, (i) => {
        const x = 0.78 * (i - 4);
        b(x, 0.553, -0.523, 0.62, 0.972, 0.097, slate);
        arch(x, 0.066, -0.421, 0.637, 1.271, ivory);
      });
      b(-2.674, 1.6, -0.928, 1.358, 3.2, 1.459, brown, true);
      forN(6, (i) =>
        b(-2.674, 0.47 + 0.471 * i, -0.928, 1.399, 0.072, 1.505, stone),
      );
      c(-2.674, 3.419, -0.928, 1.159, 0.813, tile, 0.09, 4).rotation.y = pi / 4;
      clock(-2.674, 2.479, -0.153, 0.455);
      // Mosaic platform, depicted as an inlaid locomotive motif.
      b(0, 0.065, 0.897, 5.357, 0.105, 2.403, slate, true);
      forN(19, (i) =>
        forN(8, (j) =>
          b(
            (i - 9) * 0.261,
            0.136,
            -0.067 + 0.277 * j,
            0.251,
            0.036,
            0.267,
            (i + j) % 2 ? ivory : 0xc4d8cb,
            true,
          ),
        ),
      );
      b(-0.356, 0.182, 1.003, 2.014, 0.042, 0.543, deep);
      b(0.773, 0.188, 0.826, 0.859, 0.056, 0.887, deep);
      b(-1.159, 0.191, 0.6, 0.34, 0.057, 0.353, deep);
      forN(3, (i) => c(-0.994 + i * 0.936, 0.197, 1.358, 0.242, 0.061, ink));
      b(0.766, 0.217, 0.758, 0.371, 0.037, 0.336, gold);
      const train = group(live, -2.278, 0.068, 2.274);
      two((s) => b(0, 0.06, 2.274 + s * 0.146, 8.11, 0.034, 0.049, slate));
      forN(4, (i) => {
        const x = 0.677 * (i - 1.5);
        box(
          train,
          x,
          0.216,
          0,
          0.59,
          0.303,
          0.36,
          i === 3 ? tile : brick,
          true,
        );
        box(train, x, 0.388, 0, 0.618, 0.062, 0.388, ivory, true);
        forN(3, (j) =>
          box(
            train,
            x + 0.154 * (j - 1),
            0.233,
            0.188,
            0.105,
            0.129,
            0.019,
            pale,
          ),
        );
      });
      anim.push((t) => (train.position.x = 2.383 * sin(0.414 * t)));
      oak(-4.126, 0.663, 1.647);
      oak(4.112, 0.718, 1.409);
      break;
    }

    case "madrid": {
      // Portico and a cut-away gallery with specimen cases and framed studies.
      facade(-1.81, -0.987, 4.795, 2.617, 2.027, 0xd88a64, slate, 8);
      steps(-1.75, 1.575, 3.555, 0.403, 0.92, 8, ivory);
      b(-1.75, 0.203, 0.415, 3.6, 0.419, 0.609, stone);
      forN(6, (i) => jamb(-3.14 + 0.556 * i, 0.409, 0.51, 0.117, 1.908));
      b(-1.752, 2.384, 0.314, 3.618, 0.299, 0.831, ivory);
      b(-1.752, 2.573, 0.301, 3.788, 0.129, 0.911, stone);
      b(-1.752, 2.742, 0.291, 3.616, 0.218, 0.789, ivory);
      b(-1.752, 2.871, 0.269, 3.75, 0.089, 0.855, slate);
      b(2.296, 0.079, 0, 3.647, 0.16, 4.116, wood, true);
      b(2.28, 1.501, -1.773, 3.878, 2.937, 0.309, 0x337571, true);
      b(2.29, 2.946, -1.773, 4.001, 0.207, 0.432, ivory, true);
      forN(2, (i) => {
        const x = 1.372 + 1.795 * i;
        b(x, 1.651, -1.591, 1.286, 1.535, 0.177, brass);
        b(x, 1.651, -1.488, 1.091, 1.352, 0.058, i === 0 ? 0x91cbc7 : 0xeac776);
        disk(
          x + 0.175,
          1.963,
          -1.439,
          0.226,
          0.226,
          0.036,
          i === 0 ? ivory : red,
        );
        b(x, 1.253, -1.435, 0.992, 0.367, 0.036, i === 0 ? tile : 0xb95347);
        b(x, 0.683, -1.481, 0.479, 0.086, 0.039, pale);
      });
      b(2.446, 0.358, 0.663, 0.867, 0.394, 0.889, ivory);
      const stoneTree = group(live, 2.446, 0.543, 0.663);
      forN(5, (i, n) => {
        const a = (tau * i) / n;
        const q = post(
          stoneTree,
          0.123 * sin(a),
          0.336,
          0.123 * cos(a),
          0.13,
          0.597 + i * 0.134,
          i % 2 ? 0x33b2ae : deep,
          0.05,
          6,
        );
        q.rotation.z = 0.312 * sin(a);
        q.rotation.x = -0.293 * cos(a);
      });
      anim.push((t) => (stoneTree.rotation.y = t * 0.37));
      oak(-4.09, 1.25, 1.452, fern);
      stroll(2.151, -2.812, 0.818, 0.133, slate);
      visitor(3.581, 1.542, red, 0.73, 0.159);
      break;
    }
    case "vienna": {
      b(0, 0.06, 0, 9.083, 0.116, 4.917, 0xe0bf89, true);
      b(0, 1.78, -1.856, 8.71, 3.452, 0.307, 0xc38d63, true);
      b(0, 3.503, -1.774, 8.974, 0.233, 0.469, ivory);
      b(0, 2.73, -1.626, 8.831, 0.133, 0.167, gold);
      steps(0, 2.287, 3.64, 1.37, 2.728, 15, pale, 0.088);
      b(0, 0.778, -0.996, 3.62, 1.456, 1.189, 0xd4b891);
      forN(5, (i) => {
        const x = (i - 2) * 1.66;
        b(x, 2.018, -1.668, 1.346, 1.066, 0.084, 0xb97945);
        b(x, 2.035, -1.583, 1.208, 0.926, 0.081, i % 2 ? tile : 0x29415b);
        arch(x, 1.47, -1.438, 1.224, 1.233, ivory);
        disk(x, 2.19, -1.497, 0.194, 0.209, 0.038, i % 2 ? gold : peach);
        c(x, 1.808, -1.47, 0.242, 0.495, i % 2 ? red : sea, 0.533, 5);
        b(x, 3.095, -1.612, 1.241, 0.418, 0.124, brass);
        b(x, 3.091, -1.539, 1.095, 0.292, 0.037, i % 2 ? brick : deep);
        disk(x, 3.084, -1.512, 0.142, 0.117, 0.027, ivory);
      });
      forN(6, (i) => jamb(-4.15 + i * 1.66, 1.379, -1.264, 0.116, 2.071, sand));
      two((s) => {
        forN(10, (j) => {
          const y = 0.336 + (1.312 * j) / 9,
            z = 2.148 - 0.289 * j;
          jamb(1.839 * s, y, z, 0.074, 0.511, stone);
        });
        line(
          [1.839 * s, 0.828, 2.191],
          [1.839 * s, 2.185, -0.49],
          0.081,
          brown,
        );
        b(3.03 * s, 0.535, -0.919, 2.253, 1.043, 1.473, ivory);
        forN(3, (i) =>
          jamb((2.235 + 0.798 * i) * s, 0.044, 0.255, 0.125, 2.938, 0xce9f65),
        );
        b(3.03 * s, 3.024, -0.532, 2.308, 0.191, 2.063, stone);
        c(2.4 * s, 0.449, 1.789, 0.22, 0.848, stone);
        c(2.4 * s, 1.216, 1.789, 0.047, 0.799, ink);
        disk(2.4 * s, 1.668, 1.789, 0.193, 0.219, 0.193, gold);
      });
      const guest = person(live, 0.261, 1.276, red);
      guest.scale.setScalar(0.671);
      anim.push((t) => {
        const v = 0.5 + 0.5 * sin(0.439 * t);
        guest.position.set(0.138, 0.223 + 1.272 * v, 2.137 - 2.54 * v);
      });
      break;
    }
    case "chicago": {
      const glass = [
        0x47aca1, 0xf7ce72, 0x529ac9, 0xffe4a2, 0x268482, 0x9ccdda,
      ];
      b(0, 0.126, -0.206, 8.486, 0.241, 3.697, stone, true);
      forN(30, (i) =>
        b(
          -3.875 + 0.267 * i,
          0.253,
          1.146,
          0.217,
          0.022,
          0.343,
          i % 2 ? slate : ivory,
        ),
      );
      two((s) => {
        const x = s * 2.041;
        forN(12, (i, n) => {
          const a = (i * tau) / n;
          jamb(
            x + 1.429 * sin(a),
            0.182,
            -0.211 + 1.429 * cos(a),
            0.093,
            1.479,
            ivory,
          );
        });
        c(x, 1.605, -0.201, 1.536, 0.155, sand, 1, 36);
        ring(x, 1.735, -0.205, 1.527, 0.055, 36, ink);
        const strips = s < 0 ? 20 : 16;
        const h = s < 0 ? 0.997 : 1.36;
        forN(strips, (i, n) => {
          const a = (i * tau) / n;
          const pt = (f) => [
            x + 1.495 * sin(a) * cos(f),
            1.739 + h * sin(f),
            -0.211 + 1.495 * cos(a) * cos(f),
          ];
          forN(7, (j, count) => {
            const v = ((j + 0.5) * 1.5) / count;
            const [xx, yy, zz] = pt(v);
            const node = group(still, xx, yy, zz);
            node.rotation.y = a;
            const plate = box(
              node,
              0,
              0,
              0,
              (2.988 * pi * cos(v)) / n,
              0.088,
              0.335,
              glass[(i + j * (s + 2)) % 6],
              true,
            );
            plate.rotation.x = pi / 2 - v;
            if (!(j % 2)) disk(xx, yy + 0.046, zz, 0.067, 0.073, 0.067, brass);
            line(
              pt((j * 1.51) / count),
              pt(((j + 1) * 1.51) / count),
              0.024,
              ink,
            );
          });
        });
        c(x, 1.779 + h, -0.201, 0.256, 0.123, brass, 0.361, 18);
        forN(3, (j) =>
          ring(
            x,
            1.788 + h * sin(0.345 + j * 0.339),
            -0.211,
            1.492 * cos(0.345 + j * 0.339),
            0.019,
            36,
            ink,
          ),
        );
      });
      steps(0, 2.177, 3.635, 0.26, 0.697, 4, pale);
      visitor(0.71, 1.319, red, 0.613, 0.251);
      stroll(2.363, -3.49, 3.613, 2, ink);
      break;
    }
    case "valparaiso": {
      coast(1.828, 0x2b9ba8);
      forN(3, (i) => {
        b(
          0,
          0.166 + 0.328 * i,
          -0.294 - i * 0.487,
          8.816 - i * 0.221,
          0.326,
          4.024 - i * 0.982,
          0xc2aa76,
          true,
        );
        b(
          0,
          0.339 + 0.329 * i,
          -0.294 - i * 0.487,
          8.756 - i * 0.22,
          0.048,
          4.009 - i * 0.982,
          grass,
          true,
        );
      });
      two((s) => {
        forN(2, (i) => {
          const x = (2.113 + 1.42 * i) * s;
          facade(
            x,
            -0.463,
            1.386,
            1.06 + 0.59 * (s > 0 ? 1 - i : i),
            1.226,
            (s > 0 ? [brass, aqua] : [brick, 0x6a92b5])[i],
            slate,
            3,
            0.62,
          );
          oak(x + 0.303, 1.116, 0.876 + 0.121 * i, fern);
        });
      });
      forN(4, (i) => {
        const x = 0.016 + i * 0.115;
        const w = i === 3 ? 1.283 : 2.023;
        const h = 0.705 + i * 0.668;
        b(
          x,
          h + 0.284,
          -0.459,
          w,
          0.721,
          1.64,
          [0xb24432, peach, 0xea5739, 0x4e9ca9][i],
          true,
        );
        b(x, h + 0.628, -0.451, w + 0.087, 0.079, 1.72, ivory, true);
        b(x, h + 0.366, 0.36, w * 0.763, 0.335, 0.081, slate);
        forN(6, (j) =>
          b(
            x + (j - 2.5) * w * 0.152,
            h + 0.366,
            0.424,
            0.056,
            0.346,
            0.063,
            ivory,
          ),
        );
      });
      b(0.807, 3.797, -0.246, 0.258, 0.713, 0.295, slate, true);
      b(0.803, 4.15, -0.246, 0.351, 0.109, 0.391, red2);
      boat(2.204, 0.499, ivory);
      break;
    }

    case "quebec": {
      // A plan-view motif with five projecting bastions.
      b(0, 0.063, 0, 9.19, 0.123, 5.06, 0xa4cb90, true);
      const wallPts = [];
      forN(10, (i, n) => {
        const a = ((i + 1) * tau) / n;
        const u = i % 2 === 1;
        wallPts.push([
          (u ? 3.974 : 2.163) * sin(a),
          0.522,
          (u ? 2.402 : 1.359) * cos(a),
        ]);
        if (u) {
          const diskX = 3.418 * sin(a),
            diskZ = 2.091 * cos(a);
          c(diskX, 0.566, diskZ, 0.52, 0.874, 0x827963, 0.911, 5).rotation.y =
            a;
          c(diskX, 1.016, diskZ, 0.465, 0.065, fern, 1, 5).rotation.y = a;
        }
      });
      forN(10, (i, n) => {
        const [x, y, z] = wallPts[i],
          [a, , d] = wallPts[(i + 1) % n];
        const angle = Math.atan2(z - d, a - x);
        const r = group(still, (x + a) / 2, y, (z + d) / 2);
        r.rotation.y = angle;
        const width = Math.hypot(a - x, d - z);
        box(r, 0, 0.007, 0, width + 0.115, 0.798, 0.34, 0x8a8372);
        box(r, 0, 0.409, 0, width + 0.17, 0.11, 0.432, stone);
        forN(6, (j) =>
          box(
            r,
            (width * (j - 2.5)) / 6,
            0.206,
            0.172,
            0.084,
            0.166,
            0.037,
            ink,
          ),
        );
      });
      c(0, 0.111, 0, 1.42, 0.052, 0xbca882);
      two((s) =>
        facade(s * 1.057, -0.164, 1.21, 0.911, 0.971, stone, brick, 3, 0.14, 1),
      );
      displayFlag(0, 0.134, 0.178, red);
      stroll(1.887, -3.555, -1.733, 0.45, ink, 0.13);
      oak(-4.076, 1.466, 0.926);
      oak(4.156, -1.621, 1.193, jade);
      break;
    }
    case "cartagena": {
      // Set the front wall back to show the lower corridor in section.
      b(0, 0.32, -0.635, 8.053, 0.621, 3.213, 0xc4a872, true);
      b(0.098, 1.088, -0.916, 6.967, 1.19, 2.45, 0xcc924d, true);
      b(0.468, 1.966, -1.093, 4.159, 0.724, 1.905, 0xd5a475, true);
      rampart(0.443, -0.391, 4.129, 2.444, sand);
      displayFlag(-0.124, 2.356, -1.203, brass);
      for (const x of [-2.784, 2.906]) {
        c(x, 1.246, -0.246, 0.861, 1.775, sand, 0.735, 10);
        c(x, 2.146, -0.246, 0.719, 0.176, stone, 1, 10);
        c(x, 2.508, -0.246, 0.289, 0.595, 0xe6bc84, 0.841, 10);
        c(x, 2.867, -0.246, 0.343, 0.212, 0xb0855f, 0.324, 10);
        b(x, 2.523, 0.033, 0.071, 0.178, 0.05, ink);
      }
      b(0, 0.436, 0.917, 7.969, 0.831, 0.422, 0x75513d);
      b(0, 0.915, 0.933, 8.165, 0.204, 0.773, sand, true);
      b(0, 0.097, 1.352, 8.093, 0.175, 0.956, 0xcbad88, true);
      forN(10, (j) => {
        const x = (j - 4.5) * 0.78;
        arch(x, 0.156, 1.446, 0.649, 0.732, stone);
        b(x, 0.481, 1.146, 0.512, 0.522, 0.061, dark, true);
      });
      const lantern = group(live);
      ball(lantern, 0, 0, 0, 0.064, 0.083, 0.065, gold);
      anim.push((t) =>
        lantern.position.set(
          3.399 * sin(0.521 * t),
          0.478 + 0.022 * cos(t * 5),
          1.697,
        ),
      );
      oak(-4.089, -0.944, 2.082, jade, true);
      oak(4.019, 1.58, 1.575, fern, true);
      steps(-2.583, 2.264, 1.461, 0.267, 1.04, 4);
      break;
    }
    case "alexandria": {
      coast(0.727, deep);
      b(-1.606, 0.461, -0.617, 4.997, 0.898, 2.562, sand, true);
      b(-1.606, 1.247, -0.693, 3.155, 2.47, 2.122, stone, true);
      forN(5, (i) =>
        forN(2, (j) =>
          b(
            -2.697 + 0.545 * i,
            1.339 + j * 0.53,
            0.389,
            0.112,
            0.231,
            0.066,
            slate,
          ),
        ),
      );
      rampart(-1.611, 0.383, 3.25, 0.76, 0xcaaa7b);
      forN(10, (j) =>
        b(-3.021 + 0.313 * j, 2.58, 0.263, 0.161, 0.231, 0.187, stone),
      );
      two((s) =>
        two((d) => {
          let x = -1.605 + s * 1.598,
            z = -0.673 + d * 0.893;
          c(x, 1.422, z, 0.418, 2.842, 0xdfc796, 0.826, 14);
          c(x, 2.74, z, 0.428, 0.235, ivory, 1, 14);
          forN(8, (i, n) =>
            b(
              x + 0.328 * cos((tau * i) / n),
              2.944,
              z + 0.328 * sin((tau * i) / n),
              0.131,
              0.18,
              0.131,
              stone,
            ),
          );
          c(x, 1.642, z, 0.391, 0.071, sand, 1, 14);
          b(x, 2.253, z + 0.345, 0.065, 0.23, 0.052, ink);
        }),
      );
      b(2.554, 0.082, -0.542, 2.509, 0.132, 2.123, 0x78afa9, true);
      c(2.524, 0.868, -0.472, 0.948, 1.468, 0xdbecdc, 0.74, 4).rotation.y =
        pi / 4;
      c(2.524, 1.959, -0.472, 0.49, 0.749, 0xadd6ca, 0.91, 8);
      c(2.524, 2.512, -0.472, 0.346, 0.365, 0xbfe3d8, 0.94, 18);
      c(2.524, 2.736, -0.472, 0.504, 0.14, deep, 1, 12);
      const beam = group(live, 2.524, 2.861, -0.472);
      ball(beam, 0, 0, 0, 0.122, 0.139, 0.122, gold);
      forN(4, (j) =>
        ball(
          beam,
          0.26 + 0.31 * j,
          0,
          0,
          0.117 - 0.013 * j,
          0.043,
          0.062,
          brass,
        ),
      );
      anim.push((t) => (beam.rotation.y = t * 1.206));
      boat(1.689, 1.494, ivory);
      break;
    }
    case "cuenca": {
      // Archaeological terraces and a contemporary gallery at different levels.
      forN(6, (j) => {
        b(
          -1.461,
          0.128 + 0.238 * j,
          -0.047 - j * 0.331,
          5.448 - 0.203 * j,
          0.245,
          4.46 - 0.648 * j,
          0x96745c,
          true,
        );
        b(
          -1.461,
          0.269 + 0.238 * j,
          -0.052 - j * 0.331,
          5.431 - 0.193 * j,
          0.056,
          4.436 - 0.633 * j,
          0x7eae5a,
          true,
        );
        const extent = 5.448 - 0.203 * j;
        forN(12, (i) =>
          b(
            -1.46 + (extent * (i - 5.5)) / 12,
            0.122 + 0.236 * j,
            2.169 - 0.644 * j,
            extent / 12 - 0.011,
            0.202,
            0.084,
            [0x93866d, 0xae977e, 0xc6b69f][(i + j) % 3],
            true,
          ),
        );
      });
      forN(4, (i, n) => {
        const x = -2.975 + i * 0.933;
        b(x, 1.656, -1.532, 0.818, 0.217, 0.621, 0x9e8c6a);
        b(x, 1.747, -1.532, 0.597, 0.097, 0.413, grass);
      });
      facade(2.618, -0.388, 2.994, 2.193, 2.581, 0xd18854, slate, 7);
      b(2.617, 1.927, 0.918, 2.654, 0.222, 0.049, ink);
      forN(9, (j) =>
        b(1.531 + j * 0.273, 1.037, 1.01, 0.086, 1.8, 0.224, sand),
      );
      steps(2.637, 1.941, 2.357, 0.455, 0.99, 6, stone);
      oak(4.19, 1.773, 1.344, fern);
      oak(-3.992, -1.498, 2.36, jade);
      stroll(2.393, -2.061, 0.879, 0.35, red);
      break;
    }

    case "kualalumpur": {
      // Art deco front and two types of stalls.
      facade(0, -1.008, 7.361, 1.797, 1.721, 0x84cbbb, 0x256d87, 14);
      b(0, 1.182, -0.091, 2.667, 2.37, 0.658, 0x51afbb, true);
      b(0, 2.433, -0.109, 2.811, 0.166, 0.693, pale);
      b(0, 1.008, 0.271, 1.319, 1.76, 0.242, slate, true);
      forN(9, (i) => {
        const x = (i - 4) * 0.283;
        const h = 0.728 - 0.116 * Math.abs(i - 4);
        b(x, 2.273 + h * 0.5, 0.226, 0.218, h, 0.311, 0xd0ebcf);
        b(x, 2.22 + h, 0.263, 0.22, 0.089, 0.388, ivory);
      });
      forN(4, (i) => {
        const x = [-3.092, -1.27, 1.27, 3.092][i];
        b(
          x,
          0.369,
          1.265,
          1.48,
          0.628,
          0.712,
          i < 2 ? 0x36977e : 0xca6c49,
          true,
        );
        two((s) => b(x + 0.704 * s, 0.847, 1.11, 0.056, 1.485, 0.061, brown));
        forN(
          7,
          (j) =>
            (b(
              x + (j - 3) * 0.224,
              1.543,
              1.179,
              0.227,
              0.113,
              1.041,
              j % 2 ? ivory : i < 2 ? brass : red,
              true,
            ).rotation.x = 0.26),
        );
        if (i < 2)
          forN(14, (j) =>
            disk(
              x + ((j % 7) - 3) * 0.173,
              0.752,
              j < 7 ? 1.07 : 1.326,
              0.115,
              0.127,
              0.107,
              [fern, red, brass][j % 3],
            ),
          );
        else
          forN(5, (j) => {
            c(
              x + (j - 2) * 0.273,
              0.817,
              1.248,
              0.122,
              0.286,
              j % 2 ? aqua : ivory,
              0.551,
              14,
            );
            c(
              x + (j - 2) * 0.273,
              0.997,
              1.248,
              0.103,
              0.085,
              j % 2 ? slate : blue,
              0.981,
              14,
            );
          });
      });
      two((s) => oak(s * 4.183, -0.676, 1.911, jade, true));
      stroll(2.068, -2.597, 3.42, 2.5, slate);
      break;
    }
    case "salvador": {
      coast(1.507);
      b(0, 1.021, -0.736, 7.524, 2.142, 2.555, 0xe7c875, true);
      b(0, 2.102, -0.736, 7.68, 0.198, 2.624, pale, true);
      b(0, 1.119, -0.736, 7.621, 0.085, 2.632, ivory);
      forN(2, (j) =>
        forN(11, (i) => {
          const x = (i - 5) * 0.661,
            y = 0.062 + j * 1.06;
          b(
            x,
            y + 0.409,
            0.564,
            0.42,
            0.664,
            0.084,
            i % 2 === 0 ? deep : tile,
            true,
          );
          arch(x, y, 0.671, 0.494, 0.896, ivory);
          b(x, y + 0.391, 0.638, 0.023, 0.613, 0.034, surf);
        }),
      );
      const g = group(still, 0, 0.016, 0.344);
      post(g, 0, 1.251, 0, 1.109, 2.419, 0xf1d480, 1, 12).scale.z = 0.848;
      post(g, 0, 2.456, 0, 1.255, 0.153, stone, 1, 12).scale.z = 0.97;
      post(g, 0, 2.766, 0, 1.233, 0.569, brick, 0.21, 12).scale.z = 0.966;
      forN(5, (i) => {
        const f = 0.561 * (i - 2),
          x = 1.105 * sin(f),
          z = 0.342 + 0.853 * cos(f);
        const bay = group(still, x, 1.242, z);
        bay.rotation.y = f;
        two((d) =>
          box(
            bay,
            0,
            0.506 * d,
            0,
            0.372,
            0.708,
            0.091,
            d > 0 ? slate : wood,
            true,
          ),
        );
      });
      two((s) => {
        oak(s * 4.072, 0.707, 2.362, jade, true);
        b(
          s * 2.372,
          0.553,
          0.996,
          1.738,
          0.114,
          0.765,
          s < 0 ? jade : brick,
          true,
        ).rotation.x = 0.339;
      });
      boat(2.068, 1.671, brass);
      break;
    }
    case "perth": {
      facade(-0.027, -1.066, 7.713, 1.863, 1.917, 0xd49255, tile, 13);
      forN(5, (i) => {
        const x = (i - 2) * 1.544;
        b(x, 1.243, -0.04, 0.154, 2.369, 0.278, ivory);
        b(x, 2.357, -0.179, 0.371, 0.194, 0.496, stone);
      });
      two((s) => {
        b(2.867 * s, 0.365, 1.187, 1.644, 0.717, 1.121, ink, true);
        forN(9, (i) => {
          const n = i % 3,
            j = Math.floor(i / 3);
          b(
            s * 2.867 + (n - 1) * 0.504,
            0.859 + 0.213 * j,
            1.199,
            0.451,
            0.193,
            0.689,
            j % 2 ? 0xd9901d : gold,
            true,
          );
        });
      });
      c(0, 0.161, 0.96, 1.228, 0.308, slate);
      c(0, 0.344, 0.96, 1.149, 0.067, brass);
      const coin = group(live, 0, 1.947, 0.973);
      for (const [r, z, d, t] of [
        [1.531, 0, 0.227, 0xdaa031],
        [1.497, 0.116, 0.067, gold],
        [1.39, 0.167, 0.048, 0xf3b53a],
      ]) {
        post(coin, 0, 0, z, r, d, t, 1, 60).rotation.x = pi / 2;
      }
      forN(32, (i, n) =>
        ball(
          coin,
          1.29 * sin((tau * i) / n),
          1.29 * cos((tau * i) / n),
          0.207,
          0.035,
          0.035,
          0.03,
          0xffe98c,
        ),
      );
      // One simple raised geometric numeral, independent of the real coin design.
      box(coin, 0, 0.094, 0.19, 0.33, 1.461, 0.074, 0xffedaa, true);
      box(
        coin,
        -0.16,
        0.663,
        0.192,
        0.566,
        0.284,
        0.094,
        0xffedaa,
        true,
      ).rotation.z = 0.508;
      box(coin, 0, -0.718, 0.203, 1.122, 0.272, 0.112, 0xffedaa, true);
      anim.push((t) => (coin.rotation.y = 0.448 * sin(1.015 * t)));
      visitor(1.685, 1.793, red, 0.585);
      break;
    }
    case "brisbane": {
      coast(1.473, 0x3c95ad);
      b(-0.915, 0.104, -0.263, 5.986, 0.146, 2.562, 0xfde0a2, true);
      b(-1.118, 0.203, -0.24, 4.372, 0.072, 1.719, 0x56bfc6, true);
      forN(13, (i) =>
        b(
          -2.939 + ((i * 5) % 13) * 0.296,
          0.249,
          -0.925 + (i % 3) * 0.616,
          0.212,
          0.019,
          0.043,
          surf,
        ),
      );
      forN(6, (i) =>
        oak(-4.061 + 0.714 * i, -1.864, 1.571 + (i % 3) * 0.194, fern, true),
      );
      two((s) => oak(3.985 * s, 0.644, 1.869, jade, true));
      forN(4, (i) => {
        const x = -3.172 + 0.918 * i;
        c(x, 0.38, 0.841, 0.035, 0.61, wood);
        c(x, 0.768, 0.841, 0.434, 0.288, i % 2 ? red : brass, 0.071, 8);
      });
      const x = 2.213,
        z = -0.554,
        y = 2.012;
      const wheel = group(live, x, y, z);
      forN(18, (i, n) => {
        const a = (i * tau) / n,
          b = ((i + 1) * tau) / n;
        const pt = (q, r) => [sin(q) * r, cos(q) * r, 0];
        rod(wheel, pt(a, 1.721), pt(b, 1.721), 0.053, ivory);
        rod(wheel, [0, 0, 0], pt(a, 1.721), 0.023, slate);
        const car = group(wheel, ...pt(a, 1.722));
        box(car, 0, -0.093, 0, 0.263, 0.204, 0.365, i % 2 ? tile : brick, true);
        box(car, 0, 0.046, 0, 0.207, 0.117, 0.289, surf, true);
        anim.push((t) => (car.rotation.z = -0.161 * t));
      });
      anim.push((t) => (wheel.rotation.z = 0.161 * t));
      two((s) =>
        two((d) =>
          line(
            [x + 0.979 * s, 0.071, z + 0.489 * d],
            [x, y, z + 0.126 * d],
            0.087,
            ivory,
          ),
        ),
      );
      disk(x, y, z + 0.169, 0.18, 0.159, 0.141, brass);
      boat(2.116, -1.671, ivory);
      visitor(0.898, 0.836, ink);
      break;
    }

    case "budapest": {
      facade(0, -1.149, 8.177, 1.369, 1.729, stone, red2, 19);
      const spire = (x, z, h) => {
        c(x, h * 0.333, z, 0.145, h * 0.667, pale, 0.788, 8);
        c(x, h * 0.7, z, 0.226, 0.094, ivory, 1, 8);
        c(x, h * 0.849, z, 0.193, h * 0.301, red2, 0.053, 8);
        disk(x, h, z, 0.056, 0.076, 0.056, brass);
      };
      bulb(0, 1.508, -0.693, 1.316, 0xb34838);
      forN(24, (i, n) => {
        const a = (i * tau) / n;
        const point = (t) => [
          1.312 * sin(a) * cos(t),
          2.285 + 1.144 * sin(t),
          -0.693 + 1.312 * cos(a) * cos(t),
        ];
        forN(7, (j, n) =>
          line(
            point((j * 1.423) / n),
            point(((j + 1) * 1.423) / n),
            0.021,
            peach,
          ),
        );
      });
      two((s) => {
        forN(4, (i) =>
          spire(s * (1.287 + 0.836 * i), -0.201, 2.557 + 0.359 * cos(2 * i)),
        );
        forN(7, (i) =>
          arch(s * (1.241 + 0.436 * i), 0.062, -0.239, 0.366, 0.893, ivory),
        );
        b(s * 2.495, 0.195, 0.91, 2.741, 0.352, 2.371, stone, true);
        plot(s * 2.477, 2.284, 2.727, 0.333, fern);
        forN(11, (i) => {
          b(
            s * 2.489,
            0.41,
            -0.071 + 0.186 * i,
            2.357,
            0.09,
            0.158,
            i % 2 ? ivory : 0xf9eacd,
          );
        });
        oak(s * 3.887, 1.291, 1.437, jade);
      });
      // Ninety-six miniature treads. Four flights meet on three landings.
      forN(4, (i) => {
        const y = i * 0.385;
        steps(0, 2.407 - i * 0.633, 1.859, 0.343, 0.587, 24, ivory, y);
        b(0, y + 0.331, 1.795 - 0.633 * i, 1.929, 0.083, 0.137, 0xdbc092);
        b(
          0,
          y + 0.184,
          2.118 - 0.633 * i,
          0.612,
          0.024,
          0.691,
          red2,
        ).rotation.x = 0.527;
        two((s) =>
          line(
            [0.938 * s, y + 0.246, 2.415 - 0.633 * i],
            [0.938 * s, y + 0.621, 1.816 - 0.633 * i],
            0.034,
            brass,
          ),
        );
      });
      const visitor = person(live, 0, 2.157, dark);
      visitor.scale.setScalar(0.541);
      anim.push((t) => {
        const ratio = 0.5 + 0.49 * sin(0.389 * t);
        visitor.position.set(
          0.034,
          0.047 + 1.542 * ratio,
          2.407 - 2.496 * ratio,
        );
      });
      break;
    }
    case "washington": {
      plot(0, 0, 9.24, 5.093, grass);
      b(0, 0.298, -0.585, 7.194, 0.641, 3.362, stone, true);
      b(0, 0.682, -0.585, 7.293, 0.133, 3.406, ivory, true);
      b(0, 1.387, -0.751, 5.194, 1.754, 1.532, 0xc3a884, true);
      b(0, 1.54, 0.147, 1.694, 1.574, 0.24, slate);
      // Twelve columns on each long side, six more on each end.
      two((s) => {
        forN(12, (i) =>
          jamb(
            (i - 5.5) * 0.582,
            0.725,
            -0.585 + s * 1.377,
            0.113,
            1.975,
            ivory,
          ),
        );
        forN(6, (i) =>
          jamb(
            s * 3.201,
            0.725,
            -0.585 + (i - 2.5) * 0.3934,
            0.113,
            1.975,
            ivory,
          ),
        );
        oak(4.079 * s, 1.231, 1.634, fern);
        oak(4.119 * s, -1.754, 2.203, jade);
      });
      b(0, 2.734, -0.585, 7.111, 0.31, 3.348, pale, true);
      b(0, 2.928, -0.585, 7.307, 0.117, 3.474, stone, true);
      b(0, 3.103, -0.585, 6.734, 0.246, 3.008, ivory, true);
      steps(0, 2.305, 4.614, 0.718, 1.388, 15, ivory);
      visitor(-1.341, 1.756, ink, 0.545, 0.332);
      stroll(2.437, -3.804, 3.587, 1, red, 0.112);
      break;
    }
    case "johannesburg": {
      // Exposed brick courses, reused material and coloured daylight fins.
      b(0, 0.088, -0.613, 8.686, 0.203, 3.293, 0xf2ce9b, true);
      facade(1.523, -1.097, 5.073, 2.259, 1.583, 0xd7bc8c, slate, 11);
      b(1.87, 1.109, -0.152, 4.37, 2.173, 0.222, 0x23576a);
      forN(16, (i) => {
        const tone = [gold, ivory, 0xe66f31, aqua, 0xa0cfa6, 0x6ba5c7][i % 6];
        b(
          2.837 + i * 0.249 - 2.783,
          1.569,
          0.028,
          0.139,
          1.205,
          0.193,
          tone,
          true,
        );
      });
      b(1.996, 2.288, -0.041, 5.174, 0.193, 0.988, stone, true);
      b(2.005, 0.765, 0.031, 1.687, 1.288, 0.16, wood);
      forN(8, (i) =>
        b(1.269 + i * 0.211, 0.765, 0.134, 0.024, 1.187, 0.062, sand),
      );
      const brickwork = (x, z, n, h, y = 0) => {
        forN(h, (j) =>
          forN(n + (j % 2), (i) => {
            const edge = j % 2 && (i === 0 || i === n);
            b(
              x +
                0.454 * (i - (n - 1 + (j % 2)) / 2) +
                (edge ? (i === 0 ? 0.11 : -0.11) : 0),
              y + 0.084 + 0.172 * j,
              z,
              edge ? 0.209 : 0.436,
              0.163,
              0.312,
              [0xc85836, 0x973d29, 0xdc8657, 0xaf4934][(j * 13 + 7 * i) % 4],
              true,
            );
          }),
        );
      };
      brickwork(-2.559, -0.973, 8, 14, 0.122);
      brickwork(-2.863, 0.993, 6, 5);
      brickwork(-0.029, 0.441, 3, 17);
      steps(2.104, 1.615, 3.658, 0.387, 1.304, 5, stone);
      forN(4, (i) =>
        tree(
          still,
          [-3.62, -1.415, 1.021, 3.685][i],
          -2.015,
          2.494 + (i % 3) * 0.537,
          i % 2 ? fern : jade,
        ),
      );
      forN(5, (i) =>
        b(-1.877 + 0.569 * i, 0.096, 1.853, 0.483, 0.179, 0.332, brick, true),
      );
      stroll(2.337, -3.714, 3.775, 0.213, blue);
      break;
    }
    case "marrakesh": {
      b(0, 0.049, 0.221, 8.984, 0.113, 4.271, 0xecba7f, true);
      const part = (x, z, w, h) => {
        b(x, h / 2, z, w, h, 0.493, 0xc26c42);
        forN(4, (j) =>
          b(x, h * 0.176 * (j + 1), z + 0.25, w, 0.024, 0.029, 0xd58254),
        );
        forN(Math.floor(w / 0.38), (i) =>
          b(
            x - w * 0.404 + 0.38 * i,
            h * 0.814,
            z + 0.253,
            0.073,
            0.099,
            0.042,
            brown,
          ),
        );
      };
      part(-2.892, -1.903, 2.677, 2.449);
      part(-0.353, -1.903, 2.404, 1.941);
      part(1.865, -1.903, 2.04, 2.811);
      part(3.551, -1.903, 1.335, 1.757);
      b(1.858, 0.853, -1.624, 1.114, 1.652, 0.161, 0x87452c);
      arch(1.858, 0.092, -1.46, 1.187, 2.003, 0xefaa71);
      b(0, 0.143, 0.512, 3.297, 0.135, 3.295, stone, true);
      b(0, 0.218, 0.512, 3.024, 0.013, 3.026, aqua, true);
      forN(9, (i) =>
        b(
          -1.139 + i * 0.273,
          0.236,
          0.772 + 0.668 * cos(i * 4),
          0.176,
          0.019,
          0.04,
          surf,
          true,
        ),
      );
      two((s) => {
        b(2.977 * s, 0.184, 0.512, 2.251, 0.103, 3.339, sage, true);
        forN(4, (i) => {
          const x = (2.438 + 1.093 * (i % 2)) * s,
            z = i < 2 ? -0.123 : 1.391;
          const h = i % 3 === 1 ? 1.739 : 1.408;
          tree(still, x, z, h, 0x488d4a);
          forN(7, (j, n) =>
            disk(
              x + 0.275 * h * sin((tau * j) / n),
              0.782 * h + 0.063 * (j % 3),
              z + 0.275 * h * cos((tau * j) / n),
              0.077,
              0.077,
              0.077,
              0xfa8724,
            ),
          );
        });
      });
      const bird = group(live, 0, 2.931, -0.595);
      two(
        (s) =>
          (box(
            bird,
            0.176 * s,
            0.093,
            0,
            0.409,
            0.035,
            0.14,
            pale,
            true,
          ).rotation.z = 0.381 * s),
      );
      anim.push((t) =>
        bird.position.set(
          3.881 * sin(0.416 * t),
          2.75 + 0.432 * cos(0.979 * t),
          -0.499 + 0.497 * cos(0.47 * t),
        ),
      );
      visitor(-1.53, 2.321, tile, 0.574, 0.106);
      break;
    }
    default:
      throw new RangeError("unknown landmark");
  }
  return (_, time) => anim.forEach((draw) => draw(time));
}
