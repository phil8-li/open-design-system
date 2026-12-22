import * as React from "react";
type Field = HTMLInputElement | HTMLTextAreaElement;
export type MobileTextFieldProps = {
    id?: string;
    name?: string;
    label: string;
    hideLabel?: boolean;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    multiline?: boolean;
    rows?: number;
    autoComplete?: string;
    inputMode?: React.HTMLAttributes<Field>["inputMode"];
    disabled?: boolean;
    readOnly?: boolean;
    required?: boolean;
    clearable?: boolean;
    clearLabel?: string;
    hint?: string;
    error?: string;
    status?: string;
    onValueChange?: (value: string) => void;
    /** Enter in a single-line field; Ctrl/Command+Enter in a multi-line field. */
    onSubmit?: (value: string) => void;
    inputRef?: React.RefObject<Field | null>;
};
export declare function MobileTextField({ id, label, hideLabel, value, defaultValue, multiline, rows, clearable, clearLabel, hint, error, status, onValueChange, onSubmit, inputRef, ...props }: MobileTextFieldProps): React.JSX.Element;
export {};
