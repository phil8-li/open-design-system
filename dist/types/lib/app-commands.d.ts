type SidebarCommand = "toggle-sidebar";
export declare function registerAppCommand(id: SidebarCommand, handler: () => void): () => void;
export declare function runAppCommand(id: SidebarCommand): boolean;
export {};
