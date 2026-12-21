import * as React from "react";
type ScrollRef = React.RefObject<HTMLElement | null>;
export type MobileChoice = {
    value: string;
    label: string;
    icon?: React.ReactNode;
};
export type MobileSegmentedControlProps = {
    label: string;
    items: readonly MobileChoice[];
    value: string;
    onValueChange: (value: string) => void;
};
export declare function MobileSegmentedControl({ label, ...choices }: MobileSegmentedControlProps): React.JSX.Element;
type Action = {
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
};
export type FloatingTabBarProps = MobileSegmentedControlProps & {
    companion?: Action;
    scrollRef?: ScrollRef;
    pane?: "left" | "right";
};
export declare function FloatingTabBar({ label, companion, scrollRef, pane, ...choices }: FloatingTabBarProps): React.JSX.Element;
export type MobileNavHeaderProps = {
    title: string;
    back?: Action;
    trailing?: Action;
    scrollRef?: ScrollRef;
};
export declare function MobileNavHeader({ title, back, trailing, scrollRef }: MobileNavHeaderProps): React.JSX.Element;
export type DuoSplitViewProps = {
    master: React.ReactNode;
    children: React.ReactNode;
    compactPane?: "master" | "detail";
    masterRef?: React.Ref<HTMLDivElement>;
    detailRef?: React.Ref<HTMLDivElement>;
};
export declare function DuoSplitView({ master, children, compactPane, masterRef, detailRef }: DuoSplitViewProps): React.JSX.Element;
export {};
