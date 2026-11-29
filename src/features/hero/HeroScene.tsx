"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { buildLinks, buildNodes, type NodeColor } from "./constellation";

/** Brand colours as linear-space THREE colours (the canvas is decorative and theme-independent). */
const COLORS: Record<NodeColor, THREE.Color> = {
  electric: new THREE.Color("rgb(92, 120, 255)"),
  sun: new THREE.Color("rgb(255, 201, 60)"),
  pop: new THREE.Color("rgb(255, 79, 139)"),
  white: new THREE.Color("rgb(240, 242, 255)"),
};

const NODE_COUNT = 64;
const RADIUS = 2.35;

function Constellation() {
  const group = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.Mesh>(null);
  const nodes = useMemo(() => buildNodes(NODE_COUNT, RADIUS), []);

  const instanced = useMemo(() => {
    const geometry = new THREE.SphereGeometry(1, 16, 16);
    const material = new THREE.MeshBasicMaterial();
    const mesh = new THREE.InstancedMesh(geometry, material, nodes.length);
    const matrix = new THREE.Matrix4();
    nodes.forEach((node, i) => {
      matrix.compose(
        new THREE.Vector3(...node.position),
        new THREE.Quaternion(),
        new THREE.Vector3(node.size, node.size, node.size),
      );
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, COLORS[node.color]);
    });
    return mesh;
  }, [nodes]);

  const links = useMemo(() => {
    const positions: number[] = [];
    for (const [a, b] of buildLinks(nodes, 2)) {
      const pa = nodes[a]?.position;
      const pb = nodes[b]?.position;
      if (pa && pb) positions.push(...pa, ...pb);
    }
    // A few spokes from the pin to sun-coloured "recruiting" nodes.
    nodes.forEach((node) => {
      if (node.color === "sun") positions.push(0, 0.35, 0, ...node.position);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geometry;
  }, [nodes]);

  useFrame((state, delta) => {
    const g = group.current;
    if (g) {
      g.rotation.y += delta * 0.12;
      // Gentle parallax toward the pointer.
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, state.pointer.y * 0.18, 0.04);
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, -state.pointer.x * 0.08, 0.04);
    }
    const p = pulse.current;
    if (p) {
      const t = (state.clock.elapsedTime % 2.4) / 2.4;
      p.scale.setScalar(0.5 + t * 1.6);
      (p.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - t);
    }
  });

  return (
    <group ref={group}>
      <primitive object={instanced} />
      <lineSegments geometry={links}>
        <lineBasicMaterial color="rgb(140, 160, 255)" transparent opacity={0.28} />
      </lineSegments>

      {/* Map pin at the centre */}
      <group position={[0, 0.1, 0]}>
        <mesh position={[0, 0.55, 0]}>
          <sphereGeometry args={[0.42, 40, 40]} />
          <meshStandardMaterial color="rgb(59, 91, 255)" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.36, 0.78, 40]} />
          <meshStandardMaterial color="rgb(59, 91, 255)" roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, 0.55, 0.3]}>
          <sphereGeometry args={[0.17, 32, 32]} />
          <meshStandardMaterial color="rgb(255, 201, 60)" emissive="rgb(120, 80, 0)" />
        </mesh>
        <mesh ref={pulse} position={[0, -0.38, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.32, 0.4, 48]} />
          <meshBasicMaterial
            color="rgb(255, 201, 60)"
            transparent
            opacity={0.5}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

/** The R3F canvas. Loaded lazily (client only) by `HeroVisual`. */
export default function HeroScene() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.4, 6.4], fov: 45 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      aria-hidden="true"
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <Constellation />
    </Canvas>
  );
}
