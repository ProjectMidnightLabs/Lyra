import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function SacredGeometry({ type = 'flowerOfLife' }) {
  const meshRef = useRef();

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.z = state.clock.getElapsedTime() * 0.1;
    }
  });

  const geometry = useMemo(() => {
    if (type === 'flowerOfLife') {
      const shape = new THREE.Shape();
      const radius = 0.5;
      
      // Create flower of life pattern
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        
        shape.absarc(x, y, radius, 0, Math.PI * 2, false);
      }
      
      const extrudeSettings = {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 3
      };
      
      return new THREE.ExtrudeGeometry(shape, extrudeSettings);
    } else if (type === 'metatron') {
      // Metatron's cube
      const geometry = new THREE.BufferGeometry();
      const vertices = [];
      const indices = [];
      
      // Create vertices for Metatron's cube
      const points = [
        [0, 0, 0],
        [1, 0, 0], [-1, 0, 0],
        [0, 1, 0], [0, -1, 0],
        [0, 0, 1], [0, 0, -1],
      ];
      
      points.forEach(p => vertices.push(...p));
      
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      return geometry;
    }
    
    return new THREE.TorusGeometry(1, 0.4, 16, 100);
  }, [type]);

  return (
    <mesh ref={meshRef} geometry={geometry}>
      <meshStandardMaterial
        color="#FF00FF"
        emissive="#FF00FF"
        emissiveIntensity={0.5}
        wireframe
        opacity={0.3}
        transparent
      />
    </mesh>
  );
}

const SacredGeometryBackground = ({ type = 'flowerOfLife' }) => {
  return (
    <div className="absolute inset-0 opacity-20 pointer-events-none">
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#00FF00" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#FF00FF" />
        <SacredGeometry type={type} />
      </Canvas>
    </div>
  );
};

export default SacredGeometryBackground;