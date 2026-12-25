// ============================================================================
// GYPSY TOY STUDIO — ZERO-DEPENDENCY 3D PRODUCT RENDERER (REAL CM GEOMETRY)
// Renders all 5 MDF wooden products accurately in 3D with lighting, thickness,
// hollow compartments, real-time color painting, raised 3D front text/leaves,
// dimension callouts, and synchronized all-side multi-view thumbnails.
// ============================================================================

(function (global) {
  "use strict";

  const DEG = Math.PI / 180;

  function vecSub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }
  function vecCross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }
  function vecDot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }
  function vecNorm(a) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  }

  // Newell's method: exact normal for ANY convex OR concave polygon
  function computeFaceNormal(verts) {
    let nx = 0, ny = 0, nz = 0;
    const n = verts.length;
    for (let i = 0; i < n; i++) {
      const a = verts[i];
      const b = verts[(i + 1) % n];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    return vecNorm([nx, ny, nz]);
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function shadeRGB(rgb, light, alpha) {
    const r = clamp(Math.round(rgb[0] * light), 0, 255);
    const g = clamp(Math.round(rgb[1] * light), 0, 255);
    const b = clamp(Math.round(rgb[2] * light), 0, 255);
    if (alpha !== undefined && alpha < 1) {
      return `rgba(${r},${g},${b},${alpha})`;
    }
    return `rgb(${r},${g},${b})`;
  }

  // Geometry Builders (return array of faces: { verts, rgb, ao, strokeAlpha, tag })
  function pushBox(faces, x0, x1, y0, y1, z0, z1, rgb, opts = {}) {
    const ao = opts.ao !== undefined ? opts.ao : 1.0;
    const stroke = opts.stroke !== undefined ? opts.stroke : 0.14;
    const edgeRgb = opts.edgeRgb || rgb;
    // Outward CCW winding when looking from outside
    faces.push({ verts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], rgb, ao, stroke }); // Front +Z
    faces.push({ verts: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], rgb, ao, stroke }); // Back -Z
    faces.push({ verts: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], rgb, ao, stroke }); // Left -X
    faces.push({ verts: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], rgb, ao, stroke }); // Right +X
    faces.push({ verts: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], rgb: edgeRgb, ao: Math.min(1.06, ao + 0.04), stroke }); // Top +Y
    faces.push({ verts: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], rgb, ao: ao * 0.72, stroke }); // Bottom -Y
  }

  // Extrude a 2D polygon in the YZ plane (array of [z, y]) along X from x0 to x1
  function pushExtrudeX(faces, profileZY, x0, x1, rgb, opts = {}) {
    const ao = opts.ao !== undefined ? opts.ao : 1.0;
    const stroke = opts.stroke !== undefined ? opts.stroke : 0.14;
    const n = profileZY.length;

    // Ensure CCW in ZY (+X outward)
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = profileZY[i];
      const b = profileZY[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const pts = area < 0 ? [...profileZY].reverse() : profileZY;

    // Side caps (right x1 normal +X, left x0 normal -X)
    faces.push({
      verts: pts.map(([z, y]) => [x1, y, z]).reverse(),
      rgb,
      ao,
      stroke
    });
    faces.push({
      verts: pts.map(([z, y]) => [x0, y, z]),
      rgb,
      ao,
      stroke
    });

    // Perimeter quads
    for (let i = 0; i < n; i++) {
      const [za, ya] = pts[i];
      const [zb, yb] = pts[(i + 1) % n];
      faces.push({
        verts: [
          [x0, ya, za],
          [x1, ya, za],
          [x1, yb, zb],
          [x0, yb, zb]
        ],
        rgb,
        ao,
        stroke: stroke * 0.65
      });
    }
  }

  // Cylinder along X axis split into axial slices so painter's-order Z-sorting stays exact from every angle
  function pushCylinderX(faces, x0, x1, cy, cz, r, segs, rgb, slices = 14) {
    const len = x1 - x0;
    const dx = len / slices;
    for (let s = 0; s < slices; s++) {
      const sx0 = x0 + s * dx;
      const sx1 = x0 + (s + 1) * dx;
      const ring0 = [];
      const ring1 = [];
      for (let i = 0; i < segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const y = cy + Math.sin(ang) * r;
        const z = cz + Math.cos(ang) * r;
        ring0.push([sx0, y, z]);
        ring1.push([sx1, y, z]);
      }
      for (let i = 0; i < segs; i++) {
        const ni = (i + 1) % segs;
        faces.push({
          verts: [ring0[i], ring1[i], ring1[ni], ring0[ni]],
          rgb,
          ao: 1.0,
          stroke: 0.0
        });
      }
      if (s === 0) faces.push({ verts: ring0, rgb, ao: 0.9, stroke: 0.08 });
      if (s === slices - 1) faces.push({ verts: [...ring1].reverse(), rgb, ao: 0.9, stroke: 0.08 });
    }
  }

  // Tapered vertical wood leg frustum along Y axis (wider at top)
  function pushTaperedLegY(faces, cx, cz, y0, y1, rBot, rTop, segs, rgb) {
    const bot = [];
    const top = [];
    for (let i = 0; i < segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      bot.push([cx + Math.cos(ang) * rBot, y0, cz + Math.sin(ang) * rBot]);
      top.push([cx + Math.cos(ang) * rTop, y1, cz + Math.sin(ang) * rTop]);
    }
    for (let i = 0; i < segs; i++) {
      const ni = (i + 1) % segs;
      faces.push({
        verts: [bot[i], top[i], top[ni], bot[ni]],
        rgb,
        ao: 0.96,
        stroke: 0.0
      });
    }
    faces.push({ verts: bot, rgb, ao: 0.72, stroke: 0.06 });
  }

  // Raised 3D leaf cutout mounted on +Z face of pen cup
  function pushLeaf(faces, cx, cy, zBase, scaleX, scaleY, angleDeg, rgb) {
    const thick = 0.24;
    const rad = angleDeg * DEG;
    const ca = Math.cos(rad);
    const sa = Math.sin(rad);
    const localPts = [
      [-1.05, 0.0],
      [-0.75, 0.42],
      [-0.25, 0.56],
      [0.32, 0.50],
      [0.82, 0.28],
      [1.08, 0.02],
      [0.82, -0.26],
      [0.30, -0.48],
      [-0.28, -0.54],
      [-0.76, -0.38]
    ];
    const worldXY = localPts.map(([lx, ly]) => {
      const sx = lx * scaleX;
      const sy = ly * scaleY;
      return [cx + sx * ca - sy * sa, cy + sx * sa + sy * ca];
    });
    const front = worldXY.map(([x, y]) => [x, y, zBase + thick]).reverse();
    const back = worldXY.map(([x, y]) => [x, y, zBase]).reverse();
    faces.push({ verts: front, rgb, ao: 1.04, stroke: 0.16 });
    for (let i = 0; i < worldXY.length; i++) {
      const ni = (i + 1) % worldXY.length;
      faces.push({
        verts: [back[i], back[ni], front[ni], front[i]],
        rgb: [228, 224, 218],
        ao: 0.85,
        stroke: 0.06
      });
    }
  }

  // Build exact cm model for each of the 5 PDF products (centered on X,Z; bottom at Y=0)
  function buildProductModel(productId, rgb) {
    const faces = [];
    const innerRgb = [
      Math.round(rgb[0] * 0.9),
      Math.round(rgb[1] * 0.9),
      Math.round(rgb[2] * 0.9)
    ];
    const woodDowelRgb = [199, 146, 86];
    const whiteRgb = [252, 251, 249];

    if (productId === "stepped-desk-organizer") {
      // 18 x 18 x 9.5 cm — 3 tall back slots + wide stepped front tray
      const W = 18, D = 18, H = 9.5, Hf = 4.6, t = 0.6;
      const zMid = 0;
      // Floor
      pushBox(faces, -W / 2, W / 2, 0, t, -D / 2, D / 2, innerRgb, { ao: 0.86 });
      // Back wall
      pushBox(faces, -W / 2, W / 2, t, H, -D / 2, -D / 2 + t, rgb);
      // Center divider wall (separates tall back row from low front tray)
      pushBox(faces, -W / 2 + t, W / 2 - t, t, H, zMid - t / 2, zMid + t / 2, rgb);
      // Front wall (low)
      pushBox(faces, -W / 2, W / 2, t, Hf, D / 2 - t, D / 2, rgb);
      // Stepped side walls (left & right)
      const sideProfile = [
        [-D / 2, 0],
        [D / 2, 0],
        [D / 2, Hf],
        [zMid + t / 2, Hf],
        [zMid + t / 2, H],
        [-D / 2, H]
      ];
      pushExtrudeX(faces, sideProfile, -W / 2, -W / 2 + t, rgb);
      pushExtrudeX(faces, sideProfile, W / 2 - t, W / 2, rgb);
      // 2 inner vertical dividers in rear section -> 3 equal slots
      const innerW = W - 2 * t;
      const x1 = -W / 2 + t + innerW / 3;
      const x2 = -W / 2 + t + (2 * innerW) / 3;
      pushBox(faces, x1 - t / 2, x1 + t / 2, t, H - 0.05, -D / 2 + t, zMid - t / 2, innerRgb, { ao: 0.94 });
      pushBox(faces, x2 - t / 2, x2 + t / 2, t, H - 0.05, -D / 2 + t, zMid - t / 2, innerRgb, { ao: 0.94 });

      return {
        faces,
        dims: { w: W, d: D, h: H },
        frontPlate: { x: 0, y: Hf * 0.5, z: D / 2 + 0.16, maxW: 16.2, fontSize: 3.1 }
      };
    }

    if (productId === "three-slot-stationery-organizer") {
      // 19 x 8 x 8.5 cm — 3 equal rectangular slots
      const W = 19, D = 8, H = 8.5, t = 0.6;
      pushBox(faces, -W / 2, W / 2, 0, t, -D / 2, D / 2, innerRgb, { ao: 0.85 });
      pushBox(faces, -W / 2, W / 2, t, H, -D / 2, -D / 2 + t, rgb); // Back
      pushBox(faces, -W / 2, W / 2, t, H, D / 2 - t, D / 2, rgb); // Front
      pushBox(faces, -W / 2, -W / 2 + t, t, H, -D / 2 + t, D / 2 - t, rgb); // Left
      pushBox(faces, W / 2 - t, W / 2, t, H, -D / 2 + t, D / 2 - t, rgb); // Right
      const innerW = W - 2 * t;
      const x1 = -W / 2 + t + innerW / 3;
      const x2 = -W / 2 + t + (2 * innerW) / 3;
      pushBox(faces, x1 - t / 2, x1 + t / 2, t, H - 0.05, -D / 2 + t, D / 2 - t, innerRgb, { ao: 0.93 });
      pushBox(faces, x2 - t / 2, x2 + t / 2, t, H - 0.05, -D / 2 + t, D / 2 - t, innerRgb, { ao: 0.93 });

      return {
        faces,
        dims: { w: W, d: D, h: H },
        frontPlate: { x: 0, y: H * 0.5, z: D / 2 + 0.16, maxW: 17.2, fontSize: 3.1 }
      };
    }

    if (productId === "wooden-handle-storage-caddy") {
      // 17 x 10 x 15 cm — open carry box + accurate curved gables + smooth wood dowel handle
      // Split into non-overlapping slabs so Z-sorting stays rock-solid from every 360° angle!
      const W = 17, D = 10, H = 15, Hbox = 7.8, t = 0.6;
      // Interior floor & front/back walls (strictly between gables — zero coplanar overlap)
      pushBox(faces, -W / 2 + t, W / 2 - t, 0, t, -D / 2, D / 2, innerRgb, { ao: 0.85 });
      pushBox(faces, -W / 2 + t, W / 2 - t, t, Hbox, -D / 2, -D / 2 + t, rgb); // Back
      pushBox(faces, -W / 2 + t, W / 2 - t, t, Hbox, D / 2 - t, D / 2, rgb); // Front

      // Split upper ear into TWO horizontal bands right below the dowel (Hbox..12.1 and 12.1..H)
      // so painter's-order Z-sorting of the wooden dowel vs solid outer gables is mathematically exact!
      const earLower = [
        [-D / 2, Hbox],
        [D / 2, Hbox],
        [D / 2, 9.2],
        [4.2, 10.6],
        [3.35, 12.1],
        [-3.35, 12.1],
        [-4.2, 10.6],
        [-D / 2, 9.2]
      ];
      const earTop = [
        [-3.35, 12.1],
        [3.35, 12.1],
        [2.7, 13.8],
        [2.2, H - 0.3],
        [1.7, H],
        [-1.7, H],
        [-2.2, H - 0.3],
        [-2.7, 13.8]
      ];
      // Lower solid gable base (0..Hbox)
      pushBox(faces, -W / 2, -W / 2 + t, 0, Hbox, -D / 2, D / 2, rgb);
      pushBox(faces, W / 2 - t, W / 2, 0, Hbox, -D / 2, D / 2, rgb);
      // Mid concave shoulder (Hbox..12.1)
      pushExtrudeX(faces, earLower, -W / 2, -W / 2 + t, rgb);
      pushExtrudeX(faces, earLower, W / 2 - t, W / 2, rgb);
      // Top handle ear collar (12.1..H) — encloses the wooden dowel cleanly at y = 13.1!
      pushExtrudeX(faces, earTop, -W / 2, -W / 2 + t, rgb);
      pushExtrudeX(faces, earTop, W / 2 - t, W / 2, rgb);

      // Solid natural wood dowel handle spanning cleanly inside the two gables (16 axial slices)
      pushCylinderX(faces, -W / 2 + t, W / 2 - t, H - 1.9, 0, 0.72, 16, woodDowelRgb, 16);

      return {
        faces,
        dims: { w: W, d: D, h: H },
        frontPlate: { x: 0, y: Hbox * 0.52, z: D / 2 + 0.16, maxW: 15.2, fontSize: 2.9 }
      };
    }

    if (productId === "curved-book-rack") {
      // 25 x 12.5 x 18 cm — curved concave side walls + deep book bay + lower front slot
      const W = 25, D = 12.5, H = 18, Hf = 7.4, t = 0.6;
      const slotTop = 2.6;
      // Bottom floor
      pushBox(faces, -W / 2 + t, W / 2 - t, 0, t, -D / 2, D / 2, innerRgb, { ao: 0.78 });
      // Raised inner shelf forming the lower front slot!
      pushBox(faces, -W / 2 + t, W / 2 - t, slotTop, slotTop + t, -D / 2 + t, D / 2, innerRgb, { ao: 0.9 });
      // Tall back panel
      pushBox(faces, -W / 2 + t, W / 2 - t, t, H, -D / 2, -D / 2 + t, rgb);
      // Front lip above the lower slot
      pushBox(faces, -W / 2 + t, W / 2 - t, slotTop + t, Hf, D / 2 - t, D / 2, rgb);

      // Smooth concave curved side wall profile
      const side = [
        [-D / 2, 0],
        [D / 2, 0],
        [D / 2, Hf]
      ];
      const steps = 12;
      for (let i = 1; i <= steps; i++) {
        const u = i / steps; // 0 front -> 1 back
        const z = D / 2 - u * (D - t);
        // Quadratic concave sweep matching the PDF photo
        const y = Hf + (H - Hf) * Math.pow(u, 1.85);
        side.push([z, y]);
      }
      side.push([-D / 2, H]);
      pushExtrudeX(faces, side, -W / 2, -W / 2 + t, rgb);
      pushExtrudeX(faces, side, W / 2 - t, W / 2, rgb);

      return {
        faces,
        dims: { w: W, d: D, h: H },
        frontPlate: null
      };
    }

    if (productId === "two-slot-stationery-organizer") {
      // 15.2 x 9 x 10.2 cm — 2 equal deep compartments
      const W = 15.2, D = 9, H = 10.2, t = 0.6;
      pushBox(faces, -W / 2, W / 2, 0, t, -D / 2, D / 2, innerRgb, { ao: 0.85 });
      pushBox(faces, -W / 2, W / 2, t, H, -D / 2, -D / 2 + t, rgb); // Back
      pushBox(faces, -W / 2, W / 2, t, H, D / 2 - t, D / 2, rgb); // Front
      pushBox(faces, -W / 2, -W / 2 + t, t, H, -D / 2 + t, D / 2 - t, rgb); // Left
      pushBox(faces, W / 2 - t, W / 2, t, H, -D / 2 + t, D / 2 - t, rgb); // Right
      // Single center divider
      pushBox(faces, -t / 2, t / 2, t, H - 0.05, -D / 2 + t, D / 2 - t, innerRgb, { ao: 0.94 });

      return {
        faces,
        dims: { w: W, d: D, h: H },
        frontPlate: { x: 0, y: H * 0.5, z: D / 2 + 0.16, maxW: 13.4, fontSize: 3.1 }
      };
    }

    if (productId === "cutout-handle-storage-tote") {
      // 22.9 x 12.7 x 20.3 cm — large open carry box + raised side ears with true cutout grip holes
      const W = 22.9, D = 12.7, H = 20.3, Hbox = 13.8, t = 0.6;
      pushBox(faces, -W / 2, W / 2, 0, t, -D / 2, D / 2, innerRgb, { ao: 0.84 });
      pushBox(faces, -W / 2 + t, W / 2 - t, t, Hbox, -D / 2, -D / 2 + t, rgb); // Back
      pushBox(faces, -W / 2 + t, W / 2 - t, t, Hbox, D / 2 - t, D / 2, rgb); // Front

      // Build left & right side walls with a genuine open handle cutout window!
      function buildCutoutSide(x0, x1) {
        // Lower solid wall up to cutout bottom
        const holeBot = Hbox + 1.0;
        const holeTop = H - 2.0;
        const holeHalfZ = 2.6;
        pushBox(faces, x0, x1, 0, holeBot, -D / 2, D / 2, rgb);
        // Rear ear pillar
        pushBox(faces, x0, x1, holeBot, holeTop, -D / 2, -holeHalfZ, rgb);
        // Front ear pillar
        pushBox(faces, x0, x1, holeBot, holeTop, holeHalfZ, D / 2, rgb);
        // Tapered arched top handle bridge
        const bridge = [
          [-D / 2, holeTop],
          [D / 2, holeTop],
          [D / 2 - 1.1, H - 0.5],
          [holeHalfZ + 0.6, H],
          [-holeHalfZ - 0.6, H],
          [-D / 2 + 1.1, H - 0.5]
        ];
        pushExtrudeX(faces, bridge, x0, x1, rgb);
      }

      buildCutoutSide(-W / 2, -W / 2 + t);
      buildCutoutSide(W / 2 - t, W / 2);

      return {
        faces,
        dims: { w: W, d: D, h: H },
        frontPlate: { x: 0, y: Hbox * 0.42, z: D / 2 + 0.16, maxW: 20.8, fontSize: 3.3 }
      };
    }

    if (productId === "drawer-desk-organizer") {
      // 24 x 22 x 17 cm — 3 slanted front slots + 2 deep rear bays + pulled-out 2-slot lower drawer
      const W = 24, D = 22, H = 17, t = 0.6;
      const shelfY = 6.2; // bottom drawer ceiling / upper compartment floor
      const Hfront = 10.6; // front lip height above floor
      const zSlopeEnd = -1.8; // rear edge of sloped front row
      const zRearMid = -6.8; // divider between the 2 wide rear bays
      const pullOut = 5.6; // draw pulled forward to clearly showcase its 2 slots!

      // Main housing floor & back wall
      pushBox(faces, -W / 2, W / 2, 0, t, -D / 2, D / 2, innerRgb, { ao: 0.78 });
      pushBox(faces, -W / 2 + t, W / 2 - t, t, H, -D / 2, -D / 2 + t, rgb);
      // Horizontal floor separating lower drawer bay from upper compartments
      pushBox(faces, -W / 2 + t, W / 2 - t, shelfY, shelfY + t, -D / 2 + t, D / 2, innerRgb, { ao: 0.88 });
      // Upper front lip above the drawer
      pushBox(faces, -W / 2 + t, W / 2 - t, shelfY + t, Hfront, D / 2 - t, D / 2, rgb);

      // Sloped outer side walls (exact silhouette from PDF!)
      const sideProfile = [
        [-D / 2, 0],
        [D / 2, 0],
        [D / 2, Hfront],
        [zSlopeEnd, H],
        [-D / 2, H]
      ];
      pushExtrudeX(faces, sideProfile, -W / 2, -W / 2 + t, rgb);
      pushExtrudeX(faces, sideProfile, W / 2 - t, W / 2, rgb);

      // Wall separating slanted front slots from 2 deep rear bays
      pushBox(faces, -W / 2 + t, W / 2 - t, shelfY + t, H - 0.05, zSlopeEnd - t / 2, zSlopeEnd + t / 2, innerRgb, { ao: 0.93 });
      // Rear bay divider (creates 2 wide full-depth rear bays)
      pushBox(faces, -W / 2 + t, W / 2 - t, shelfY + t, H - 0.05, zRearMid - t / 2, zRearMid + t / 2, innerRgb, { ao: 0.93 });

      // 2 sloped inner dividers creating 3 slanted front compartments
      const innerW = W - 2 * t;
      const dx1 = -W / 2 + t + innerW / 3;
      const dx2 = -W / 2 + t + (2 * innerW) / 3;
      const divSlope = [
        [zSlopeEnd + t / 2, shelfY + t],
        [D / 2 - t, shelfY + t],
        [D / 2 - t, Hfront - 0.05],
        [zSlopeEnd + t / 2, H - 0.05]
      ];
      pushExtrudeX(faces, divSlope, dx1 - t / 2, dx1 + t / 2, innerRgb, { ao: 0.94 });
      pushExtrudeX(faces, divSlope, dx2 - t / 2, dx2 + t / 2, innerRgb, { ao: 0.94 });

      // Pulled-out lower drawer with 2 compartments!
      const dW = W - 2 * t - 0.5;
      const dZ0 = -1.5 + pullOut;
      const dZ1 = D / 2 + pullOut;
      const dY0 = t + 0.1;
      const dY1 = shelfY - 0.25;
      const drawerRgb = [
        clamp(rgb[0] + 10, 0, 255),
        clamp(rgb[1] + 10, 0, 255),
        clamp(rgb[2] + 10, 0, 255)
      ];
      pushBox(faces, -dW / 2, dW / 2, dY0, dY0 + 0.5, dZ0, dZ1, innerRgb, { ao: 0.84 }); // Drawer floor
      pushBox(faces, -dW / 2, dW / 2, dY0 + 0.5, dY1, dZ1 - t, dZ1, drawerRgb); // Drawer front
      pushBox(faces, -dW / 2, dW / 2, dY0 + 0.5, dY1, dZ0, dZ0 + t, drawerRgb); // Drawer back
      pushBox(faces, -dW / 2, -dW / 2 + t, dY0 + 0.5, dY1, dZ0 + t, dZ1 - t, drawerRgb); // Drawer left
      pushBox(faces, dW / 2 - t, dW / 2, dY0 + 0.5, dY1, dZ0 + t, dZ1 - t, drawerRgb); // Drawer right
      // Center divider inside drawer -> 2 side-by-side zones
      pushBox(faces, -t / 2, t / 2, dY0 + 0.5, dY1 - 0.1, dZ0 + t, dZ1 - t, innerRgb, { ao: 0.92 });
      // Subtle finger-pull notch hint on top edge of drawer front
      pushBox(faces, -2.0, 2.0, dY1 - 1.0, dY1 + 0.02, dZ1 - t - 0.02, dZ1 + 0.04, [65, 58, 54], { ao: 0.72, stroke: 0.05 });

      return {
        faces,
        dims: { w: W, d: D, h: H },
        frontPlate: null
      };
    }

    if (productId === "wooden-money-bank") {
      // 17.8 x 9.1 x 20.3 cm (7" W x 3.6" D x 8" H total; 7" box + 1" legs)
      // Built as a clean solid shell + flush depth-biased face layers so 3/4, top, back & side views never clip!
      const W = 17.8, D = 9.1, H = 20.3, legH = 2.5;
      const boxY0 = legH;
      const boxY1 = H;
      const winX = 4.6;
      const winY0 = boxY0 + 3.4;
      const winY1 = boxY1 - 4.0;
      const legRgb = [196, 166, 134];
      const darkInterior = [34, 38, 36];
      const glassRgb = [184, 214, 210];
      const recessEdge = [
        Math.round(rgb[0] * 0.72),
        Math.round(rgb[1] * 0.72),
        Math.round(rgb[2] * 0.72)
      ];

      // 4 tapered natural wood legs cleanly underneath the box (y = 0..legH)
      const lx = W / 2 - 2.3;
      const lz = D / 2 - 2.0;
      pushTaperedLegY(faces, -lx,  lz, 0, legH, 0.72, 1.25, 12, legRgb);
      pushTaperedLegY(faces,  lx,  lz, 0, legH, 0.72, 1.25, 12, legRgb);
      pushTaperedLegY(faces, -lx, -lz, 0, legH, 0.72, 1.25, 12, legRgb);
      pushTaperedLegY(faces,  lx, -lz, 0, legH, 0.72, 1.25, 12, legRgb);

      // Clean solid main painted MDF box shell with exact parent-attached overlays!
      // Because overlays draw immediately after their own parent wall, they can NEVER distort or Z-fight!
      pushBox(faces, -W / 2, W / 2, boxY0, boxY1, -D / 2, D / 2, rgb);
      const boxStart = faces.length - 6;
      const frontFace = faces[boxStart + 0]; // Front +Z
      const backFace  = faces[boxStart + 1]; // Back -Z
      const topFace   = faces[boxStart + 4]; // Top +Y

      const zF = D / 2 + 0.01;
      const zB = -D / 2 - 0.01;
      const yT = boxY1 + 0.01;

      // Front wall overlays: window bevel -> dark interior -> acrylic glass -> diagonal sheen
      frontFace.overlays = [
        {
          verts: [
            [-winX - 0.35, winY0 - 0.35, zF],
            [ winX + 0.35, winY0 - 0.35, zF],
            [ winX + 0.35, winY1 + 0.35, zF],
            [-winX - 0.35, winY1 + 0.35, zF]
          ],
          rgb: recessEdge,
          ao: 0.92,
          stroke: 0.14
        },
        {
          verts: [
            [-winX, winY0, zF],
            [ winX, winY0, zF],
            [ winX, winY1, zF],
            [-winX, winY1, zF]
          ],
          rgb: darkInterior,
          ao: 0.85,
          stroke: 0.12
        },
        {
          verts: [
            [-winX, winY0, zF],
            [ winX, winY0, zF],
            [ winX, winY1, zF],
            [-winX, winY1, zF]
          ],
          rgb: glassRgb,
          ao: 1.08,
          alpha: 0.24,
          stroke: 0.18
        },
        {
          verts: [
            [-winX + 0.2, winY1 - 2.6, zF],
            [-winX + 0.6, winY1 - 4.2, zF],
            [-winX + 2.8, winY1 - 0.6, zF],
            [-winX + 0.8, winY1 - 0.6, zF]
          ],
          rgb: [255, 255, 255],
          ao: 1.0,
          alpha: 0.28,
          stroke: 0.0
        }
      ];

      // Top wall overlay: slim coin & folded-note slot
      topFace.overlays = [
        {
          verts: [
            [-4.3, yT,  0.42],
            [ 4.3, yT,  0.42],
            [ 4.3, yT, -0.42],
            [-4.3, yT, -0.42]
          ],
          rgb: [30, 32, 30],
          ao: 0.82,
          stroke: 0.12
        }
      ];

      // Back wall overlays: recessed removable panel + wooden @gypsytoystudio maker plaque
      const bp = 0.85;
      backFace.overlays = [
        {
          verts: [
            [ W / 2 - bp, boxY0 + bp, zB],
            [-W / 2 + bp, boxY0 + bp, zB],
            [-W / 2 + bp, boxY1 - bp, zB],
            [ W / 2 - bp, boxY1 - bp, zB]
          ],
          rgb: innerRgb,
          ao: 0.88,
          stroke: 0.26
        },
        {
          verts: [
            [ 2.6, boxY1 - 3.6, zB],
            [-2.6, boxY1 - 3.6, zB],
            [-2.6, boxY1 - 2.5, zB],
            [ 2.6, boxY1 - 2.5, zB]
          ],
          rgb: [200, 166, 132],
          ao: 1.0,
          stroke: 0.22
        }
      ];

      return {
        faces,
        dims: { w: W, d: D, h: H },
        frontPlate: null
      };
    }

    // Default: single-pen-stand (8.5 x 8.5 x 11 cm with 2 raised white 3D leaves)
    const W = 8.5, D = 8.5, H = 11, t = 0.6;
    pushBox(faces, -W / 2, W / 2, 0, t, -D / 2, D / 2, innerRgb, { ao: 0.85 });
    pushBox(faces, -W / 2, W / 2, t, H, -D / 2, -D / 2 + t, rgb);
    pushBox(faces, -W / 2, W / 2, t, H, D / 2 - t, D / 2, rgb);
    pushBox(faces, -W / 2, -W / 2 + t, t, H, -D / 2 + t, D / 2 - t, rgb);
    pushBox(faces, W / 2 - t, W / 2, t, H, -D / 2 + t, D / 2 - t, rgb);

    // Raised 3D white leaf cutouts matching the PDF photo
    pushLeaf(faces, 0.7, 6.7, D / 2, 1.95, 1.55, -14, whiteRgb);
    pushLeaf(faces, -0.8, 3.6, D / 2, 1.9, 1.5, 16, whiteRgb);

    return {
      faces,
      dims: { w: W, d: D, h: H },
      frontPlate: null
    };
  }

  // Transform a 3D point by camera yaw (Y axis) & pitch (X axis), centered vertically at targetY
  function createProjector(yawDeg, pitchDeg, targetY, scale, cx, cy, perspectiveDist) {
    const yaw = yawDeg * DEG;
    const pitch = pitchDeg * DEG;
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);

    function toCam(p) {
      const x = p[0];
      const y = p[1] - targetY;
      const z = p[2];
      // Rotate around Y
      const rx = x * cyaw + z * syaw;
      const rz = -x * syaw + z * cyaw;
      // Rotate around X
      const ry = y * cp - rz * sp;
      const rzz = y * sp + rz * cp;
      return [rx, ry, rzz];
    }

    function project(p) {
      const [rx, ry, rz] = toCam(p);
      const persp = perspectiveDist > 0 ? perspectiveDist / (perspectiveDist - rz) : 1;
      return {
        x: cx + rx * scale * persp,
        y: cy - ry * scale * persp,
        z: rz,
        persp
      };
    }

    return { toCam, project };
  }

  function renderFacesToCtx(ctx, faces, proj, options = {}) {
    const light1 = vecNorm([0.52, 0.78, 0.58]); // warm main studio key light
    const light2 = vecNorm([-0.6, 0.25, -0.45]); // soft bounce light
    const drawList = [];

    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      const camVerts = f.verts.map(proj.toCam);
      // Newell's method computes exact normal even for concave side gables & curved book racks
      const nCam = computeFaceNormal(camVerts);

      // Backface cull (facing away from viewer in cam space: z <= 0)
      if (nCam[2] <= -0.02) continue;

      // World-space normal for consistent directional studio light
      const nW = computeFaceNormal(f.verts);

      const d1 = Math.max(0, vecDot(nW, light1));
      const d2 = Math.max(0, vecDot(nW, light2));
      // Subtle top-bright ambient gradient
      const hemi = 0.5 + 0.5 * nW[1];
      const light = (0.48 + d1 * 0.44 + d2 * 0.14 + hemi * 0.12) * (f.ao || 1.0);

      // Average depth + slight bias toward closer corners for crisp painter order
      let avgZ = 0;
      let maxZ = -Infinity;
      for (let j = 0; j < camVerts.length; j++) {
        avgZ += camVerts[j][2];
        if (camVerts[j][2] > maxZ) maxZ = camVerts[j][2];
      }
      avgZ /= camVerts.length;

      const projVerts = f.verts.map(proj.project);
      const depth = avgZ * 0.88 + maxZ * 0.12;
      const overlays = f.overlays
        ? f.overlays.map((ov) => ({
            projVerts: ov.verts.map(proj.project),
            fill: shadeRGB(ov.rgb, (0.48 + d1 * 0.44 + d2 * 0.14 + hemi * 0.12) * (ov.ao || 1.0), ov.alpha),
            stroke: ov.stroke === 0 ? "transparent" : shadeRGB(ov.rgb, Math.max(0.45, light * 0.68), ov.stroke || 0.12),
            strokeWidth: ov.stroke === 0 ? 0 : (options.strokeWidth || 0.8)
          }))
        : null;
      // Check zero stroke suppression for smooth cylinder slices & optional alpha glass tint
      if (f.stroke === 0) {
        drawList.push({
          projVerts,
          depth,
          overlays,
          fill: shadeRGB(f.rgb, light, f.alpha),
          stroke: shadeRGB(f.rgb, light, f.alpha),
          strokeWidth: 0.5
        });
      } else {
        drawList.push({
          projVerts,
          depth,
          overlays,
          fill: shadeRGB(f.rgb, light, f.alpha),
          stroke: shadeRGB(f.rgb, Math.max(0.45, light * 0.68), f.stroke || 0.12),
          strokeWidth: options.strokeWidth || 0.8
        });
      }
    }

    drawList.sort((a, b) => a.depth - b.depth);

    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      ctx.beginPath();
      ctx.moveTo(item.projVerts[0].x, item.projVerts[0].y);
      for (let j = 1; j < item.projVerts.length; j++) {
        ctx.lineTo(item.projVerts[j].x, item.projVerts[j].y);
      }
      ctx.closePath();
      ctx.fillStyle = item.fill;
      ctx.fill();
      ctx.lineWidth = item.strokeWidth;
      ctx.lineJoin = "round";
      ctx.strokeStyle = item.stroke;
      ctx.stroke();

      // Draw any flush surface overlays guaranteed on top of their parent face
      if (item.overlays) {
        for (let k = 0; k < item.overlays.length; k++) {
          const ov = item.overlays[k];
          ctx.beginPath();
          ctx.moveTo(ov.projVerts[0].x, ov.projVerts[0].y);
          for (let j = 1; j < ov.projVerts.length; j++) {
            ctx.lineTo(ov.projVerts[j].x, ov.projVerts[j].y);
          }
          ctx.closePath();
          ctx.fillStyle = ov.fill;
          ctx.fill();
          if (ov.strokeWidth > 0) {
            ctx.lineWidth = ov.strokeWidth;
            ctx.strokeStyle = ov.stroke;
            ctx.stroke();
          }
        }
      }
    }
  }

  // Draw raised 3D white script name accurately projected onto the front face
  function drawProjectedName(ctx, proj, plate, text) {
    if (!plate || !text || !text.trim()) return;
    const clean = text.trim();
    const nFront = proj.toCam([0, 0, 1]);
    const origin = proj.toCam([0, 0, 0]);
    const facingZ = nFront[2] - origin[2];
    if (facingZ <= 0.12) return; // hidden when looking from the back

    const halfW = 3.2;
    const halfH = 1.6;
    const pC = proj.project([plate.x, plate.y, plate.z]);
    const pX = proj.project([plate.x + halfW, plate.y, plate.z]);
    const pY = proj.project([plate.x, plate.y - halfH, plate.z]);

    const ax = (pX.x - pC.x) / halfW;
    const ay = (pX.y - pC.y) / halfW;
    const bx = (pY.x - pC.x) / halfH;
    const by = (pY.y - pC.y) / halfH;

    ctx.save();
    ctx.transform(ax, ay, bx, by, pC.x, pC.y);
    // Measure at base size and auto-scale down smoothly so ANY length fits across the front box width
    let fontPx = plate.fontSize;
    ctx.font = `400 ${fontPx}px "Pacifico", "Brush Script MT", cursive`;
    const measuredW = ctx.measureText(clean).width || 0;
    const maxW = plate.maxW || 15;
    if (measuredW > maxW && measuredW > 0) {
      fontPx = Math.max(0.75, fontPx * (maxW / measuredW));
      ctx.font = `400 ${fontPx}px "Pacifico", "Brush Script MT", cursive`;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalAlpha = clamp((facingZ - 0.1) * 1.4, 0, 1);

    // Subtle 3D white extrusion shadow scaled proportionally with text size
    const sh = clamp(fontPx / 3.1, 0.35, 1.0);
    ctx.fillStyle = "rgba(35, 31, 29, 0.24)";
    ctx.fillText(clean, 0.18 * sh, 0.26 * sh, maxW);
    ctx.fillStyle = "rgba(215, 210, 205, 0.95)";
    ctx.fillText(clean, 0.08 * sh, 0.12 * sh, maxW);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(clean, 0, 0, maxW);
    ctx.restore();
  }

  // Draw 3D floor shadow
  function drawFloorShadow(ctx, proj, dims, scale) {
    const hw = dims.w * 0.56;
    const hd = dims.d * 0.56;
    const corners = [
      proj.project([-hw, -0.05, -hd]),
      proj.project([hw, -0.05, -hd]),
      proj.project([hw, -0.05, hd]),
      proj.project([-hw, -0.05, hd])
    ];
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    corners.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fillStyle = "rgba(35, 31, 29, 0.09)";
    ctx.filter = `blur(${Math.max(3, scale * 0.5)}px)`;
    ctx.fill();
    ctx.restore();
  }

  // Draw crisp 3D dimension callout lines around product (cm + in)
  function drawDimensionOverlay(ctx, proj, dims, cssW) {
    const compact = cssW < 460;
    const pad = compact ? 1.3 : 1.6;
    const hw = dims.w / 2;
    const hd = dims.d / 2;
    const h = dims.h;

    function dimLine(p1, p2, label, color) {
      const a = proj.project(p1);
      const b = proj.project(p2);
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 22) return; // skip edge-on collapsed axis

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = compact ? 1.3 : 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // End ticks
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(a.x, a.y, compact ? 2.5 : 3, 0, Math.PI * 2);
      ctx.arc(b.x, b.y, compact ? 2.5 : 3, 0, Math.PI * 2);
      ctx.fill();

      // Label pill clamped safely inside canvas edges
      ctx.font = compact
        ? '700 9.5px "Plus Jakarta Sans", system-ui, sans-serif'
        : '700 11px "Plus Jakarta Sans", system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      const pw = tw + (compact ? 10 : 12);
      const ph = compact ? 18 : 20;
      const mx = clamp((a.x + b.x) / 2, pw / 2 + 6, cssW - pw / 2 - 6);
      const my = (a.y + b.y) / 2;
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx - pw / 2, my - ph / 2, pw, ph, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#231F1D";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, mx, my + 0.5);
      ctx.restore();
    }

    const wIn = (dims.w / 2.54).toFixed(1).replace(/\.0$/, "");
    const dIn = (dims.d / 2.54).toFixed(1).replace(/\.0$/, "");
    const hIn = (dims.h / 2.54).toFixed(1).replace(/\.0$/, "");

    // Width (front bottom)
    dimLine([-hw, 0, hd + pad], [hw, 0, hd + pad], compact ? `W ${dims.w}cm` : `W ${dims.w} cm (${wIn}")`, "#2A6F5E");
    // Depth (right bottom)
    dimLine([hw + pad, 0, -hd], [hw + pad, 0, hd], compact ? `D ${dims.d}cm` : `D ${dims.d} cm (${dIn}")`, "#E06D53");
    // Height (left vertical)
    dimLine([-hw - pad, 0, hd], [-hw - pad, h, hd], compact ? `H ${dims.h}cm` : `H ${dims.h} cm (${hIn}")`, "#3B6FB6");
  }

  function renderProduct3D(canvas, config) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(120, rect.width || canvas.width);
    const cssH = Math.max(100, rect.height || canvas.height);

    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Subtle radial studio backdrop
    if (!config.transparent) {
      const grad = ctx.createRadialGradient(cssW * 0.5, cssH * 0.42, 10, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.68);
      grad.addColorStop(0, "#FFFFFF");
      grad.addColorStop(1, config.bgEdge || "#F4ECE1");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    const model = buildProductModel(config.productId, config.rgb);
    const effectiveDepth = config.productId === "drawer-desk-organizer" ? model.dims.d + 6 : model.dims.d;
    const maxSpan = Math.max(model.dims.w, effectiveDepth, model.dims.h) * (config.showDims ? 1.32 : 1.08);
    const baseScale = (Math.min(cssW, cssH) * (config.fillFactor || 0.68)) / maxSpan;
    const scale = baseScale * (config.zoom || 1.0);
    const targetY = model.dims.h * 0.48;
    const proj = createProjector(
      config.yaw,
      config.pitch,
      targetY,
      scale,
      cssW / 2,
      cssH * (config.centerYRatio || 0.52),
      config.orthographic ? 0 : 95
    );

    if (config.showShadow !== false) {
      drawFloorShadow(ctx, proj, model.dims, scale);
    }
    renderFacesToCtx(ctx, model.faces, proj, { strokeWidth: config.strokeWidth || 0.8 });

    if (config.showName && model.frontPlate && config.nameText) {
      drawProjectedName(ctx, proj, model.frontPlate, config.nameText);
    }

    if (config.showDims) {
      drawDimensionOverlay(ctx, proj, model.dims, cssW);
    }
  }

  // Render all products side by side at ONE TRUE shared cm scale
  function renderScaleLineup(canvas, products, rgb, selectedId) {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || 1100);
    const cssH = Math.max(220, rect.height || 270);
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Light blueprint floor baseline
    const floorY = cssH - 58;
    const slotW = cssW / products.length;
    const maxH = Math.max(...products.map((p) => p.dims.h), 20);
    const pxPerCm = Math.min(slotW / 29, (floorY - 30) / (maxH + 3.5));

    // Subtle horizontal height gridlines (every 5 cm)
    ctx.save();
    ctx.strokeStyle = "rgba(35, 31, 29, 0.08)";
    ctx.lineWidth = 1;
    ctx.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = "#8A8078";
    for (let cm = 5; cm <= 20; cm += 5) {
      const y = floorY - cm * pxPerCm;
      if (y < 14) break;
      ctx.beginPath();
      ctx.setLineDash([3, 4]);
      ctx.moveTo(40, y);
      ctx.lineTo(cssW - 14, y);
      ctx.stroke();
      ctx.fillText(`${cm} cm`, 6, y + 3);
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(35, 31, 29, 0.2)";
    ctx.beginPath();
    ctx.moveTo(14, floorY);
    ctx.lineTo(cssW - 14, floorY);
    ctx.stroke();
    ctx.restore();

    // Render each product centered in its slot, grounded at floorY
    products.forEach((p, idx) => {
      const cx = slotW * idx + slotW / 2;
      const model = buildProductModel(p.id, rgb);
      const isSelected = p.id === selectedId;
      const proj = createProjector(-28, 16, 0, pxPerCm * 0.96, cx, floorY - 4, 0);

      if (isSelected) {
        ctx.save();
        ctx.fillStyle = "rgba(42, 111, 94, 0.09)";
        ctx.beginPath();
        ctx.roundRect(cx - slotW * 0.44, 14, slotW * 0.88, cssH - 22, 14);
        ctx.fill();
        ctx.restore();
      }

      drawFloorShadow(ctx, proj, model.dims, pxPerCm);
      renderFacesToCtx(ctx, model.faces, proj, { strokeWidth: isSelected ? 1.0 : 0.7 });

      ctx.save();
      ctx.textAlign = "center";
      ctx.font = `${isSelected ? 700 : 600} 12px "Fredoka", system-ui, sans-serif`;
      ctx.fillStyle = isSelected ? "#2A6F5E" : "#231F1D";
      ctx.fillText(p.shortTitle, cx, floorY + 22);
      ctx.font = '600 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = "#635A54";
      ctx.fillText(`${p.dims.w}×${p.dims.d}×${p.dims.h} cm`, cx, floorY + 38);
      ctx.restore();
    });
  }

  global.Studio3D = {
    renderProduct3D,
    renderScaleLineup
  };
})(window);
