import type { CSSProperties, ReactNode } from "react";
export declare const catalogLayout: {
    readonly navigationWidth: 264;
    readonly railWidth: 56;
    readonly readingWidth: 1440;
};
export declare const catalogComponentPanes: readonly [{
    readonly pane: "design";
    readonly label: "Design";
}, {
    readonly pane: "code";
    readonly label: "Code";
}, {
    readonly pane: "a11y";
    readonly label: "Accessibility";
}];
export declare const catalogHome: {
    readonly title: "Components & tokens";
    readonly library: {
        readonly id: "ds-components";
        readonly title: "Component library";
        readonly description: "Find a component, compare its states, then check its usage and implementation.";
    };
    readonly updates: {
        readonly id: "ds-updates";
        readonly title: "Updates";
    };
    readonly start: {
        readonly id: "ds-start-here";
        readonly title: "Start here";
    };
    readonly reading: {
        readonly id: "ds-how-to-read-a-component-page";
        readonly title: "How to read a component page";
    };
    readonly foundations: {
        readonly id: "ds-foundations-index";
        readonly title: "Foundations";
    };
};
export declare function catalogIntroduction(components: number, groups: number): string;
export declare function searchCatalog<T extends {
    label: string;
    search: string;
}>(catalog: readonly T[], query: string): T[];
export declare function CatalogPageTitle({ id, eyebrow, title, lede, children, className, titleClassName, titleStyle, ledeClassName, }: {
    id?: string;
    eyebrow?: ReactNode;
    title: ReactNode;
    lede?: ReactNode;
    children?: ReactNode;
    className?: string;
    titleClassName?: string;
    titleStyle?: CSSProperties;
    ledeClassName?: string;
}): import("react").JSX.Element;
