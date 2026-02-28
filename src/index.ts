import { ExtensionContext } from "@foxglove/extension";
import { initSlamToolboxPanel } from "./SlamToolboxPanel";

export function activate(extensionContext: ExtensionContext): void {
  extensionContext.registerPanel({
    name: "SLAM Toolbox",
    initPanel: initSlamToolboxPanel,
  });
}
