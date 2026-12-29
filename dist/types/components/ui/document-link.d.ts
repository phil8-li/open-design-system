import * as React from "react";
export type LinkedDocument = {
    href: string;
    title: string;
    archived?: boolean;
};
export type DocumentLinkProps = {
    documents: readonly LinkedDocument[];
    header?: boolean;
    fallback?: React.ReactNode;
    onOpen?: (document: LinkedDocument) => void;
    labels?: {
        untitled?: string;
        archived?: string;
        menu?: string;
        more?: (count: number) => string;
    };
};
export declare function DocumentLink({ documents, header, fallback, onOpen, labels }: DocumentLinkProps): string | number | bigint | boolean | React.JSX.Element | Iterable<React.ReactNode> | Promise<string | number | bigint | boolean | React.ReactPortal | React.ReactElement<unknown, string | React.JSXElementConstructor<any>> | Iterable<React.ReactNode> | null | undefined> | null;
