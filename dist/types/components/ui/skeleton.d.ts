export declare const SKELETON_SHAPE_CLASS: {
    readonly content: "rounded-md";
    readonly surface: "rounded-xl";
    readonly button: "rounded-[var(--action-button-radius)]";
    readonly circle: "rounded-full";
    readonly device: "rounded-[2.5rem]";
    readonly flush: "rounded-none";
};
export type SkeletonShape = keyof typeof SKELETON_SHAPE_CLASS;
declare function Skeleton({ className, shimmer, shape, as: Element, ...props }: React.ComponentProps<"div"> & {
    shimmer?: boolean;
    shape?: SkeletonShape;
    as?: "div" | "span";
}): import("react").JSX.Element;
export { Skeleton };
