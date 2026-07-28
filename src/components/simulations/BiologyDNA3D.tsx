import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DNAParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: DNAParams;
  wireframe: boolean;
  autoRotate: boolean;
}

export const BiologyDNA3D: React.FC<Props> = ({ params, wireframe, autoRotate }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const dnaGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0b0f19);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0x06b6d4, 1.2, 20);
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    // 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 12, 0.4, 8, -3.2);

    // DNA Group
    const dnaGroup = new THREE.Group();
    dnaGroupRef.current = dnaGroup;
    scene.add(dnaGroup);

    // Unzip separation factor
    const unzipDist = (params.unzipProgress / 100) * 1.8;

    const numPairs = params.basePairCount;
    const strandRadius = 1.0;
    const heightStep = 0.35;
    const angleStep = 0.4;

    const backboneGeo = new THREE.SphereGeometry(0.15, 16, 16);
    const backboneMat1 = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
    const backboneMat2 = new THREE.MeshStandardMaterial({ color: 0x8b5cf6 });

    const baseColors = [0xef4444, 0x10b981, 0xf59e0b, 0x3b82f6]; // A, T, C, G

    for (let i = 0; i < numPairs; i++) {
      const angle = i * angleStep;
      const y = (i - numPairs / 2) * heightStep;

      // Backbone 1
      const x1 = Math.cos(angle) * strandRadius - (i < numPairs / 2 ? unzipDist : 0);
      const z1 = Math.sin(angle) * strandRadius;
      const b1 = new THREE.Mesh(backboneGeo, backboneMat1);
      b1.position.set(x1, y, z1);
      dnaGroup.add(b1);

      // Backbone 2
      const x2 = -Math.cos(angle) * strandRadius + (i < numPairs / 2 ? unzipDist : 0);
      const z2 = -Math.sin(angle) * strandRadius;
      const b2 = new THREE.Mesh(backboneGeo, backboneMat2);
      b2.position.set(x2, y, z2);
      dnaGroup.add(b2);

      // Base Pair rungs connecting strands (unless unzipped)
      if (i >= numPairs / 2 || params.unzipProgress < 80) {
        const p1 = new THREE.Vector3(x1, y, z1);
        const p2 = new THREE.Vector3(x2, y, z2);
        const dist = p1.distanceTo(p2);

        const rungGeo = new THREE.CylinderGeometry(0.06, 0.06, dist, 12);
        const rungMat = new THREE.MeshStandardMaterial({ color: baseColors[i % 4] });
        const rung = new THREE.Mesh(rungGeo, rungMat);

        const midpoint = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        rung.position.copy(midpoint);
        rung.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3().subVectors(p2, p1).normalize()
        );

        dnaGroup.add(rung);
      }
    }

    // Animation Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

      if (dnaGroupRef.current && autoRotate) {
        dnaGroupRef.current.rotation.y += params.rotationSpeed * 0.008;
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
  }, [params.unzipProgress, params.basePairCount, params.rotationSpeed]);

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
