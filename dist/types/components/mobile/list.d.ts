import * as React from "react";
export type MobileListProps = {
    label?: string;
    children?: React.ReactNode;
    inset?: boolean;
    dividers?: boolean;
    loading?: boolean;
    loadingMessage?: string;
    emptyMessage?: string;
    error?: string;
    onRetry?: () => void;
    retryLabel?: string;
};
export declare function MobileList({ label, children, inset, dividers, loading, loadingMessage, emptyMessage, error, onRetry, retryLabel, }: MobileListProps): React.JSX.Element;
export type MobileListItemProps = {
    title: React.ReactNode;
    subtitle?: React.ReactNode;
    leading?: React.ReactNode;
    trailing?: React.ReactNode;
    chevron?: boolean;
    selected?: boolean;
    current?: React.AriaAttributes["aria-current"];
    disabled?: boolean;
    onClick?: () => void;
    onLongPress?: () => void;
    archive?: {
        archived: boolean;
        onArchive: () => void;
        onUndo: () => void;
        labels?: {
            more?: string;
            archive?: string;
            archived?: string;
            undo?: string;
        };
    };
    secondaryAction?: string | {
        label: string;
        icon?: React.ReactNode;
        onClick: () => void;
    };
};
export declare function MobileListItem({ title, subtitle, leading, trailing, chevron, selected, current, disabled, onClick, onLongPress, secondaryAction, archive, }: MobileListItemProps): React.JSX.Element;
