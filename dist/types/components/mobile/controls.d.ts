import * as React from "react";
type ScrollRef = React.RefObject<HTMLElement | null>;
export type MobileChoice = {
    value: string;
    label: string;
    icon?: React.ReactNode;
    disabled?: boolean;
};
export type MobileSegmentedControlProps = {
    label: string;
    items: readonly MobileChoice[];
    value: string;
    onValueChange: (value: string) => void;
    error?: string;
    status?: string;
};
export declare function MobileSegmentedControl({ label, ...choices }: MobileSegmentedControlProps): React.JSX.Element;
type Action = {
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
};
export type FloatingTabBarProps = MobileSegmentedControlProps & {
    companion?: Action;
    hideOnKeyboard?: boolean;
    scrollRef?: ScrollRef;
    pane?: "left" | "right";
};
export declare function FloatingTabBar(props: FloatingTabBarProps): React.JSX.Element;
export type MobileDockItem = Omit<MobileChoice, "icon"> & {
    icon: NonNullable<React.ReactNode>;
    /** Omit for a stationary custom mark. */
    motion?: "home" | "bell" | "chat" | "board";
    /** Localized description for the unread dot. */
    unread?: string;
};
export type MobileTabDockProps = Omit<FloatingTabBarProps, "companion" | "items"> & {
    items: readonly MobileDockItem[];
    inputBar?: React.ReactNode;
    detail?: boolean;
};
export declare function MobileTabDock(props: MobileTabDockProps): React.JSX.Element;
export type MobileNavHeaderProps = {
    title: string;
    back?: Action;
    trailing?: Action;
    inlineHeading?: boolean;
    scrollRef?: ScrollRef;
};
export declare function MobileNavHeader(props: MobileNavHeaderProps): React.JSX.Element;
export type DuoSplitViewProps = {
    master: React.ReactNode;
    children: React.ReactNode;
    compactPane?: "master" | "detail";
    masterRef?: React.Ref<HTMLDivElement>;
    detailRef?: React.Ref<HTMLDivElement>;
};
export declare function DuoSplitView({ master, children, compactPane, masterRef, detailRef }: DuoSplitViewProps): React.JSX.Element;
export {};
