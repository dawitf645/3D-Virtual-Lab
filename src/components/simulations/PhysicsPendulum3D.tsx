import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PendulumParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: PendulumParams;
  wireframe: boolean;
  autoRotate: boolean;
}

export const PhysicsPendulum3D: React.FC<Props> = ({ params, wireframe, autoRotate }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const stringMeshRef = useRef<THREE.Mesh | null>(null);
  const bobMeshRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0b0f19);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 4, 10);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x06b6d4, 1.2);
    dirLight.position.set(5, 10, 5);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 12, 0.4, 8, -4.2);

    // Gantry Stand
    const gantryMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
    
    // Top Beam
    const beamGeo = new THREE.CylinderGeometry(0.15, 0.15, 4, 16);
    const topBeam = new THREE.Mesh(beamGeo, gantryMat);
    topBeam.rotation.z = Math.PI / 2;
    topBeam.position.set(0, 3.5, 0);
    scene.add(topBeam);

    // Vertical Support
    const poleGeo = new THREE.CylinderGeometry(0.15, 0.15, 7.5, 16);
    const pole = new THREE.Mesh(poleGeo, gantryMat);
    pole.position.set(-2, -0.25, 0);
    scene.add(pole);

    // Pendulum Assembly Group (pivots at 0, 3.5, 0)
    const pendulumPivot = new THREE.Group();
    pendulumPivot.position.set(0, 3.5, 0);
    scene.add(pendulumPivot);

    // String
    const stringGeo = new THREE.CylinderGeometry(0.02, 0.02, params.length, 8);
    const stringMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const stringMesh = new THREE.Mesh(stringGeo, stringMat);
    stringMesh.position.y = -params.length / 2;
    stringMeshRef.current = stringMesh;
    pendulumPivot.add(stringMesh);

    // Bob Sphere
    const bobRadius = 0.2 + params.mass * 0.05;
    const bobGeo = new THREE.SphereGeometry(bobRadius, 32, 32);
    const bobMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      metalness: 0.9,
      roughness: 0.1,
    });
    const bobMesh = new THREE.Mesh(bobGeo, bobMat);
    bobMesh.position.y = -params.length;
    bobMeshRef.current = bobMesh;
    pendulumPivot.add(bobMesh);

    // Physics Animation Loop
    let angle = (params.angle * Math.PI) / 180;
    let angularVelocity = 0;
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

      if (params.isSimulating) {
        // Differential equation: d²θ/dt² = -(g/L) * sin(θ)
        const dt = 0.016; // ~60fps
        const angularAcc = -(params.gravity / params.length) * Math.sin(angle);
        angularVelocity += angularAcc * dt;
        angularVelocity *= 0.999; // subtle air damping
        angle += angularVelocity * dt;

        pendulumPivot.rotation.z = angle;
      } else {
        angle = (params.angle * Math.PI) / 180;
        angularVelocity = 0;
        pendulumPivot.rotation.z = angle;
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
  }, [params.length, params.mass, params.gravity, params.angle, params.isSimulating]);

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
