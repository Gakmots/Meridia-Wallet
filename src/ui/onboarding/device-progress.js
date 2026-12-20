import { createComponent, memo, mergeProps, splitProps } from "../extension-messenger.js";
import { mergeClasses } from "../vendor/classes.js";
import { Progress } from "../vendor/overlay-primitives.js";

const DeviceProgress = props => {
  const [appearance, progressProps] = splitProps(props, ["class", "children"]);
  return createComponent(Progress, mergeProps({
    get class() {
      return mergeClasses("flex w-full flex-col gap-2", appearance.class);
    }
  }, progressProps, {
    get children() {
      return [memo(() => appearance.children), createComponent(Progress.Track, {
        class: "h-2 overflow-hidden rounded-full bg-zinc-800",
        get children() {
          return createComponent(Progress.Fill, {
            class: "bg-primary-200 h-full w-[--kb-progress-fill-width] transition-all duration-200 ease-linear"
          });
        }
      })];
    }
  }));
};

export { DeviceProgress };
