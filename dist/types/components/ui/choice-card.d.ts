import * as React from "react";
export type ChoiceOption = {
    label: string;
    reason?: string;
};
export type ChoiceAction = {
    type: "choose";
    index: number;
} | {
    type: "other" | "sendBack";
    text: string;
} | {
    type: "accept" | "copy";
};
declare const defaults: {
    recommended: string;
    other: string;
    send: string;
    cancel: string;
    accept: string;
    sendBack: string;
    copy: string;
    invalid: string;
    submitting: string;
    settled: string;
    failed: string;
};
export type ChoiceCardProps = {
    question: string;
    state?: "asking" | "submitting" | "settled" | "failed";
    /** A hint, receipt or recovery instruction in the footer. */
    message?: string;
    labels?: Partial<typeof defaults>;
    /** Set the state to submitting while the action runs. The host also owns copying. */
    onAction: (action: ChoiceAction) => void;
} & ({
    variant?: "choice";
    /** Two to four options, in display order. */
    options: readonly ChoiceOption[];
    /** Zero-based position of the recommended option. */
    recommended: number;
    review?: never;
} | {
    variant: "review";
    review: string;
    options?: never;
    recommended?: never;
});
export declare function ChoiceCard({ question, variant, state, message, labels, options, recommended, review, onAction }: ChoiceCardProps): React.JSX.Element;
export {};
