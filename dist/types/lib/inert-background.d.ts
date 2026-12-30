export declare const BOUNDARY = "dialog,[role=dialog],[role=alertdialog],[data-slot=layout-scope]";
export type InertScope = {
    current: HTMLElement | null;
    modal: boolean;
};
export declare function useInertBackground(scope?: InertScope | null): (node: HTMLElement | null) => void;
