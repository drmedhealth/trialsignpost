/**
 * Geometry for the hero "constellation": trial nodes spread evenly over a sphere (Fibonacci
 * lattice) with links to their nearest neighbours and to the central map pin. Pure and seeded,
 * so the 3D scene and the 2D fallback draw the same picture.
 */

export type Vec3 = readonly [number, number, number];

export const NODE_COLORS = ["electric", "sun", "pop", "white"] as const;
export type NodeColor = (typeof NODE_COLORS)[number];

export interface ConstellationNode {
  position: Vec3;
  color: NodeColor;
  size: number;
}

/** Small deterministic PRNG (mulberry32) so the layout is identical on every render. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildNodes(count: number, radius: number, seed = 7): ConstellationNode[] {
  const random = seeded(seed);
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    const jitter = radius * (0.82 + random() * 0.3);
    const roll = random();
    const color: NodeColor =
      roll < 0.42 ? "electric" : roll < 0.66 ? "sun" : roll < 0.86 ? "pop" : "white";
    return {
      position: [Math.cos(theta) * r * jitter, y * jitter * 0.82, Math.sin(theta) * r * jitter],
      color,
      size: 0.05 + random() * 0.07,
    };
  });
}

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Index pairs linking each node to its `k` nearest neighbours (deduplicated). */
export function buildLinks(nodes: readonly ConstellationNode[], k = 2): [number, number][] {
  const seen = new Set<string>();
  const links: [number, number][] = [];
  nodes.forEach((node, i) => {
    const nearest = nodes
      .map((other, j) => ({ j, d: j === i ? Infinity : dist(node.position, other.position) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, k);
    for (const { j } of nearest) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      links.push(i < j ? [i, j] : [j, i]);
    }
  });
  return links;
}
