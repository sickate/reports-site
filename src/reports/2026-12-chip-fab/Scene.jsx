import { Component, createRef, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, Html, OrbitControls } from '@react-three/drei';
import { Box3, MathUtils, PMREMGenerator, Vector3 } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeMachine } from './machines';
import { makeProduct } from './product';

const background = '#0b1623';
const cameraOffset = new Vector3(8.3, 6.65, 10.4);
const up = new Vector3(0, 1, 0);
const viewRight = new Vector3().crossVectors(up, cameraOffset).normalize();
const viewUp = new Vector3().crossVectors(cameraOffset, viewRight).normalize();
const explodeOffsets = [
  [0, 0, 0],
  [-0.35, 0.85, 0.52],
  [0.42, 1.68, 0.58],
  [-0.25, 2.5, 0.36],
  [0.13, 3.32, 0],
].map(offset => new Vector3(...offset));
const origin = new Vector3();

// Keep the core assembly on its vertical axis and pull service modules to either side.
const detailPositions = {
  lithography: [null, [0, 2.65], [0, 4.05], [-0.1, 5.6], [0.25, 7.4], [3.75, 2.75], [3.5, 4.35], [-3.1, 5], [-3.1, 6.48], [-2.8, 3.31], [3.55, 1.18]],
  etch: [null, [0, 2.72], [0, 3.9], [0, 5.08], [0, 6.55], [-2.78, 4.65], [-2.95, 3.24], [2.87, 2.39], [2.87, 3.71], [2.87, 5.02], [-2.58, 1.72]],
  deposition: [null, [0, 2.63], [0, 3.75], [0, 4.92], [0, 6.5], [2.8, 5.64], [2.93, 3.93], [-2.7, 2.52], [-2.8, 5.52], [2.95, 2.06], [-2.78, 3.89]],
};

function separation(stage, drawing, detailed) {
  const positions = detailed && detailPositions[stage];
  if (!positions) return explodeOffsets;
  return positions.map((position, index) => {
    if (!position) return origin;
    const center = drawing[index].bounds.getCenter(new Vector3());
    const offset = viewRight.clone().multiplyScalar(position[0] - center.dot(viewRight));
    offset.y = (position[1] - center.dot(viewUp)) / viewUp.y;
    return offset;
  });
}

function framing(drawing, offsets) {
  const bounds = new Box3();
  const points = [];
  drawing.forEach((part, index) => {
    const { min, max } = part.bounds.clone().translate(offsets?.[index] ?? origin);
    bounds.union(new Box3(min, max));
    for (const x of [min.x, max.x]) {
      for (const y of [min.y, max.y]) {
        for (const z of [min.z, max.z]) {
          points.push(new Vector3(x, y, z));
        }
      }
    }
  });
  const center = bounds.getCenter(new Vector3());
  const radius = axis => Math.max(...points.map(point => Math.abs(axis.dot(point.clone().sub(center)))));
  return { center, width: 2 * radius(viewRight), height: 2 * radius(viewUp) };
}

function Camera({ drawing, offsets, resetKey }) {
  const controls = useRef();
  const nextTarget = useRef(new Vector3());
  const nextZoom = useRef(1);
  const animation = useRef(false);
  const hasPosition = useRef(false);
  const { camera, invalidate, size } = useThree();

  useEffect(() => {
    if (!controls.current || !size.width || !size.height) return;
    const fit = framing(drawing, offsets);
    nextTarget.current.copy(fit.center);
    nextZoom.current = Math.min(size.width / (fit.width * 1.24), size.height / (fit.height * 1.18));
    if (!hasPosition.current) {
      hasPosition.current = true;
      controls.current.target.copy(fit.center);
      camera.position.copy(fit.center).add(cameraOffset);
      camera.zoom = nextZoom.current;
      camera.updateProjectionMatrix();
      controls.current.update();
    } else {
      animation.current = true;
    }
    invalidate();
  }, [camera, drawing, offsets, invalidate, size.height, size.width]);

  useEffect(() => {
    if (!controls.current || !hasPosition.current) return;
    controls.current.target.copy(nextTarget.current);
    camera.position.copy(nextTarget.current).add(cameraOffset);
    camera.zoom = nextZoom.current;
    camera.updateProjectionMatrix();
    controls.current.update();
    animation.current = false;
    invalidate();
  }, [camera, invalidate, resetKey]);

  useFrame((_, delta) => {
    if (!animation.current || !controls.current) return;
    const { target } = controls.current;
    const previousTarget = target.clone();
    const blend = 1 - Math.exp(-8 * delta);
    target.lerp(nextTarget.current, blend);
    camera.position.add(target.clone().sub(previousTarget));
    camera.zoom = MathUtils.lerp(camera.zoom, nextZoom.current, blend);
    camera.updateProjectionMatrix();
    controls.current.update();
    animation.current = target.distanceTo(nextTarget.current) > 0.005 || Math.abs(camera.zoom - nextZoom.current) > 0.05;
    if (animation.current) invalidate();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      enablePan={false}
      minZoom={15}
      maxZoom={240}
      minPolarAngle={0.32}
      maxPolarAngle={1.45}
      rotateSpeed={0.65}
      zoomSpeed={0.7}
      onStart={() => { animation.current = false; }}
    />
  );
}

function Studio() {
  const { gl, scene, invalidate } = useThree();

  useEffect(() => {
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const environment = generator.fromScene(room, 0.025);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.72;
    room.dispose();
    generator.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      environment.dispose();
    };
  }, [gl, invalidate, scene]);

  return (
    <>
      <color attach="background" args={[background]} />
      <hemisphereLight args={['#c4e8fb', '#4e3d3a', 1.05]} />
      <directionalLight
        color="#ffe4b9"
        position={[3.8, 8.5, 5.6]}
        intensity={2.65}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={8}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0003}
        shadow-normalBias={0.022}
      />
      <directionalLight color="#7bb8e8" position={[-6, 3, -6]} intensity={1.12} />
      <directionalLight color="#68b9ba" position={[6, 3, -3]} intensity={0.42} />
      <Grid
        position={[0, -0.146, 0]}
        args={[35, 35]}
        cellSize={0.55}
        cellColor="#1b3445"
        sectionSize={2.75}
        sectionColor="#284557"
        cellThickness={0.55}
        sectionThickness={0.64}
        fadeDistance={19}
        fadeStrength={1.72}
        infiniteGrid
      />
      <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <shadowMaterial opacity={0.29} />
      </mesh>
    </>
  );
}

const markerStyle = {
  width: 27,
  height: 27,
  borderRadius: '50%',
  border: '1px solid #80c6be',
  background: '#132c39',
  boxShadow: '0 0 0 3px #0b1623c9',
  color: '#d2f2e8',
  display: 'grid',
  placeItems: 'center',
  padding: 0,
  cursor: 'pointer',
  font: '600 11px ui-monospace, monospace',
};

const selectedMarkerStyle = { ...markerStyle, background: '#7bd0be', color: '#0b1623' };

function PartButton({ active, index, name, onClick, style }) {
  return (
    <button
      type="button"
      style={{ ...(active ? selectedMarkerStyle : markerStyle), ...style }}
      aria-label={name}
      aria-pressed={active}
      title={name}
      onPointerDown={event => event.stopPropagation()}
      onClick={event => {
        event.stopPropagation();
        onClick(index);
      }}
    >
      {index + 1}
    </button>
  );
}

function MachinePart({ part, index, name, group, offset, showMarker, active, muted, onClick }) {
  const invalidate = useThree(state => state.invalidate);
  const marker = useMemo(() => {
    const { min, max } = part.bounds;
    return [max.x + 0.07, (min.y + max.y) * 0.5 + 0.07, max.z + 0.05];
  }, [part]);

  const materials = useMemo(() => {
    if (!active && !muted) return part.meshes.map(mesh => mesh.material);
    return part.meshes.map(({ material }) => {
      const tinted = material.clone();
      if (active) {
        tinted.emissive.set('#30c6b0');
        tinted.emissiveIntensity = 0.42;
      } else {
        tinted.color.multiplyScalar(0.55);
        tinted.emissiveIntensity *= 0.3;
      }
      return tinted;
    });
  }, [active, muted, part]);

  useEffect(() => () => {
    if (active || muted) materials.forEach(material => material.dispose());
  }, [active, muted, materials]);

  useFrame((_, delta) => {
    const position = group.current.position;
    if (position.distanceToSquared(offset) < 0.00001) return;
    position.lerp(offset, 1 - Math.exp(-10 * delta));
    invalidate();
  });

  return (
    <group
      ref={group}
      onClick={onClick && (event => {
        if (event.delta > 4) return;
        event.stopPropagation();
        onClick(index);
      })}
      onPointerOver={onClick && (event => {
        event.stopPropagation();
        event.nativeEvent.target.style.cursor = 'pointer';
      })}
      onPointerOut={onClick && (event => { event.nativeEvent.target.style.cursor = ''; })}
    >
      {part.meshes.map(({ geometry }, meshIndex) => (
        <mesh
          key={meshIndex}
          geometry={geometry}
          material={materials[meshIndex]}
          castShadow
          receiveShadow
          dispose={null}
        />
      ))}
      {showMarker && (
        <Html position={marker} center zIndexRange={[9, 1]}>
          <PartButton active={active} index={index} name={name} onClick={onClick} />
        </Html>
      )}
    </group>
  );
}

const overlayPosition = (_, __, size) => [size.width / 2, size.height / 2];

function layoutColumn(points, height) {
  const margin = 19;
  const gap = Math.min(34, (height - 2 * margin) / Math.max(1, points.length - 1));
  let previous = margin - gap;
  points.sort((a, b) => a.y - b.y).forEach(point => {
    point.labelY = Math.max(point.y, previous + gap);
    previous = point.labelY;
  });
  let next = height - margin + gap;
  for (let i = points.length - 1; i >= 0; i--) {
    points[i].labelY = Math.min(points[i].labelY, next - gap);
    next = points[i].labelY;
  }
}

function DetailMarkers({ drawing, groups, stage, selected, onSelect }) {
  const overlay = useRef();
  const invalidate = useThree(state => state.invalidate);
  const anchors = useMemo(() => drawing.map(part => part.bounds.getCenter(new Vector3())), [drawing]);
  const projected = useMemo(() => new Vector3(), []);

  useFrame(({ camera, size }) => {
    if (!overlay.current) return;
    camera.updateMatrixWorld();
    const points = anchors.map((anchor, index) => {
      projected.copy(anchor).add(groups[index].current.position).project(camera);
      return {
        index,
        x: (projected.x + 1) * size.width / 2,
        y: (1 - projected.y) * size.height / 2,
      };
    }).sort((a, b) => a.x - b.x);
    const split = Math.floor(points.length / 2);
    const columns = [points.slice(0, split), points.slice(split)];

    columns.forEach((column, side) => {
      layoutColumn(column, size.height);
      const nearEdge = side ? Math.max(...column.map(point => point.x)) + 26 : Math.min(...column.map(point => point.x)) - 26;
      const labelX = side ? MathUtils.clamp(nearEdge, size.width * 0.8, size.width - 19) : MathUtils.clamp(nearEdge, 19, size.width * 0.2);
      for (const { index, x, y, labelY } of column) {
        const [line, button] = overlay.current.children[index].children;
        const dx = x - labelX;
        const dy = y - labelY;
        line.style.width = `${Math.hypot(dx, dy)}px`;
        line.style.transform = `translate(${labelX}px, ${labelY}px) rotate(${Math.atan2(dy, dx)}rad)`;
        button.style.transform = `translate(${labelX - 13.5}px, ${labelY - 13.5}px)`;
      }
    });
  });

  return (
    <Html fullscreen calculatePosition={overlayPosition} style={{ pointerEvents: 'none', overflow: 'hidden' }} zIndexRange={[9, 1]}>
      <div ref={element => { overlay.current = element; if (element) invalidate(); }}>
        {drawing.map((_, index) => (
          <div key={index} style={{ position: 'absolute', inset: 0, zIndex: selected === index ? 1 : 0 }}>
            <span aria-hidden="true" style={{ position: 'absolute', height: 1, transformOrigin: '0 50%', background: selected === index ? '#a3e8d4' : '#87a5b480' }} />
            <PartButton
              active={selected === index}
              index={index}
              name={stage.parts[index].name}
              onClick={onSelect}
              style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'auto' }}
            />
          </div>
        ))}
      </div>
    </Html>
  );
}

function Model({ stage, selected, exploded, onSelect, onExplode, resetKey, product, detailed }) {
  const precision = Boolean(detailed && detailPositions[stage.id] && !product);
  const drawing = useMemo(() => product ? [makeProduct(stage.id)] : makeMachine(stage.id, precision), [product, stage.id, precision]);
  const groups = useMemo(() => drawing.map(() => createRef()), [drawing]);
  const partsSeparated = exploded && !product;
  const offsets = useMemo(() => partsSeparated ? separation(stage.id, drawing, precision) : null, [partsSeparated, stage.id, drawing, precision]);
  const invalidate = useThree(state => state.invalidate);

  useEffect(() => () => {
    drawing.forEach(part => part.meshes.forEach(({ geometry }) => geometry.dispose()));
  }, [drawing]);

  useEffect(() => { invalidate(); }, [offsets, selected, invalidate]);

  function select(index) {
    if (!exploded) return onExplode();
    onSelect(index);
  }

  return (
    <>
      <Studio />
      <Camera drawing={drawing} offsets={offsets} resetKey={resetKey} />
      {drawing.map((part, index) => (
        <MachinePart
          key={product ? stage.id : stage.id + index}
          part={part}
          index={index}
          name={stage.parts[index].name}
          active={partsSeparated && selected === index}
          muted={precision && partsSeparated && selected >= 0 && selected !== index}
          group={groups[index]}
          offset={offsets?.[index] ?? origin}
          showMarker={partsSeparated && !precision}
          onClick={product ? undefined : select}
        />
      ))}
      {partsSeparated && precision && <DetailMarkers drawing={drawing} groups={groups} stage={stage} selected={selected} onSelect={select} />}
    </>
  );
}

const frameStyle = {
  position: 'relative',
  width: '100%',
  height: '100%',
  minHeight: 240,
  background,
  isolation: 'isolate',
};

function Fallback({ stage, onSelect, selected, product, detailed }) {
  return (
    <div style={{ ...frameStyle, display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 16, padding: 22 }}>
      <p style={{ margin: 0, color: '#a8bcc9', fontSize: 13 }}>
        {product ? '无法启用 3D 渲染。' : '无法启用 3D 渲染。请选择部件查看工艺和市场资料。'}
      </p>
      {product ? <p style={{ margin: 0, color: '#d2f2e8' }}>{stage.output}</p> : (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
          {(detailed ? stage.parts : stage.parts.slice(0, 5)).map((part, index) => (
            <button
              key={part.name}
              type="button"
              aria-pressed={selected === index}
              onClick={() => onSelect(index)}
              style={{
                padding: '5px 9px',
                borderRadius: 4,
                border: '1px solid #37616a',
                background: selected === index ? '#2c655f' : '#132c39',
                color: '#d2f2e8',
                cursor: 'pointer',
              }}
            >
              {part.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

class RenderBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function Scene(props) {
  const fallback = <Fallback {...props} />;
  return (
    <RenderBoundary fallback={fallback}>
      <div style={frameStyle}>
        <Canvas
          aria-label={(props.product ? props.stage.output : props.stage.machine) + '的可旋转三维模型'}
          fallback={fallback}
          orthographic
          camera={{ position: cameraOffset.toArray(), near: 0.1, far: 100 }}
          dpr={[1, 1.6]}
          gl={{ antialias: true, alpha: false }}
          shadows
          frameloop="demand"
        >
          <Model {...props} />
        </Canvas>
      </div>
    </RenderBoundary>
  );
}
