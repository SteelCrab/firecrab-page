// Evaluate the exported app scene in seconds, both in the generator and in the browser.
const clamp = x => Math.min(1, Math.max(0, x));
const len = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const length = q => q.slice(1).reduce((n, b, i) => n + len(q[i], b), 0);

function at(scene, time) {
  const t = Number.isNaN(time) ? 0 : Math.max(0, Math.min(time, scene.length));
  function n(v) {
    if (v == null || typeof v === 'number') return v;
    if (v.sum) return n(v.sum[0]) + n(v.sum[1]);
    if (v.product) return n(v.product[0]) * n(v.product[1]);
    if (v.hop) {
      const [a, b, h] = v.hop;
      return t < a || t > b ? 0 : -h * Math.abs(Math.sin((t - a) * Math.PI * 1.8));
    }
    if (v.along) {
      const [q, p, i] = v.along;
      let d = length(q) * clamp(n(p));
      for (let j = 1; j < q.length; j++) {
        const a = q[j - 1],
          b = q[j],
          l = len(a, b);
        if (l && d <= l) return a[i] + (b[i] - a[i]) * d / l;
        d -= l;
      }
      return q.at(-1)?.[i] || 0;
    }
    const k = v.keys;
    let i = 0;
    while (i < k.length && t >= k[i][0]) i++;
    if (!i) return k[0]?.[1] || 0;
    const [a, x, e] = k[i - 1];
    if (i === k.length) return x;
    const [b, y] = k[i],
      p = (t - a) / (b - a);
    const z = e === 'linear' ? p : e === 'out' ? 1 - (1 - p) ** 4 : p < .5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2;
    return x + (y - x) * z;
  }
  const out = [];
  function draw(parts, ox, oy, k, o) {
    for (const v of parts) {
      const a = clamp(n(v.opacity));
      if (a <= .003) continue;
      const x = ox + k * n(v.x),
        y = oy + k * n(v.y),
        scale = k * n(v.scale),
        opacity = o * a;
      if (v.parts) {
        draw(v.parts, x, y, scale, opacity);
        continue;
      }
      const s = {
        ...v,
        x,
        y,
        scale,
        opacity
      };
      for (const f of ['w', 'h', 'width', 'radius', 'round', 'size']) if (f in s) s[f] = Math.max(0, n(s[f])) * scale;
      if (s.points) {
        s.part = clamp(n(s.part));
        if (!s.part) continue;
        s.points = s.points.map(([u, v]) => [x + n(u) * scale, y + n(v) * scale]);
      }
      if (s.type === 'text') s.number = n(s.number);
      if (s.type === 'logo') s.lit = clamp(n(s.lit));
      out.push(s);
    }
  }
  draw(scene.parts, 0, 0, 1, 1);
  return out;
}
const round = n => +n.toFixed(3);
const paint = key => key === 'none' ? key : `var(--${key})`;

// What a text is for: the narrow layout moves some of them. The source fields say it, before translation.
function labelRole(scene, { value, style }) {
  if (scene === 'network') {
    if (value === 'scene.network.local') return 'host-name';
    if (value === 'scene.network.internet') return 'internet-name';
    if (value.endsWith('/24')) return 'subnet';
    if (style === 's') return value.includes('→') ? 'port-map' : 'address';
  }
  if (scene === 'image' && value.startsWith('Ubuntu ')) return 'image-name';
  return '';
}

/** The generator notes the role of each text once, as one more class. So the script of the page does not contain the roles. */
export const label = scene => JSON.parse(JSON.stringify(scene, (key, part) =>
  part?.type === 'text' ? { ...part, style: `${part.style} ${labelRole(scene.key, part)}` } : part));

export function frame(scene, time, words) {
  return at(scene, time).map(v => {
    const {
      type,
      name,
      x,
      y,
      size,
      w,
      h,
      width,
      opacity
    } = v;
    const pos = `x="${round(x)}" y="${round(y)}"`;
    const alpha = opacity === 1 ? '' : ` opacity="${round(opacity)}"`;
    const edge = `fill="${paint(v.fill)}" stroke="${paint(v.edge)}" stroke-width="${width}"`;
    const colour = paint(v.colour);
    switch (type) {
      case 'text':
        {
          let value = words[v.value] ?? v.value;
          if (v.number != null) value = value.replace('{count}', Math.round(v.number));
          return `<text ${pos} class="${v.style}" text-anchor="${v.align}"${alpha}>${value}</text>`;
        }
      case 'dot':
        return `<circle cx="${x}" cy="${y}" r="${v.radius}" ${edge}${alpha}/>`;
      case 'rect':
        return `<rect ${pos} width="${w}" height="${h}" rx="${v.round}" ${edge} stroke-dasharray="${v.dashed || 'none'}"${alpha}/>`;
      case 'line':
        {
          const len = length(v.points);
          const dash = v.part === 1 && v.dashed || `${len * v.part} ${len + 9}`;
          return `<path d="M${v.points.join('L')}" stroke="${colour}" fill="none" stroke-width="${width}" stroke-dasharray="${dash}"${alpha}/>`;
        }
      case 'sign':
        return `<use href="#film-${name === 'cylinder' ? name + Math.round(w / v.scale) : name}" ${pos} width="${w}" height="${h}" fill="${paint(v.fill)}" stroke="${colour}" stroke-width="${v.stroke}"${alpha}/>`;
      case 'crab':
        return `<image href="/icons/firecrab-icon-64.png" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"${alpha}/>`;
      case 'logo':
        return `<use href="#film-${name}" ${pos} width="${size}" height="${size}" fill="${v.lit ? colour : paint('faint')}"${alpha}/>`;
    }
  }).join('');
}
