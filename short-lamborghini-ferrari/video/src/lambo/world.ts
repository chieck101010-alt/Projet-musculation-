// Fabrique des décors par identifiant de segment.
import * as THREE from "three";
import { SetId, Seg, camOf, kickAt } from "./story";
import { countrySet, officeSet, garageSet, shopSet, factorySet, SetObj } from "./sets";
import { NOINK } from "./ink";

const make = (id: SetId): SetObj => {
  switch (id) {
    case "office": return officeSet();
    case "country": return countrySet(false);
    case "countryGold": return countrySet(true);
    case "garage": return garageSet();
    case "shop": return shopSet();
    case "factory": return factorySet();
  }
};

export class World {
  set: SetObj;
  root = new THREE.Group();
  constructor(public id: SetId) {
    this.set = make(id);
    this.root.add(this.set.root);
  }
  update(seg: Seg, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const c = camOf(seg, f), k = kickAt(f);
    cam.position.set(c.p[0], c.p[1] + k * 0.02 * Math.min(3, Math.abs(c.p[1] - c.l[1]) + 1), c.p[2]);
    cam.up.set(0, 1, 0);
    cam.lookAt(c.l[0], c.l[1], c.l[2]);
    cam.rotateZ((c.roll * Math.PI) / 180 + k * 0.012);
    if (cam.fov !== c.fov) { cam.fov = c.fov; }
    cam.near = 0.05; cam.far = 4000;
    cam.updateProjectionMatrix();
    cam.layers.enable(NOINK);
    scene.fog = this.set.fog ?? null;
    this.set.update(f, cam);
    return new THREE.Vector3(...c.l);
  }
}
