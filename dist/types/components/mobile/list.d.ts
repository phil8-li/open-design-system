import * as React from "react";
export type MobileListProps = {
    label?: string;
    children?: React.ReactNode;
    inset?: boolean;
    loading?: boolean;
    loadingMessage?: string;
    emptyMessage?: string;
    error?: string;
    onRetry?: () => void;
    retryLabel?: string;
};
export declare function MobileList({ label, children, inset, loading, loadingMessage, emptyMessage, error, onRetry, retryLabel, }: MobileListProps): React.JSX.Element;
export type MobileListItemProps = {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    leading?: React.ReactNode;
    trailing?: React.ReactNode;
    selected?: boolean;
    current?: React.AriaAttributes["aria-current"];
    disabled?: boolean;
    onClick?: () => void;
    onLongPress?: () => void;
    secondaryAction?: {
        label: string;
        icon?: React.ReactNode;
        onClick: () => void;
    };
};
export declare function MobileListItem({ title, subtitle, leading, trailing, selected, current, disabled, onClick, onLongPress, secondaryAction, }: MobileListItemProps): React.JSX.Element;
