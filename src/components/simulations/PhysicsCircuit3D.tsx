import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CircuitParams } from '../../types';
import { createLaboratoryBench } from './LabBench3D';

interface Props {
  params: CircuitParams;
  wireframe: boolean;
  autoRotate: boolean;
  onSnapshotReady?: (canvas: HTMLCanvasElement) => void;
}

export const PhysicsCircuit3D: React.FC<Props> = ({
  params,
  wireframe,
  autoRotate,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const bulbLightRef = useRef<THREE.PointLight | null>(null);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const electronsRef = useRef<THREE.Mesh[]>([]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0b0f19);

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 10, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(10, 20, 10);
    dirLight.castShadow = true;
    scene.add(dirLight);

    // Realistic 3D Laboratory Bench Surface
    createLaboratoryBench(scene, 14, 0.4, 9, -0.4);

    // Circuit Base Breadboard
    const boardGeo = new THREE.BoxGeometry(11, 0.2, 7);
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 });
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.y = -0.1;
    board.receiveShadow = true;
    scene.add(board);

    // Wires (Square Loop: -4 to 4 on X, -2.5 to 2.5 on Z)
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
    const wireRadius = 0.08;

    const createWireSegment = (start: THREE.Vector3, end: THREE.Vector3) => {
      const distance = start.distanceTo(end);
      const geo = new THREE.CylinderGeometry(wireRadius, wireRadius, distance, 12);
      const mesh = new THREE.Mesh(geo, wireMat);
      
      const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      mesh.position.copy(midpoint);
      
      mesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3().subVectors(end, start).normalize()
      );
      scene.add(mesh);
    };

    const p1 = new THREE.Vector3(-4, 0.1, -2.5);
    const p2 = new THREE.Vector3(4, 0.1, -2.5);
    const p3 = new THREE.Vector3(4, 0.1, 2.5);
    const p4 = new THREE.Vector3(-4, 0.1, 2.5);

    createWireSegment(p1, p2);
    createWireSegment(p2, p3);
    createWireSegment(p3, p4);
    createWireSegment(p4, p1);

    // 1. Battery (left side: x = -4, z = 0)
    const batGroup = new THREE.Group();
    batGroup.position.set(-4, 0.1, 0);

    const batBodyGeo = new THREE.CylinderGeometry(0.6, 0.6, 2, 16);
    const batBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 });
    const batBody = new THREE.Mesh(batBodyGeo, batBodyMat);
    batBody.rotation.x = Math.PI / 2;
    batGroup.add(batBody);

    const batPosTerminalGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12);
    const batPosMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.8 });
    const batPos = new THREE.Mesh(batPosTerminalGeo, batPosMat);
    batPos.rotation.x = Math.PI / 2;
    batPos.position.z = -1.1;
    batGroup.add(batPos);

    scene.add(batGroup);

    // 2. Resistor (top wire: x = 0, z = -2.5)
    const resGroup = new THREE.Group();
    resGroup.position.set(0, 0.1, -2.5);

    const resGeo = new THREE.CylinderGeometry(0.35, 0.35, 1.8, 16);
    const resMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });
    const resMesh = new THREE.Mesh(resGeo, resMat);
    resMesh.rotation.z = Math.PI / 2;
    resGroup.add(resMesh);

    // Color bands on resistor
    const bandGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.15, 16);
    const bandColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0xd97706];
    [-0.5, -0.2, 0.1, 0.5].forEach((xPos, idx) => {
      const bandMat = new THREE.MeshBasicMaterial({ color: bandColors[idx] });
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.rotation.z = Math.PI / 2;
      band.position.x = xPos;
      resGroup.add(band);
    });
    scene.add(resGroup);

    // 3. Lightbulb (right side: x = 4, z = 0)
    const bulbGroup = new THREE.Group();
    bulbGroup.position.set(4, 0.1, 0);

    const bulbBaseGeo = new THREE.CylinderGeometry(0.4, 0.3, 0.6, 16);
    const bulbBaseMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9 });
    const bulbBase = new THREE.Mesh(bulbBaseGeo, bulbBaseMat);
    bulbBase.position.y = 0.3;
    bulbGroup.add(bulbBase);

    const bulbGlassGeo = new THREE.SphereGeometry(0.8, 24, 24);
    const bulbGlassMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0x000000,
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.85,
      roughness: 0.1,
    });
    bulbMatRef.current = bulbGlassMat;

    const bulbGlass = new THREE.Mesh(bulbGlassGeo, bulbGlassMat);
    bulbGlass.position.y = 1.1;
    bulbGroup.add(bulbGlass);

    const bulbLight = new THREE.PointLight(0xfde047, 0, 10);
    bulbLight.position.y = 1.1;
    bulbLightRef.current = bulbLight;
    bulbGroup.add(bulbLight);

    scene.add(bulbGroup);

    // 4. Electron Particles
    const electronGeo = new THREE.SphereGeometry(0.12, 8, 8);
    const electronMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const electrons: THREE.Mesh[] = [];

    const numElectrons = 20;
    for (let i = 0; i < numElectrons; i++) {
      const eMesh = new THREE.Mesh(electronGeo, electronMat);
      scene.add(eMesh);
      electrons.push(eMesh);
    }
    electronsRef.current = electrons;

    // Animation Loop
    let animationFrameId: number;
    let t = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotate;
      controls.update();

      // Electron position animation along square perimeter
      if (params.switchClosed && params.voltage > 0) {
        const current = params.voltage / params.resistance;
        t += current * 0.005;

        const loopLength = 26; // Total perimeter: 8 + 5 + 8 + 5
        electrons.forEach((eMesh, idx) => {
          const offset = (idx / numElectrons) * loopLength;
          const posOnLoop = (t * 5 + offset) % loopLength;

          if (posOnLoop < 8) {
            // Top wire: (-4,-2.5) to (4,-2.5)
            eMesh.position.set(-4 + posOnLoop, 0.1, -2.5);
          } else if (posOnLoop < 13) {
            // Right wire: (4,-2.5) to (4,2.5)
            eMesh.position.set(4, 0.1, -2.5 + (posOnLoop - 8));
          } else if (posOnLoop < 21) {
            // Bottom wire: (4,2.5) to (-4,2.5)
            eMesh.position.set(4 - (posOnLoop - 13), 0.1, 2.5);
          } else {
            // Left wire: (-4,2.5) to (-4,-2.5)
            eMesh.position.set(-4, 0.1, 2.5 - (posOnLoop - 21));
          }
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    // Resize Handler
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
  }, []);

  // Update Wireframe mode
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => (m.wireframe = wireframe));
        } else {
          child.material.wireframe = wireframe;
        }
      }
    });
  }, [wireframe]);

  // Update Bulb Emission & Light based on V and R
  useEffect(() => {
    const current = params.voltage / params.resistance;
    const power = params.voltage * current;

    if (bulbMatRef.current && bulbLightRef.current) {
      if (params.switchClosed && params.voltage > 0) {
        const intensity = Math.min(power / 10, 4);
        bulbMatRef.current.emissive.setHex(0xfde047);
        bulbMatRef.current.emissiveIntensity = intensity;
        bulbLightRef.current.intensity = intensity * 3;
      } else {
        bulbMatRef.current.emissive.setHex(0x000000);
        bulbMatRef.current.emissiveIntensity = 0;
        bulbLightRef.current.intensity = 0;
      }
    }
  }, [params]);

  return <div ref={mountRef} className="w-full h-full min-h-[420px] rounded-2xl overflow-hidden relative" />;
};
