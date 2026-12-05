// Images retouchées dans Adobe (public/adobe/<nom>.png) : enseignes, carte, photos d'époque des personnages.
// adobe.json liste celles qui existent ; elles sont préchargées avant le rendu (delayRender), sinon on garde le dessin
// d'origine (canevas) passé en repli.
import * as THREE from "three";
import { staticFile } from "remotion";
import LIST from "./adobe.json";
import { Card } from "./kit";

const IMG = new Map<string, HTMLImageElement>();
const TEX = new Map<string, THREE.Texture>();
export const ADOBE = LIST as string[];
export const preloadImages = () => Promise.all(ADOBE.map((n) => new Promise<void>((ok, ko) => {
  const im = new Image();
  im.onload = () => { IMG.set(n, im); if (n === "tissu") Card.fabric = im; ok(); };
  im.onerror = () => ko(new Error("image Adobe introuvable : " + n));
  im.src = staticFile(`adobe/${n}.png`);
})));
/** image retouchée chargée (ou undefined) : pour la dessiner dans un canevas animé (écran du forum) */
export const imgEl = (name: string) => IMG.get(name);
/** texture de l'image retouchée si elle existe, sinon le dessin de repli */
export const imgTex = (name: string, fallback: () => THREE.Texture) => {
  const im = IMG.get(name);
  if (!im) return fallback();
  if (!TEX.has(name)) {
    const t = new THREE.Texture(im);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true;
    TEX.set(name, t);
  }
  return TEX.get(name)!;
};
/** adresse de l'image retouchée (public/adobe) si elle existe, sinon un PNG du dessin de repli (ART) */
import { ART } from "./art";
const URLS = new Map<string, string>();
export const imgUrl = (name: string) => {
  if (ADOBE.includes(name)) return staticFile(`adobe/${name}.png`);
  if (!URLS.has(name)) { const a = ART[name], c = document.createElement("canvas"); c.width = a.size[0]; c.height = a.size[1]; a.draw(c.getContext("2d")!); URLS.set(name, c.toDataURL("image/png")); }
  return URLS.get(name)!;
};
