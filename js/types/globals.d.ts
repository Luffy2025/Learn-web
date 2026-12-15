// For the type checker only (npm run check): never loaded by the app.
// Things World's modules use that come from Sunrise's ordinary scripts
// (js/icons.js, js/ask.js…), and the browser's newer extras.

declare global {
  function iconElement(name: string): SVGElement;
  function setIconLabel(button: Element, icon: string, words?: string): void;
  interface HTMLDialogElement {
    drawPoints?: unknown; // (Model Maker: the dialog for drawing a shape's outline keeps its points on itself)
  }
  interface Window {
    tellUser?: (title: string, options?: { words?: string }) => Promise<unknown>;
    askYesNo?: (title: string, options?: { words?: string; yes?: string; no?: string; danger?: boolean }) => Promise<boolean>;
    friendlyError?: (problem: unknown) => string;
    showMenu?: (near: Element, items: Array<{ icon?: string; label: string; action: () => unknown } | null>) => void;
    EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> };
  }
}

// Walking through a model (object.traverse), each part is checked with
// isMesh, isSkinnedMesh… before its material or geometry is used: these say
// a part may have them.
declare module "three" {
  interface Object3D {
    isMesh?: boolean;
    isSkinnedMesh?: boolean;
    isInstancedMesh?: boolean;
    isHemisphereLight?: boolean;
    material?: any;
    geometry?: any;
    skeleton?: any;
    intensity?: number;
  }
}
export {};
