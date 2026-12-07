import * as THREE from 'three';
import type { StageWorld } from './world';
import type { ApproachPreview } from './waveRoutes';

function shapeGeometry(points: ReadonlyArray<readonly [number, number]>): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  shape.closePath();
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

const GROUND = [
  [0, -0.47], [0.36, 0.12], [0.14, 0.03], [0, 0.28], [-0.14, 0.03], [-0.36, 0.12],
] as const;
const WINGS = [
  [0, -0.48], [0.14, -0.12], [0.65, -0.19], [0.5, 0.15], [0.12, 0.29],
  [0, 0.13], [-0.12, 0.29], [-0.5, 0.15], [-0.65, -0.19], [-0.14, -0.12],
] as const;

const material = (color: number, opacity: number) => new THREE.MeshBasicMaterial({
  color, opacity, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
});

/** Reuses its geometry/materials; instance placements change only on stage or wave transitions. */
export class WaveRouteVisual {
  readonly root = new THREE.Group();
  private readonly chevron = shapeGeometry(GROUND);
  private readonly wings = shapeGeometry(WINGS);
  private readonly shadow = material(0x17202e, 0.86);
  private readonly familiar = material(0xffda84, 0.78);
  private readonly firstTime = material(0xffaa59, 0.97);
  private readonly air = material(0xded4ff, 0.97);
  private readonly pos = new THREE.Vector3();
  private readonly tan = new THREE.Vector3();
  private world: StageWorld | undefined;
  private key = '';

  constructor(scene: THREE.Scene) {
    this.root.name = 'Upcoming wave approaches';
    this.root.visible = false;
    scene.add(this.root);
  }

  show(world: StageWorld, key: string, routes: readonly ApproachPreview[]): void {
    if (world !== this.world || key !== this.key) {
      this.world = world;
      this.key = key;
      this.root.clear();
      for (const route of routes) {
        const length = world.getPathLength(route.lane);
        const count = route.ground ? Math.min(8, Math.max(4, Math.floor(length * 0.24))) : 0;
        const marker = (distance: number, flying: boolean, side: number) => {
          world.samplePath(Math.min(0.44, distance / Math.max(length, 1)), route.lane, this.pos, this.tan);
          const yaw = Math.atan2(this.tan.x, this.tan.z);
          const directionLength = Math.hypot(this.tan.x, this.tan.z) || 1;
          this.pos.x += this.tan.z / directionLength * side;
          this.pos.z -= this.tan.x / directionLength * side;
          this.pos.y += flying ? 0.47 : 0.17;
          const g = flying ? this.wings : this.chevron;
          const edge = new THREE.Mesh(g, this.shadow);
          edge.position.copy(this.pos);
          edge.rotation.y = yaw;
          edge.scale.setScalar(1.31);
          edge.renderOrder = 6;
          const mark = new THREE.Mesh(g, flying ? this.air : route.firstUse ? this.firstTime : this.familiar);
          mark.position.copy(this.pos);
          mark.position.y += 0.015;
          mark.rotation.y = yaw;
          mark.renderOrder = 7;
          this.root.add(edge, mark);
        };
        for (let i = 0; i < count; i++) marker(1.1 + i * 1.46, false, 0);
        if (route.gliders) {
          for (let i = 0; i < 3; i++) marker(1.7 + i * 2.45, true, route.ground ? 0.68 : 0);
        }
      }
    }
    this.root.visible = this.root.children.length > 0;
  }

  hide(): void {
    this.root.visible = false;
  }
}
