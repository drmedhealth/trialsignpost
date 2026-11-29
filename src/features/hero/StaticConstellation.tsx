import { buildLinks, buildNodes, type NodeColor } from "./constellation";

const FILL: Record<NodeColor, string> = {
  electric: "rgb(92 120 255)",
  sun: "rgb(255 201 60)",
  pop: "rgb(255 79 139)",
  white: "rgb(240 242 255)",
};

const NODES = buildNodes(64, 2.35);
const LINKS = buildLinks(NODES, 2);
const SCALE = 78;
const CX = 230;
const CY = 220;

/** Flat 2D fallback for the 3D hero (no WebGL, reduced motion or 3D turned off). */
export function StaticConstellation() {
  const project = ([x, y, z]: readonly [number, number, number]) => {
    const depth = 1 + z * 0.08;
    return { x: CX + x * SCALE * depth, y: CY - y * SCALE * depth, depth };
  };
  return (
    <svg viewBox="0 0 460 440" className="h-full w-full" aria-hidden="true">
      <g stroke="rgb(140 160 255)" strokeOpacity="0.3" strokeWidth="1">
        {LINKS.map(([a, b]) => {
          const na = NODES[a];
          const nb = NODES[b];
          if (!na || !nb) return null;
          const pa = project(na.position);
          const pb = project(nb.position);
          return <line key={`${a}-${b}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} />;
        })}
      </g>
      {NODES.map((node, i) => {
        const p = project(node.position);
        return (
          <circle key={i} cx={p.x} cy={p.y} r={node.size * 55 * p.depth} fill={FILL[node.color]} />
        );
      })}
      <g transform={`translate(${CX} ${CY - 34})`}>
        <ellipse
          cx="0"
          cy="66"
          rx="34"
          ry="8"
          fill="none"
          stroke="rgb(255 201 60)"
          strokeWidth="3"
          opacity="0.7"
        />
        <path
          d="M0-38c-21 0-37 16-37 37 0 26 30 53 34 56a5 5 0 0 0 6 0c4-3 34-30 34-56 0-21-16-37-37-37Z"
          fill="rgb(59 91 255)"
        />
        <circle cx="0" cy="-1" r="14" fill="rgb(255 201 60)" />
      </g>
    </svg>
  );
}
