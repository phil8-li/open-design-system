export declare function registerAppCommand(_id: "toggle-sidebar", handler: () => void, isActive?: () => boolean, el?: HTMLElement | null): () => void;
export declare function runAppCommand(_id?: "toggle-sidebar"): boolean;
export declare function mountSidebarShortcut(register: false | ((toggle: () => void) => void | (() => void)) | undefined, toggle: () => void, isActive: () => boolean, el: HTMLElement | null): () => void;
