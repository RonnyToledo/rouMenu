declare module "*.svg" {
  import type { FunctionComponent, SVGProps } from "react";

  const SVGComponent: FunctionComponent<SVGProps<SVGSVGElement>>;
  export default SVGComponent;
}
