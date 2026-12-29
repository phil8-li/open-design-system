export type InertScope = {
    current: HTMLElement | null;
    modal: boolean;
};
export declare function useInertBackground(scope?: InertScope | null): (node: HTMLElement | null) => void;
