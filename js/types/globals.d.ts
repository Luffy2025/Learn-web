// For the type checker only (npm run check): never loaded by the app.
// Things World's modules use that come from Sunrise's ordinary scripts
// (js/icons.js, js/ask.js…), and the browser's newer extras.

declare global {
  // Sunrise's own services and state (its ordinary scripts: js/online/, js/maker/,
  // js/ask.js…), which World's features read directly: they're the app's, not World's
  const Server: any;
  let currentUser: any;
  let currentScreen: string;
  function friendlyError(problem: unknown): string;
  function showHome(which: string): Promise<void>; // (js/online/: the Home and Dashboard pages)
  let worldLinkToOpen: any; // (js/online/worldlink.js: a development link into World, or null)
  let appMode: string; // (js/online/server.js: which page the address names)
  function setAppMode(mode: string): void;
  function tellUser(title: string, options?: { words?: string }): Promise<unknown>;
  function askYesNo(title: string, options?: { words?: string; yes?: string; no?: string; danger?: boolean }): Promise<boolean>;
  function askText(title: string, options?: any): Promise<string | null>;
  function openReport(person: string, message: any): void; // (js/online/report.js: Sunrise's Report window)
  function nameOf(id: string): string;
  function showScreen(name: string): void;
  function playSunriseNotes(...args: any[]): any;
  const badgeList: any[];
  let blocked: any[];
  function learnPeople(...args: any[]): any;
  const ICONS: Record<string, string>;
  // Maker's blocks and player (js/maker/): World's rules are Maker's blocks
  function makerId(): string;
  let makerAfterPlay: any; // (what happens when a Maker game played from elsewhere ends: World's arcade sets it)
  const makerBlockList: any[];
  const makerBlockInfo: Record<string, any>;
  function makerBlocksEditor(...args: any[]): any;
  function makerCleanStacks(...args: any[]): any;
  function makerCleanState(...args: any[]): any;
  function makerNewBlock(...args: any[]): any;
  function makerBuild(...args: any[]): any;
  function makerPlay(...args: any[]): any;
  function openApp(name: string): Promise<unknown>;
  function startFromTemplate(template: any): Promise<unknown>;
  function showMenu(near: Element, items: Array<{ icon?: string; label: string; action: () => unknown } | null>): void;
  // World's state by its old names (js/world/core/compat.js puts them on window, over
  // worldState): the old files (world.js, world-*.js) and the tests read them
  var worldState: any;
  var worldNow: any;
  var worldShown: any;
  var worldWalk: any;
  var worldMode: string;
  var worldBuilder: any;
  var worldCoins: any;
  const worldPet: any; // (read only: a feature's, through compat.js)
  const worldApplyLook: any; // (read only: a feature's, through compat.js)
  const worldLookTimer: any; // (read only: a feature's, through compat.js)
  const worldAdventure: any; // (read only: a feature's, through compat.js)
  const worldTogether: any; // (read only: a feature's, through compat.js)
  const worldPeopleNow: any[]; // (read only: a feature's, through compat.js)
  function iconElement(name: string): SVGElement;
  function setIconLabel(button: Element, icon: string, words?: string): void;
  // (Sunrise only ever looks up HTML elements by selector: what they find is one)
  interface ParentNode {
    querySelector<E extends Element = HTMLElement>(selectors: string): E | null;
    querySelectorAll<E extends Element = HTMLElement>(selectors: string): NodeListOf<E>;
  }
  interface HTMLDialogElement {
    drawPoints?: unknown; // (Model Maker: the dialog for drawing a shape's outline keeps its points on itself)
  }
  interface Window {
    tellUser?: (title: string, options?: { words?: string }) => Promise<unknown>;
    askYesNo?: (title: string, options?: { words?: string; yes?: string; no?: string; danger?: boolean }) => Promise<boolean>;
    friendlyError?: (problem: unknown) => string;
    showMenu?: (near: Element, items: Array<{ icon?: string; label: string; action: () => unknown } | null>) => void;
    worldModelMakerOpen?: any; // (World's Model Maker while it's open (its editor): Maker's keys wait)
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
