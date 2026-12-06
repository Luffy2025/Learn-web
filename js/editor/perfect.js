// Perfect shapes: draw something and hold still, and it's tidied up

// ===== Perfect shapes =====
// While drawing, hold still for 2 seconds (see makeStraight in canvas.js).
// Sunrise looks at the whole line and works out what you meant:
//   nearly straight          -> a straight line
//   a loop (back to start)   -> a perfect circle or oval, or a triangle or
//                               rectangle if it has 3 or 4 corners
//   part of a circle         -> a perfect arc
//   any other curve          -> the same curve, smooth (no wobbles)
// The answer is a list of points, which is then drawn with your brush.

// ----- Little helpers -----
function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
function pathLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1], points[i]);
  return total;
}
// The same line, with a point every `step` pixels (so fast and slow parts
// of the line count the same)
function evenlySpaced(points, step) {
  const out = [points[0]];
  let carry = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const length = distance(a, b);
    let at = step - carry;
    while (at <= length) {
      out.push({ x: a.x + ((b.x - a.x) * at) / length, y: a.y + ((b.y - a.y) * at) / length });
      at += step;
    }
    carry = length - (at - step);
  }
  out.push(points[points.length - 1]);
  return out;
}
// How far point p is from the straight line between a and b
function distanceToSegment(p, a, b) {
  const length2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  if (length2 === 0) return distance(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length2));
  return distance(p, { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
}
// Keep only the important points: the corners (Ramer-Douglas-Peucker).
// A point is kept if leaving it out would move the line more than `slack`
function corners(points, slack) {
  if (points.length < 3) return points.slice();
  let far = 0;
  let farAt = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = distanceToSegment(points[i], points[0], points[points.length - 1]);
    if (d > far) {
      far = d;
      farAt = i;
    }
  }
  if (far <= slack) return [points[0], points[points.length - 1]];
  const left = corners(points.slice(0, farAt + 1), slack);
  const right = corners(points.slice(farAt), slack);
  return left.slice(0, -1).concat(right);
}
// How far, on average, the points are from a closed shape's sides
function averageGap(points, shape) {
  let total = 0;
  for (const p of points) {
    let best = Infinity;
    for (let i = 0; i < shape.length; i++)
      best = Math.min(best, distanceToSegment(p, shape[i], shape[(i + 1) % shape.length]));
    total += best;
  }
  return total / points.length;
}

// ----- Circles and ovals -----
// The oval that best fits a loop: its middle, its two radii and its tilt
// (from how spread out the points are in each direction)
function fitOval(points) {
  const n = points.length;
  const cx = points.reduce((s, p) => s + p.x, 0) / n;
  const cy = points.reduce((s, p) => s + p.y, 0) / n;
  let xx = 0, yy = 0, xy = 0;
  for (const p of points) {
    xx += (p.x - cx) ** 2;
    yy += (p.y - cy) ** 2;
    xy += (p.x - cx) * (p.y - cy);
  }
  xx /= n;
  yy /= n;
  xy /= n;
  // The longest and shortest directions of the spread
  const middle = (xx + yy) / 2;
  const half = Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy);
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
  let a = Math.sqrt(2 * (middle + half)); // (points evenly round an oval
  let b = Math.sqrt(2 * Math.max(0, middle - half)); //  spread out this much)
  // Nearly round? Make it a perfect circle
  if (b / a > 0.82) {
    const r = points.reduce((s, p) => s + Math.hypot(p.x - cx, p.y - cy), 0) / n;
    a = b = r;
  }
  return { cx, cy, a, b, angle };
}
function ovalPoints(oval, startAngle) {
  const out = [];
  const steps = Math.max(36, Math.round((oval.a + oval.b) / 2)); // more points for big ones
  for (let i = 0; i <= steps; i++) {
    const t = startAngle + (i / steps) * Math.PI * 2;
    const x = Math.cos(t) * oval.a;
    const y = Math.sin(t) * oval.b;
    out.push({
      x: oval.cx + x * Math.cos(oval.angle) - y * Math.sin(oval.angle),
      y: oval.cy + x * Math.sin(oval.angle) + y * Math.cos(oval.angle),
    });
  }
  return out;
}

// ----- Smooth curves -----
// A smooth curve through some points (Catmull-Rom)
function smoothThrough(points) {
  if (points.length < 3) return points.slice();
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const steps = Math.max(4, Math.round(distance(p1, p2) / 3));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
// The circle through three points (null if they're in a straight line)
function circleThrough(a, b, c) {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  if (Math.abs(d) < 1e-6) return null;
  const a2 = a.x * a.x + a.y * a.y;
  const b2 = b.x * b.x + b.y * b.y;
  const c2 = c.x * c.x + c.y * c.y;
  const cx = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d;
  const cy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d;
  return { cx, cy, r: Math.hypot(a.x - cx, a.y - cy) };
}

// ----- Working out the shape -----
// Returns { kind, points, closed }, or null if the line is too small
function perfectShape(drawn) {
  const length = pathLength(drawn);
  if (drawn.length < 3 || length < 15) return null;
  const xs = drawn.map((p) => p.x);
  const ys = drawn.map((p) => p.y);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const first = drawn[0];
  const last = drawn[drawn.length - 1];
  const points = evenlySpaced(drawn, Math.max(2, length / 300));

  // Nearly straight: a straight line
  if (distance(first, last) / length > 0.92) return { kind: "line" };

  // Came back to the start: a loop
  const isLoop = distance(first, last) < Math.max(15, size * 0.3) && length > size * 2;
  if (isLoop) {
    const loop = points.slice();
    loop.push(first);
    // 3 or 4 sharp corners? A triangle or a 4-sided shape
    let found = corners(loop, size * 0.08);
    found = found.slice(0, -1); // (the last one is the start again)
    const oval = fitOval(points);
    const ovalLine = ovalPoints(oval, 0);
    const ovalGap = averageGap(points, ovalLine);
    if (found.length === 3 || found.length === 4) {
      let polygon = found;
      // A 4-sided shape with nearly level sides: a proper rectangle
      if (found.length === 4) {
        const level = found.every(function (p, i) {
          const q = found[(i + 1) % 4];
          const angle = Math.abs(Math.atan2(q.y - p.y, q.x - p.x)) % (Math.PI / 2);
          return Math.min(angle, Math.PI / 2 - angle) < (12 * Math.PI) / 180;
        });
        if (level) {
          const left = Math.min(...found.map((p) => p.x));
          const right = Math.max(...found.map((p) => p.x));
          const top = Math.min(...found.map((p) => p.y));
          const bottom = Math.max(...found.map((p) => p.y));
          polygon = [{ x: left, y: top }, { x: right, y: top }, { x: right, y: bottom }, { x: left, y: bottom }];
        }
      }
      // Only if it really fits better than an oval (a squashed oval can
      // look like it has corners)
      if (averageGap(points, polygon) < ovalGap) {
        // Start the shape at the corner nearest where you started
        let startAt = 0;
        polygon.forEach((p, i) => {
          if (distance(p, first) < distance(polygon[startAt], first)) startAt = i;
        });
        polygon = polygon.slice(startAt).concat(polygon.slice(0, startAt));
        return { kind: found.length === 3 ? "triangle" : "rectangle", points: polygon.concat([polygon[0]]), closed: true };
      }
    }
    // A circle or an oval, starting where you started
    const dx = first.x - oval.cx;
    const dy = first.y - oval.cy;
    const startAngle = Math.atan2(
      (-dx * Math.sin(oval.angle) + dy * Math.cos(oval.angle)) / (oval.b || 1),
      (dx * Math.cos(oval.angle) + dy * Math.sin(oval.angle)) / (oval.a || 1),
    );
    return { kind: oval.a === oval.b ? "circle" : "oval", points: ovalPoints(oval, startAngle), closed: true };
  }

  // Part of a circle? A perfect arc
  const middle = points[Math.floor(points.length / 2)];
  const circle = circleThrough(first, middle, last);
  if (circle && circle.r < size * 4) {
    const off = points.reduce((s, p) => s + Math.abs(Math.hypot(p.x - circle.cx, p.y - circle.cy) - circle.r), 0) / points.length;
    if (off / circle.r < 0.06) {
      const from = Math.atan2(first.y - circle.cy, first.x - circle.cx);
      const via = Math.atan2(middle.y - circle.cy, middle.x - circle.cx);
      let to = Math.atan2(last.y - circle.cy, last.x - circle.cx);
      // Go round the way that passes through the middle point
      const between = (x) => ((x - from) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let sweep = between(to);
      if (between(via) > sweep) sweep -= Math.PI * 2;
      const steps = Math.max(12, Math.round((Math.abs(sweep) * circle.r) / 3));
      const arc = [];
      for (let i = 0; i <= steps; i++) {
        const t = from + (sweep * i) / steps;
        arc.push({ x: circle.cx + Math.cos(t) * circle.r, y: circle.cy + Math.sin(t) * circle.r });
      }
      return { kind: "arc", points: arc, closed: false };
    }
  }

  // Any other curve: keep its shape, lose the wobbles
  const keyPoints = corners(points, Math.max(3, size * 0.035));
  return { kind: "curve", points: smoothThrough(keyPoints), closed: false };
}
