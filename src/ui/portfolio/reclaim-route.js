import { createComponent, Match, Switch } from "../runtime/solid-reactivity.js";
import { ReclaimProvider, useReclaim } from "./reclaim-context.js";
import { ReclaimReview } from "./reclaim-review-screen.js";
import { ReclaimSelection } from "./reclaim-selection-screen.js";
import { reclaimViews } from "./reclaim-selection.js";

const TokenReclaimScreen = () => createComponent(ReclaimProvider, {
    get children() {
      return createComponent(ReclaimContent, {});
    }
  });

const ReclaimContent = () => {
    const {
      view
    } = useReclaim();
    return createComponent(Switch, {
      get children() {
        return [createComponent(Match, {
          get when() {
            return view() === reclaimViews.SELECT;
          },
          get children() {
            return createComponent(ReclaimSelection, {});
          }
        }), createComponent(Match, {
          get when() {
            return view() === reclaimViews.REVIEW;
          },
          get children() {
            return createComponent(ReclaimReview, {});
          }
        })];
      }
    });
  };

export { TokenReclaimScreen };
