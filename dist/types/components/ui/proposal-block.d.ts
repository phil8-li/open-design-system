import * as React from "react";
export type ProposalPart = {
    kind: "text";
    text: string;
} | {
    kind: "todo";
    text: string;
    checked: boolean;
} | {
    kind: "table";
    columns: readonly string[];
    rows: readonly (readonly string[])[];
};
export type ProposalState = "ready" | "working" | "done" | "edited" | "already" | "conflict" | "failed" | "unavailable";
export type ProposalChoice = {
    label: string;
    onSelect: () => void;
};
export type ProposalBlockProps = {
    label: string;
    /** Ordered text, to-do and table parts. Table columns and cells are plain strings. */
    parts: readonly ProposalPart[];
    promotedTitle?: string;
    folder?: {
        value: string;
        options: readonly {
            value: string;
            label: string;
        }[];
        /** Omit for a fixed destination. */
        onChange?: (value: string) => void;
    };
    state: ProposalState;
    status?: string;
    primary: ProposalChoice;
    secondary?: readonly ProposalChoice[];
    onUndo: () => void;
    /** Defaults to repeating the primary action. */
    onRetry?: () => void;
    onRefresh?: () => void;
    link?: {
        href: string;
        label: string;
    };
    labels?: Partial<typeof defaults>;
};
declare const defaults: {
    working: string;
    done: string;
    failed: string;
    unavailable: string;
    edited: string;
    already: string;
    conflict: string;
    refresh: string;
    folder: string;
    undo: string;
    retry: string;
    expand: string;
    collapse: string;
    table: string;
};
export declare function ProposalBlock({ parts, promotedTitle, folder, state, label, primary, secondary, onRetry, onRefresh, onUndo, status, link, labels: custom, }: ProposalBlockProps): React.JSX.Element;
export {};
