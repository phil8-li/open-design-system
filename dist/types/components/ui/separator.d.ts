import * as React from "react";
import { Separator as SeparatorPrimitive } from "radix-ui";
declare function Separator({ className, orientation, decorative, weight, inset, ...props }: React.ComponentProps<typeof SeparatorPrimitive.Root> & {
    weight?: "hairline" | "thick";
    inset?: boolean;
}): React.JSX.Element;
export { Separator };
