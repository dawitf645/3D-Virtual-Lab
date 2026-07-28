import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ThermalParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: ThermalParams;
  wireframe: boolean;
  autoRotate: boolean;
}

export const ChemistryReaction3D: React.FC<Props> = ({ params, wireframe, autoRotate }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const liquidMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0b0f19);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 3, 7);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 5);
    scene.add(dirLight);

    // 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 12, 0.4, 8, -1.6);

    // Beaker Glass
    const beakerGeo = new THREE.CylinderGeometry(1.2, 1.2, 2.8, 24);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.9,
      opacity: 0.8,
      transparent: true,
      roughness: 0.1,
    });
    const beaker = new THREE.Mesh(beakerGeo, glassMat);
    beaker.position.y = 0;
    scene.add(beaker);

    // Liquid inside beaker
    const liquidGeo = new THREE.CylinderGeometry(1.15, 1.15, 2.0, 24);
    const liquidMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.8,
      roughness: 0.2,
    });
    liquidMatRef.current = liquidMat;

    const liquid = new THREE.Mesh(liquidGeo, liquidMat);
    liquid.position.y = -0.3;
    scene.add(liquid);

    // Thermometer
    const thermoGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.2, 12);
    const thermoMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });
    const thermo = new THREE.Mesh(thermoGeo, thermoMat);
    thermo.position.set(0.6, 0.4, 0);
    scene.add(thermo);

    // Vapor / Gas Particle System
    const particleCount = 40;
    const particlesGeo = new THREE.BufferGeometry();
    const posArray = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      posArray[i] = (Math.random() - 0.5) * 1.8;
      posArray[i + 1] = Math.random() * 2;
      posArray[i + 2] = (Math.random() - 0.5) * 1.8;
    }

    particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.08,
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.6,
    });

    const particleSystem = new THREE.Points(particlesGeo, particleMat);
    scene.add(particleSystem);

    // Animation Loop
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

      // Animate vapor particles floating up
      if (params.isReacting) {
        const positions = particlesGeo.attributes.position.array as Float32Array;
        for (let i = 1; i < particleCount * 3; i += 3) {
          positions[i] += 0.02;
          if (positions[i] > 3) {
            positions[i] = 0.5;
          }
        }
        particlesGeo.attributes.position.needsUpdate = true;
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
  }, [params.isReacting]);

  // Color shift based on Exothermic (Warm Red) vs Endothermic (Cool Cyan)
  useEffect(() => {
    if (!liquidMatRef.current) return;
    if (params.reactionType === 'exothermic') {
      liquidMatRef.current.color.setHex(0xef4444); // Hot Red
    } else {
      liquidMatRef.current.color.setHex(0x0284c7); // Ice Blue
    }
  }, [params.reactionType]);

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
