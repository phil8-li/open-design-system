import * as React from "react";
export type CellType = "List cell" | "People cell";
export type CellSize = "44" | "50" | "52" | "56" | "68";
type CellProps<T extends React.ElementType> = {
    as?: T;
    cellType?: CellType;
    cellSize: CellSize;
    selected?: boolean;
} & Omit<React.ComponentPropsWithoutRef<T>, "as" | "cellType" | "cellSize">;
export declare function Cell<T extends React.ElementType = "div">({ as, cellType, cellSize, selected, ...rest }: CellProps<T>): React.JSX.Element;
type RegionProps<T extends React.ElementType> = {
    as?: T;
} & Omit<React.ComponentPropsWithoutRef<T>, "as">;
export declare const CellLeading: <T extends React.ElementType = "span">({ as, ...rest }: RegionProps<T>) => React.JSX.Element;
export declare const CellText: <T extends React.ElementType = "span">({ as, ...rest }: RegionProps<T>) => React.JSX.Element;
export declare const CellTrailing: <T extends React.ElementType = "span">({ as, ...rest }: RegionProps<T>) => React.JSX.Element;
export {};
