import * as React from "react";
import { type Placeholder } from "../loading.js";
export type MobileListProps = {
    label?: string;
    children?: React.ReactNode;
    inset?: boolean;
    dividers?: boolean;
    loading?: boolean;
    loadingMessage?: string;
    /** Expected rows on the first read. Zero draws none, unknown draws one. */
    placeholderCount?: number;
    /** One placeholder list item or a function of its zero-based index. */
    placeholder?: Placeholder;
    /** Set false for an unknown or partial result to suppress the empty message. */
    complete?: boolean;
    emptyMessage?: string;
    error?: string;
    onRetry?: () => void;
    retryLabel?: string;
};
export declare function MobileList({ placeholderCount, placeholder, complete, label, children, inset, dividers, loading, loadingMessage, emptyMessage, error, onRetry, retryLabel, }: MobileListProps): React.JSX.Element;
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
