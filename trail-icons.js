// Stylised tokens for a route board. The landmarks are located from data in
// the flat view. Mesh footprints, heights, colours and facades are symbolic.
const ivory = 0xfff6df,
  sand = 0xd9ab72,
  stone = 0xeee2c5,
  brick = 0xc96843,
  tile = 0x236b72,
  glass = 0x234c60,
  wood = 0x854935,
  slate = 0x315971,
  gold = 0xefaa32,
  red = 0xd54123,
  sky = 0x92cddc;

export function miniature(k, root, form, tone) {
  const { box, ball, post, rod, tree, group } = k;
  let height = 1;
  const b = (x, y, z, w, h, d, c, r = false) =>
    box(root, x, y, z, w, h, d, c, r);
  const col = (x, y, z, r, h, c, s = 1, n = 14) =>
    post(root, x, y, z, r, h, c, s, n);
  const orb = (x, y, z, w, h, d, c) => ball(root, x, y, z, w, h, d, c);
  const front = (width, base, d = 0.55) => {
    for (let i = -2; i <= 2; i++)
      b(
        (i * width) / 5,
        base + 0.105,
        d / 2 + 0.015,
        0.083,
        0.188,
        0.025,
        glass,
        true,
      );
  };
  const porch = (x, y, z, width, h, n = 5) => {
    b(x, y + 0.04, z, width + 0.085, 0.078, 0.25, stone);
    b(x, y + h, z, width + 0.055, 0.063, 0.23, ivory);
    for (let i = 0; i < n; i++)
      col(
        x + (i / (n - 1) - 0.5) * (width - 0.07),
        y + h / 2,
        z,
        0.028,
        h,
        ivory,
        0.92,
        9,
      );
  };
  const cap = (x, y, z, r, c) => {
    col(x, y + 0.044, z, r, 0.123, ivory);
    orb(x, y + 0.135, z, r * 1.05, r * 0.95, r * 1.05, c);
    col(x, y + r + 0.21, z, r * 0.079, 0.21, gold, 0.48);
  };
  const hall = (w, h, roof = tone, d = 0.56) => {
    b(0, h / 2, 0, w, h, d, stone, true);
    b(0, h + 0.012, 0, w + 0.066, 0.08, d + 0.073, roof, true);
    b(0, 0.047, 0, w + 0.077, 0.096, d + 0.14, ivory);
    front(w, 0.076, d);
  };
  const rim = (x, y, z, w, d) => {
    for (const s of [-1, 1]) {
      b(x + (s * w) / 2, y, z, 0.036, 0.072, d, ivory);
      b(x, y, z + (s * d) / 2, w, 0.072, 0.036, ivory);
    }
  };
  switch (form) {
    case "gate":
    case "temple": {
      const high = form === "temple";
      hall(0.83, 0.36, wood, 0.57);
      for (const side of [-1, 1]) {
        b(side * 0.47, 0.264, 0.29, 0.083, 0.59, 0.08, red);
        b(side * 0.235, 0.26, 0.307, 0.06, 0.48, 0.056, red);
      }
      for (let i = 0; i < (high ? 2 : 1); i++) {
        if (i) b(0, 0.72, 0, 0.56, 0.32, 0.43, ivory);
        const h = 0.48 + i * 0.404;
        for (const side of [-1, 1]) {
          const panel = b(
            0,
            h,
            side * 0.192,
            1.18 - 0.22 * i,
            0.096,
            0.51,
            tile,
            true,
          );
          panel.rotation.x = side * 0.365;
        }
        b(0, h + 0.115, 0, 0.97 - 0.19 * i, 0.087, 0.088, wood, true);
      }
      if (!high) {
        for (const side of [-1, 1]) {
          col(side * 0.37, 0.44, 0.495, 0.047, 0.86, red);
          col(side * 0.37, 0.086, 0.495, 0.08, 0.19, glass);
        }
        b(0, 0.742, 0.495, 1.085, 0.076, 0.078, red);
        b(0, 0.89, 0.495, 1.281, 0.093, 0.118, red, true);
        b(0, 0.952, 0.495, 1.32, 0.049, 0.119, glass, true);
        b(0, 0.834, 0.54, 0.111, 0.192, 0.045, gold);
      }
      height = 1.05;
      break;
    }
    case "mosque":
    case "dome":
    case "parliament":
    case "pair": {
      hall(1.095, 0.448, form === "pair" ? brick : tile);
      porch(0, 0, 0.32, 0.53, 0.396, 4);
      cap(0, 0.47, 0, 0.224, form === "parliament" ? ivory : tone);
      for (const side of [-1, 1]) {
        const x = side * 0.465;
        if (form === "mosque") {
          col(x, 0.485, 0.204, 0.065, 0.97, ivory, 0.82);
          col(x, 0.81, 0.204, 0.098, 0.078, sand);
          col(x, 1.038, 0.204, 0.078, 0.209, tile, 0.02);
        } else if (form === "pair") {
          col(x, 0.33, 0.197, 0.11, 0.672, sand);
          cap(x, 0.628, 0.197, 0.115, tone);
        } else {
          b(x, 0.275, 0, 0.21, 0.55, 0.606, ivory);
          b(x, 0.558, 0, 0.229, 0.043, 0.63, tone);
          b(x, 0.313, 0.305, 0.087, 0.21, 0.034, glass);
        }
      }
      height = form === "mosque" ? 1.187 : 1.01;
      break;
    }
    case "castle":
    case "fort": {
      const castle = form === "castle";
      hall(0.922, castle ? 0.674 : 0.356, tone);
      for (const x of [-0.464, 0.464])
        for (const z of [-0.273, 0.273]) {
          const h = castle ? (z < 0 ? 0.993 : 0.754) : 0.524;
          col(x, h / 2, z, 0.139, h, castle ? sand : stone, 1, 10);
          col(x, h - 0.02, z, 0.159, 0.058, ivory, 1, 10);
          if (castle) col(x, h + 0.143, z, 0.173, 0.341, slate, 0.021, 10);
          else
            for (const i of [-1, 0, 1])
              b(
                x + i * 0.089,
                h + 0.027,
                z + 0.102,
                0.047,
                0.079,
                0.069,
                stone,
              );
          b(x, h * 0.7, z + 0.132, 0.054, 0.113, 0.055, glass);
        }
      b(0, 0.141, 0.304, 0.164, 0.278, 0.039, wood, true);
      height = castle ? 1.284 : 0.609;
      break;
    }
    case "arch": {
      for (const s of [-1, 1]) {
        b(s * 0.323, 0.371, 0, 0.248, 0.742, 0.46, sand);
        b(s * 0.323, 0.14, 0, 0.293, 0.19, 0.51, stone);
        b(s * 0.323, 0.544, 0.232, 0.107, 0.12, 0.032, ivory);
      }
      b(0, 0.803, 0, 0.932, 0.275, 0.49, sand);
      b(0, 0.962, 0, 0.994, 0.087, 0.524, ivory);
      b(0, 1.02, 0, 0.58, 0.08, 0.42, stone);
      b(0, 0.822, 0.248, 0.358, 0.068, 0.021, wood);
      height = 1.09;
      break;
    }
    case "spire":
    case "clock":
    case "station":
    case "hall": {
      hall(1.033, 0.427, tone, 0.52);
      b(0, 0.447, 0.18, 0.285, 0.86, 0.328, form === "clock" ? sand : ivory);
      b(0, 0.216, 0.347, 0.133, 0.307, 0.04, glass, true);
      b(0, 0.83, 0.183, 0.336, 0.061, 0.375, stone);
      const peak = form === "spire" ? 0.454 : 0.235;
      col(0, 0.871 + peak / 2, 0.177, 0.232, peak, tone, 0.02, 4).rotation.y =
        Math.PI / 4;
      if (form === "clock" || form === "station" || form === "hall") {
        orb(0, 0.637, 0.36, 0.108, 0.108, 0.02, ivory);
        b(0, 0.658, 0.384, 0.017, 0.101, 0.013, glass);
        b(0.027, 0.633, 0.385, 0.073, 0.016, 0.015, glass);
      } else {
        for (const s of [-1, 1]) {
          col(0.439 * s, 0.419, -0.032, 0.097, 0.829, stone, 1, 6);
          col(0.439 * s, 0.905, -0.032, 0.113, 0.234, slate, 0.01, 6);
        }
        b(0, 0.673, 0.355, 0.086, 0.188, 0.024, glass);
      }
      height = 0.902 + peak;
      break;
    }
    case "tower":
    case "column":
    case "tv":
    case "pinnacle": {
      if (form === "tower") {
        for (let i = 0; i < 3; i++) {
          const h = 1.356 - 0.251 * i,
            x = (i - 1) * 0.23,
            z = (i - 1) * 0.12;
          b(x, h / 2, z, 0.234, h, 0.291, i % 2 ? slate : glass);
          for (let y = 0.132; y < h; y += 0.125)
            b(x, y, z + 0.148, 0.194, 0.038, 0.012, sky);
        }
        col(-0.23, 1.414, -0.12, 0.014, 0.208, ivory);
      } else if (form === "tv") {
        col(0, 0.632, 0, 0.14, 1.246, ivory, 0.35);
        col(0, 1.124, 0, 0.166, 0.14, slate, 1.242);
        col(0, 1.25, 0, 0.19, 0.133, ivory, 0.49);
        col(0, 1.382, 0, 0.035, 0.32, red, 0.09);
      } else {
        b(0, 0.101, 0, 0.38, 0.187, 0.38, stone);
        col(
          0,
          0.782,
          0,
          form === "pinnacle" ? 0.282 : 0.082,
          1.228,
          form === "pinnacle" ? ivory : sand,
          form === "pinnacle" ? 0.084 : 0.838,
          form === "pinnacle" ? 4 : 14,
        ).rotation.y = 0.785;
        if (form === "column") col(0, 1.335, 0, 0.163, 0.119, ivory);
        else col(0, 1.416, 0, 0.049, 0.095, gold, 0.006, 4);
      }
      height = 1.529;
      break;
    }
    case "bridge":
    case "water": {
      b(0, 0.079, 0, 1.276, 0.054, 0.779, sky, true);
      for (let s of [-1, 1]) {
        b(0, 0.251, s * 0.092, 1.27, 0.088, 0.174, ivory);
        col(s * 0.384, 0.384, 0, 0.03, 0.734, slate, 1, 8);
        for (const end of [-0.204, 0.202])
          rod(
            root,
            [s * 0.384, 0.748, 0],
            [s * 0.384 + end, 0.248, 0.088],
            0.014,
            ivory,
          );
        for (const z of [-0.119, 0.113])
          b(s * 0.552, 0.174, z, 0.091, 0.205, 0.11, stone);
      }
      if (form === "water")
        for (let i = 0; i < 2; i++)
          tree(root, i * 1.083 - 0.555, 0.333, 0.53, tile, true);
      height = 0.787;
      break;
    }
    case "arena": {
      col(0, 0.214, 0, 0.469, 0.373, ivory, 1.22, 24);
      col(0, 0.412, 0, 0.431, 0.035, brick);
      col(0, 0.438, 0, 0.36, 0.036, 0x63a777);
      rim(0, 0.462, 0, 0.438, 0.26);
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * i) / 5;
        col(Math.cos(a) * 0.49, 0.223, Math.sin(a) * 0.49, 0.024, 0.39, slate);
      }
      height = 0.5;
      break;
    }
    case "market": {
      for (const side of [-1, 1]) {
        const f = group(root, side * 0.316, 0, 0);
        box(f, 0, 0.156, 0, 0.543, 0.263, 0.53, wood, true);
        for (const x of [-0.238, 0.238])
          post(f, x, 0.398, 0.22, 0.024, 0.51, sand);
        for (let i = -2; i <= 2; i++)
          box(
            f,
            0.12 * i,
            0.635,
            0,
            0.12,
            0.074,
            0.798,
            i % 2 ? ivory : side < 0 ? tone : red,
            true,
          ).rotation.x = 0.12;
        for (let i = -2; i <= 2; i++)
          ball(
            f,
            i * 0.092,
            0.325,
            0.119,
            0.051,
            0.058,
            0.058,
            i % 2 ? red : gold,
          );
      }
      height = 0.735;
      break;
    }
    case "plaza":
    case "square":
    case "fountain":
    case "park": {
      col(0, 0.079, 0, 0.367, 0.13, ivory);
      col(0, 0.159, 0, 0.316, 0.05, sky);
      col(0, 0.26, 0, 0.055, 0.237, ivory);
      col(0, 0.368, 0, 0.145, 0.087, stone, 1.285);
      orb(0, 0.481, 0, 0.089, 0.113, 0.088, sky);
      for (const side of [-1, 1]) {
        tree(root, 0.479 * side, -0.245, 0.698, tile);
        b(side * 0.492, 0.189, 0.166, 0.111, 0.108, 0.265, wood, true);
      }
      if (form === "plaza" || form === "square") {
        b(0, 0.202, -0.332, 1.277, 0.302, 0.192, sand);
        b(0, 0.377, -0.332, 1.29, 0.068, 0.212, tone);
        for (let x = -3; x <= 3; x++)
          b(x * 0.135, 0.187, -0.228, 0.084, 0.155, 0.032, wood, true);
      }
      height = 0.721;
      break;
    }
    case "rail": {
      for (const side of [-1, 1])
        rod(
          root,
          [-0.511, 0.106, side * 0.143],
          [0.483, 0.859, side * 0.143],
          0.038,
          slate,
        );
      b(0.476, 0.429, 0, 0.253, 0.845, 0.516, stone);
      b(0.481, 0.878, 0, 0.322, 0.06, 0.559, tone);
      b(-0.106, 0.557, 0, 0.46, 0.297, 0.32, red, true);
      for (const i of [-1, 0, 1])
        b(-0.104 + 0.132 * i, 0.615, 0.164, 0.093, 0.118, 0.03, sky);
      height = 0.939;
      break;
    }
    case "step": {
      for (let i = 0; i < 5; i++)
        b(
          0,
          0.151 + i * 0.204,
          0,
          1.11 - i * 0.186,
          0.221,
          0.77 - i * 0.137,
          i % 2 ? ivory : sand,
          true,
        );
      height = 1.113;
      break;
    }
    case "court": {
      for (const s of [-1, 1]) {
        b(s * 0.448, 0.258, 0, 0.274, 0.503, 0.783, stone);
        b(s * 0.448, 0.526, 0, 0.288, 0.062, 0.818, tone);
        col(s * 0.561, 0.435, 0.363, 0.062, 0.85, tone, 0.84);
        col(s * 0.561, 0.888, 0.363, 0.082, 0.097, gold, 0.3);
      }
      b(0, 0.394, -0.214, 0.68, 0.757, 0.32, sand);
      b(0, 0.351, -0.049, 0.364, 0.604, 0.045, tone, true);
      b(0, 0.239, -0.01, 0.207, 0.416, 0.063, glass, true);
      height = 0.976;
      break;
    }
    case "gallery":
    case "opera":
    case "palace": {
      hall(1.101, 0.484, tone);
      porch(0, 0.025, 0.35, 0.78, 0.454, 6);
      if (form === "opera") cap(0, 0.539, -0.047, 0.239, tone);
      else if (form === "palace") {
        for (const s of [-1, 1])
          b(0.505 * s, 0.33, 0.057, 0.237, 0.65, 0.69, sand);
        cap(0, 0.571, -0.069, 0.166, tone);
      } else
        col(0, 0.618, 0.097, 0.534, 0.206, sand, 0.01, 4).rotation.y = 0.785;
      height = form === "gallery" ? 0.731 : 0.981;
      break;
    }
    case "house":
    case "museum": {
      hall(0.925, 0.469, tone, 0.662);
      b(
        -0.131,
        0.62,
        -0.092,
        0.654,
        0.26,
        0.444,
        form === "museum" ? slate : sand,
        true,
      );
      b(-0.131, 0.771, -0.092, 0.719, 0.061, 0.512, tone, true);
      b(-0.13, 0.643, 0.143, 0.485, 0.095, 0.049, sky);
      b(0.306, 0.363, 0.333, 0.265, 0.306, 0.114, glass, true);
      height = 0.805;
      break;
    }
    default:
      throw RangeError("landmark_shape");
  }
  return height;
}
