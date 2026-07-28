import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MoleculeParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: MoleculeParams;
  wireframe: boolean;
  autoRotate: boolean;
}

interface AtomDef {
  element: 'H' | 'C' | 'N' | 'O';
  position: [number, number, number];
}

interface BondDef {
  fromIndex: number;
  toIndex: number;
}

const MOLECULE_DATA: Record<string, { atoms: AtomDef[]; bonds: BondDef[] }> = {
  h2o: {
    atoms: [
      { element: 'O', position: [0, 0, 0] },
      { element: 'H', position: [0.96, 0.5, 0] },
      { element: 'H', position: [-0.96, 0.5, 0] },
    ],
    bonds: [
      { fromIndex: 0, toIndex: 1 },
      { fromIndex: 0, toIndex: 2 },
    ],
  },
  ch4: {
    atoms: [
      { element: 'C', position: [0, 0, 0] },
      { element: 'H', position: [0, 1.09, 0] },
      { element: 'H', position: [1.02, -0.36, 0] },
      { element: 'H', position: [-0.51, -0.36, 0.89] },
      { element: 'H', position: [-0.51, -0.36, -0.89] },
    ],
    bonds: [
      { fromIndex: 0, toIndex: 1 },
      { fromIndex: 0, toIndex: 2 },
      { fromIndex: 0, toIndex: 3 },
      { fromIndex: 0, toIndex: 4 },
    ],
  },
  co2: {
    atoms: [
      { element: 'C', position: [0, 0, 0] },
      { element: 'O', position: [-1.2, 0, 0] },
      { element: 'O', position: [1.2, 0, 0] },
    ],
    bonds: [
      { fromIndex: 0, toIndex: 1 },
      { fromIndex: 0, toIndex: 2 },
    ],
  },
  ethanol: {
    atoms: [
      { element: 'C', position: [-0.75, 0, 0] },
      { element: 'C', position: [0.75, 0, 0] },
      { element: 'O', position: [1.35, 1.0, 0] },
      { element: 'H', position: [2.2, 0.9, 0] },
      { element: 'H', position: [-1.1, 0.5, 0.9] },
      { element: 'H', position: [-1.1, 0.5, -0.9] },
      { element: 'H', position: [-1.1, -1.0, 0] },
      { element: 'H', position: [1.1, -0.5, 0.9] },
      { element: 'H', position: [1.1, -0.5, -0.9] },
    ],
    bonds: [
      { fromIndex: 0, toIndex: 1 },
      { fromIndex: 1, toIndex: 2 },
      { fromIndex: 2, toIndex: 3 },
      { fromIndex: 0, toIndex: 4 },
      { fromIndex: 0, toIndex: 5 },
      { fromIndex: 0, toIndex: 6 },
      { fromIndex: 1, toIndex: 7 },
      { fromIndex: 1, toIndex: 8 },
    ],
  },
  caffeine: {
    atoms: [
      { element: 'C', position: [0, 0, 0] },
      { element: 'N', position: [1.2, 0.7, 0] },
      { element: 'C', position: [2.2, -0.1, 0] },
      { element: 'N', position: [1.6, -1.3, 0] },
      { element: 'C', position: [0.3, -1.2, 0] },
      { element: 'O', position: [-0.7, 0.6, 0] },
      { element: 'O', position: [3.4, 0.1, 0] },
      { element: 'N', position: [-0.5, -2.2, 0] },
      { element: 'C', position: [-1.8, -1.8, 0] },
      { element: 'N', position: [-1.8, -0.4, 0] },
      { element: 'H', position: [-2.6, -2.4, 0] },
    ],
    bonds: [
      { fromIndex: 0, toIndex: 1 },
      { fromIndex: 1, toIndex: 2 },
      { fromIndex: 2, toIndex: 3 },
      { fromIndex: 3, toIndex: 4 },
      { fromIndex: 4, toIndex: 0 },
      { fromIndex: 0, toIndex: 5 },
      { fromIndex: 2, toIndex: 6 },
      { fromIndex: 4, toIndex: 7 },
      { fromIndex: 7, toIndex: 8 },
      { fromIndex: 8, toIndex: 9 },
      { fromIndex: 9, toIndex: 0 },
      { fromIndex: 8, toIndex: 10 },
    ],
  },
};

const ELEMENT_COLORS: Record<string, number> = {
  H: 0xf8fafc, // White
  C: 0x334155, // Dark slate
  N: 0x3b82f6, // Blue
  O: 0xef4444, // Red
};

const ELEMENT_RADII: Record<string, number> = {
  H: 0.35,
  C: 0.55,
  N: 0.5,
  O: 0.5,
};

export const ChemistryMolecules3D: React.FC<Props> = ({ params, wireframe, autoRotate }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const moleculeGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0b0f19);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 7);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0xffffff, 1, 20);
    pointLight1.position.set(5, 5, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x06b6d4, 0.8, 20);
    pointLight2.position.set(-5, -5, 5);
    scene.add(pointLight2);

    // 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 12, 0.4, 8, -2.5);

    // Molecule Group
    const molGroup = new THREE.Group();
    moleculeGroupRef.current = molGroup;
    scene.add(molGroup);

    // Build 3D Molecule
    const mData = MOLECULE_DATA[params.moleculeId] || MOLECULE_DATA.h2o;
    const atomMeshes: THREE.Mesh[] = [];

    mData.atoms.forEach((atom) => {
      const radius = params.displayMode === 'spaceFilling' ? ELEMENT_RADII[atom.element] * 1.5 : ELEMENT_RADII[atom.element];
      const geo = new THREE.SphereGeometry(radius, 32, 32);
      const mat = new THREE.MeshStandardMaterial({
        color: ELEMENT_COLORS[atom.element],
        metalness: 0.3,
        roughness: 0.2,
      });

      const mesh = new THREE.Mesh(geo, mat);
      
      // Position with explode factor
      const origPos = new THREE.Vector3(...atom.position);
      const explodeOffset = origPos.clone().normalize().multiplyScalar(params.explodeFactor * 1.5);
      mesh.position.copy(origPos.add(explodeOffset));

      molGroup.add(mesh);
      atomMeshes.push(mesh);
    });

    // Create Bonds if Ball and Stick
    if (params.displayMode !== 'spaceFilling') {
      mData.bonds.forEach((bond) => {
        const start = atomMeshes[bond.fromIndex].position;
        const end = atomMeshes[bond.toIndex].position;
        const dist = start.distanceTo(end);

        const bondGeo = new THREE.CylinderGeometry(0.08, 0.08, dist, 12);
        const bondMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 });
        const bondMesh = new THREE.Mesh(bondGeo, bondMat);

        const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
        bondMesh.position.copy(midpoint);
        bondMesh.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3().subVectors(end, start).normalize()
        );

        molGroup.add(bondMesh);
      });
    }

    // Animation Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

      if (molGroup && autoRotate) {
        molGroup.rotation.y += params.rotationSpeed * 0.01;
      }

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [params.moleculeId, params.displayMode, params.explodeFactor, params.rotationSpeed]);

  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        child.material.wireframe = wireframe;
      }
    });
  }, [wireframe]);

  return <div ref={mountRef} className="w-full h-full min-h-[420px] rounded-2xl overflow-hidden relative" />;
};
