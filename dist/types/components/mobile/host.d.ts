import * as React from "react";
export type MobileNavigationHostMode = "browser" | "native-container";
type Owner = "web" | "native";
export type MobileHostConfig = {
    mode?: MobileNavigationHostMode;
    header?: Owner;
    tabBar?: Owner;
    back?: Owner;
    onTitleChange?: (title: string) => void;
    /** Dispatch the web back button to the host, if provided. */
    onBackAction?: () => void;
    keyboardInset?: number;
    safeAreaInsets?: Partial<Record<"top" | "bottom" | "left" | "right", number>>;
};
type Host = MobileHostConfig & Required<Pick<MobileHostConfig, "mode" | "header" | "tabBar" | "back">>;
export declare function useMobileHost(): Host;
/** Scope native overrides to this subtree; sibling browser views still follow visualViewport. */
export declare function MobileHostProvider({ children, mode, ...config }: React.PropsWithChildren<MobileHostConfig>): React.JSX.Element;
export {};
