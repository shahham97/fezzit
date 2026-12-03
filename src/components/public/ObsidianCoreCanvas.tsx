"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

type MotionState = {
  hovering: boolean;
  dragging: boolean;
  pointerX: number;
  pointerY: number;
  velX: number;
  velY: number;
  velZ: number;
  targetRotX: number;
  targetRotY: number;
  targetRotZ: number;
};

/**
 * Create a precision-machined architectural flat band ring with smooth chamfered bevels
 * (matching the sleek beveled obsidian bands in the reference visual).
 */
function createMachinedRing(outerR: number, innerR: number, depth: number, bevel = 0.028, arc = Math.PI * 2) {
  const shape = new THREE.Shape();
  if (arc >= Math.PI * 2 - 0.001) {
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  } else {
    shape.absarc(0, 0, outerR, 0, arc, false);
    shape.absarc(0, 0, innerR, arc, 0, true);
    shape.closePath();
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 96,
  });
  geom.center();
  return geom;
}

function ObsidianSculpture({ motion }: { motion: React.MutableRefObject<MotionState> }) {
  const rootRef = useRef<THREE.Group>(null);
  const outerAssembly = useRef<THREE.Group>(null);
  const midAssembly = useRef<THREE.Group>(null);
  const innerGimbal = useRef<THREE.Group>(null);
  const coreGroup = useRef<THREE.Group>(null);

  const geometries = useMemo(() => {
    const outerBand = createMachinedRing(1.74, 1.50, 0.19, 0.032);
    const twinOuterBand = createMachinedRing(1.68, 1.54, 0.08, 0.018);
    const midBand = createMachinedRing(1.46, 1.24, 0.16, 0.028);
    const arcFinA = createMachinedRing(1.86, 1.66, 0.12, 0.022, Math.PI * 0.42);
    const arcFinB = createMachinedRing(1.82, 1.66, 0.10, 0.02, Math.PI * 0.34);
    const innerRing = createMachinedRing(0.96, 0.78, 0.12, 0.022);
    const hubRing = createMachinedRing(0.56, 0.44, 0.09, 0.016);
    return { outerBand, twinOuterBand, midBand, arcFinA, arcFinB, innerRing, hubRing };
  }, []);

  const materials = useMemo(() => {
    const brushedObsidian = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#0e1219"),
      metalness: 0.94,
      roughness: 0.24,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.5,
    });
    const satinTitanium = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#18202c"),
      metalness: 0.9,
      roughness: 0.3,
      clearcoat: 0.4,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.35,
    });
    const darkCrystal = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#070a10"),
      metalness: 0.25,
      roughness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      reflectivity: 1,
      ior: 2.1,
      envMapIntensity: 2.1,
    });
    const chromeSeam = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfd6e0"),
      metalness: 1,
      roughness: 0.1,
      envMapIntensity: 1.8,
    });
    const champagneGold = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#c6a875"),
      metalness: 0.96,
      roughness: 0.18,
      envMapIntensity: 1.6,
    });
    return { brushedObsidian, satinTitanium, darkCrystal, chromeSeam, champagneGold };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const m = motion.current;
    const root = rootRef.current;
    if (!root) return;

    // Silky-smooth rotational inertia from scroll & drag
    m.targetRotX += m.velX * dt;
    m.targetRotY += m.velY * dt;
    m.targetRotZ += m.velZ * dt;

    const decay = Math.exp(-2.8 * dt);
    m.velX *= decay;
    m.velY *= decay;
    m.velZ *= decay;

    // Gentle continuous orbital drift
    if (!m.dragging) {
      m.targetRotY += 0.11 * dt;
    }

    // Smooth cursor-responsive tilt when hovering over the object
    const hoverTiltX = m.hovering ? -m.pointerY * 0.42 : 0;
    const hoverTiltY = m.hovering ? m.pointerX * 0.52 : 0;

    const follow = 1 - Math.exp(-5.5 * dt);
    root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, m.targetRotX + hoverTiltX, follow);
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, m.targetRotY + hoverTiltY, follow);
    root.rotation.z = THREE.MathUtils.lerp(root.rotation.z, m.targetRotZ, follow);

    // Subtle breathing hover + calm counter-rotating sub-assemblies
    const t = state.clock.elapsedTime;
    root.position.y = Math.sin(t * 0.7) * 0.065;

    if (outerAssembly.current) outerAssembly.current.rotation.z = t * 0.08;
    if (midAssembly.current) midAssembly.current.rotation.x = -t * 0.11;
    if (innerGimbal.current) innerGimbal.current.rotation.y = t * 0.15;
    if (coreGroup.current) {
      coreGroup.current.rotation.y = -t * 0.18;
      coreGroup.current.rotation.x = Math.sin(t * 0.45) * 0.18;
    }
  });

  return (
    <group ref={rootRef} scale={1.06}>
      {/* Primary architectural double-band gyro ring */}
      <group ref={outerAssembly} rotation={[0.52, 0.38, -0.32]}>
        <mesh geometry={geometries.outerBand} material={materials.brushedObsidian} />
        <mesh geometry={geometries.twinOuterBand} material={materials.satinTitanium} position={[0, 0, 0.18]} />
        {/* Precision silver & gold micro-seams */}
        <mesh material={materials.chromeSeam} position={[0, 0, 0.115]}>
          <torusGeometry args={[1.62, 0.008, 16, 128]} />
        </mesh>
        <mesh material={materials.champagneGold} position={[0, 0, -0.115]}>
          <torusGeometry args={[1.62, 0.008, 16, 128]} />
        </mesh>
        {/* Sculpted architectural clasp */}
        <group position={[1.62, 0, 0.04]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={materials.satinTitanium}>
            <boxGeometry args={[0.36, 0.24, 0.30]} />
          </mesh>
          <mesh material={materials.champagneGold} position={[0, 0, 0.155]}>
            <boxGeometry args={[0.24, 0.025, 0.015]} />
          </mesh>
        </group>
        {/* Floating outer mechanical wing arcs */}
        <mesh geometry={geometries.arcFinA} material={materials.satinTitanium} rotation={[0, 0, 2.3]} position={[0, 0, -0.08]} />
        <mesh geometry={geometries.arcFinB} material={materials.brushedObsidian} rotation={[0, 0, -0.7]} position={[0, 0, 0.1]} />
      </group>

      {/* Secondary interlocking oblique band */}
      <group ref={midAssembly} rotation={[-0.78, 0.85, 0.42]}>
        <mesh geometry={geometries.midBand} material={materials.brushedObsidian} />
        <mesh material={materials.champagneGold} position={[0, 0, 0.095]}>
          <torusGeometry args={[1.35, 0.009, 16, 128]} />
        </mesh>
        <mesh material={materials.chromeSeam} position={[0, 0, -0.095]}>
          <torusGeometry args={[1.35, 0.007, 16, 128]} />
        </mesh>
      </group>

      {/* Inner precision gimbal */}
      <group ref={innerGimbal} rotation={[1.08, -0.52, 0.78]}>
        <mesh geometry={geometries.innerRing} material={materials.satinTitanium} />
        <mesh geometry={geometries.hubRing} material={materials.brushedObsidian} rotation={[Math.PI / 2, 0, 0]} />
        <mesh material={materials.chromeSeam}>
          <torusGeometry args={[0.87, 0.007, 14, 96]} />
        </mesh>
      </group>

      {/* Razor-faceted obsidian dark-mirror crystal cores */}
      <group ref={coreGroup}>
        {/* Hero upper-left faceted octahedron */}
        <mesh material={materials.darkCrystal} position={[-0.46, 0.56, 0.46]} rotation={[0.42, 0.62, 0.18]}>
          <octahedronGeometry args={[0.58, 0]} />
        </mesh>
        {/* Counterweight lower-right faceted icosahedron */}
        <mesh material={materials.darkCrystal} position={[0.44, -0.46, -0.28]} rotation={[-0.35, 0.25, 0.52]}>
          <icosahedronGeometry args={[0.46, 0]} />
        </mesh>
        {/* Central machined core */}
        <mesh material={materials.brushedObsidian}>
          <dodecahedronGeometry args={[0.34, 0]} />
        </mesh>
        <mesh material={materials.champagneGold} rotation={[Math.PI / 2, 0.2, 0]}>
          <torusGeometry args={[0.42, 0.011, 16, 64]} />
        </mesh>
      </group>
    </group>
  );
}

export default function ObsidianCoreCanvas({ hint }: { hint: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  const motion = useRef<MotionState>({
    hovering: false,
    dragging: false,
    pointerX: 0,
    pointerY: 0,
    velX: 0,
    velY: 0,
    velZ: 0,
    targetRotX: 0.18,
    targetRotY: -0.28,
    targetRotZ: 0,
  });

  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  // Roll on mouse scroll ONLY when cursor is pointed directly over the object.
  // Outside the object, scroll behaves as normal page scroll.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (!motion.current.hovering) return;
      e.preventDefault();
      e.stopPropagation();

      const dy = Math.max(-140, Math.min(140, e.deltaY));
      const dx = Math.max(-140, Math.min(140, e.deltaX));
      motion.current.velX += dy * 0.018;
      motion.current.velY += dx * 0.018 + dy * 0.008;
      motion.current.velZ += dy * 0.006;
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const handlePointerEnter = () => {
    motion.current.hovering = true;
    setHovered(true);
  };

  const handlePointerLeave = () => {
    motion.current.hovering = false;
    motion.current.dragging = false;
    lastPointer.current = null;
    setHovered(false);
    setDragging(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    motion.current.dragging = true;
    lastPointer.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    motion.current.dragging = false;
    lastPointer.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    motion.current.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    motion.current.pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    if (motion.current.dragging && lastPointer.current) {
      const dx = e.clientX - lastPointer.current.x;
      const dy = e.clientY - lastPointer.current.y;
      motion.current.targetRotY += dx * 0.009;
      motion.current.targetRotX += dy * 0.009;
      motion.current.velY = dx * 0.038;
      motion.current.velX = dy * 0.038;
      lastPointer.current = { x: e.clientX, y: e.clientY };
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full">
      {/* Soft cinematic studio glow behind the sculpture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-4 rounded-full blur-3xl transition-opacity duration-700"
        style={{
          opacity: hovered ? 0.65 : 0.45,
          background:
            "radial-gradient(circle at 42% 38%, rgba(232,233,236,0.12) 0%, rgba(198,168,117,0.12) 34%, rgba(21,28,38,0.22) 60%, transparent 78%)",
        }}
      />

      {/* Seamless borderless interactive hit-zone closely wrapping the object */}
      <div
        ref={containerRef}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerMove={handlePointerMove}
        role="img"
        aria-label="Interactive 3D obsidian gyroscopic core. Move cursor or drag to rotate, scroll while hovering to spin."
        className={`relative w-[320px] h-[320px] sm:w-[430px] sm:h-[430px] lg:w-[500px] lg:h-[500px] rounded-full select-none touch-none ${
          dragging ? "cursor-grabbing" : hovered ? "cursor-grab" : "cursor-default"
        }`}
      >
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 5.4], fov: 36 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.25,
          }}
        >
          <ambientLight intensity={0.25} />
          <directionalLight position={[5, 7, 5]} intensity={2.2} color="#f5f7fa" />
          <directionalLight position={[-6, -2, 3]} intensity={0.9} color="#788c9b" />
          <directionalLight position={[2, -5, -4]} intensity={1.1} color="#c6a875" />

          {/* Studio strip softboxes for crisp architectural specular highlights */}
          <Environment resolution={256}>
            <Lightformer form="rect" intensity={4.5} position={[0, 5, 3]} rotation={[Math.PI / 3, 0, 0]} scale={[8, 0.8, 1]} color="#ffffff" />
            <Lightformer form="rect" intensity={3.2} position={[-5, 2, 2]} rotation={[0, Math.PI / 2.5, 0]} scale={[6, 0.6, 1]} color="#dbe4f0" />
            <Lightformer form="rect" intensity={2.8} position={[5, -2, 2]} rotation={[0, -Math.PI / 2.5, 0]} scale={[5, 0.7, 1]} color="#c6a875" />
            <Lightformer form="ring" intensity={2.2} position={[0, -5, -2]} rotation={[-Math.PI / 2, 0, 0]} scale={5} color="#788c9b" />
            <Lightformer form="rect" intensity={2.4} position={[0, 1, -6]} scale={[10, 2, 1]} color="#e8e9ec" />
          </Environment>

          <ObsidianSculpture motion={motion} />
        </Canvas>
      </div>

      {/* Minimal, understated interaction cue */}
      <div
        className={`mt-2 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] tracking-wide border transition-colors duration-300 ${
          hovered
            ? "border-gold/40 bg-gold/10 text-gold"
            : "border-white/[0.08] bg-midnight/40 text-steel"
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full transition-colors ${hovered ? "bg-gold" : "bg-steel/60"}`} />
        <span>{hovered ? "Scroll to roll · Drag to rotate freely" : hint}</span>
      </div>
    </div>
  );
}
