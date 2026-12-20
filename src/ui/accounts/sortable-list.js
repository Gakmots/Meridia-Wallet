import { className, use } from "../runtime/dom-properties.js";
import { insert } from "../runtime/dom-slots.js";
import { For, createComponent, createMemo, createRenderEffect, createSignal, onCleanup } from "../runtime/solid-reactivity.js";
import { isEqual } from "../vendor/collection-utils.js";
import { closestCenter, DragDropProvider, DragDropSensors, SortableProvider, useDragDropContext } from "../vendor/sortable.js";

const autoScrollThreshold = 48;
const maxScrollSpeed = 1080;
const scrollTransformerId = "dragAutoScroll";

function scrollSpeed(pointer, top, bottom) {
  const nearTop = top + autoScrollThreshold - pointer;
  const nearBottom = pointer - bottom + autoScrollThreshold;
  const distance = Math.min(Math.max(nearTop, nearBottom), autoScrollThreshold);
  return distance > 0 ? Math.sign(nearBottom - nearTop) * maxScrollSpeed * distance / autoScrollThreshold : 0;
}

function findScrollContainer(node) {
  for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(ancestor).overflowY) && ancestor.scrollHeight > ancestor.clientHeight) return ancestor;
  }
  return document.scrollingElement;
}

function AutoScroll(props) {
  const [state, { addTransformer, removeTransformer, onDragStart, onDragEnd }] = useDragDropContext();
  let stopScrolling = () => {};

  onDragStart(({ draggable }) => {
    const container = findScrollContainer(draggable.node);
    const isDocument = container === document.scrollingElement;
    const initialScrollTop = container.scrollTop;
    const maxScrollTop = container.scrollHeight - container.clientHeight;
    const [offset, setOffset] = createSignal(0);
    let previousTime;
    let remainder = 0;
    let frame = requestAnimationFrame(function scroll(time) {
      const elapsed = Math.min(time - (previousTime ?? time), 50);
      previousTime = time;
      const { top, bottom } = isDocument ? { top: 0, bottom: innerHeight } : container.getBoundingClientRect();
      const pointer = state.active.sensor.coordinates.current.y;
      const speed = scrollSpeed(pointer, top + (props.insetTop ?? 0), bottom - (props.insetBottom ?? 0));
      if (speed) {
        const desired = container.scrollTop + remainder + speed * elapsed / 1000;
        const clamped = Math.min(Math.max(desired, 0), maxScrollTop);
        container.scrollTop = clamped;
        remainder = clamped === desired ? desired - container.scrollTop : 0;
      } else {
        remainder = 0;
      }
      setOffset(container.scrollTop - initialScrollTop);
      frame = requestAnimationFrame(scroll);
    });

    addTransformer("draggables", draggable.id, {
      id: scrollTransformerId, order: 1, callback: ({ x, y }) => ({ x, y: y + offset() }),
    });
    stopScrolling = () => {
      stopScrolling = () => {};
      cancelAnimationFrame(frame);
      removeTransformer("draggables", draggable.id, scrollTransformerId);
    };
  });
  onDragEnd(() => stopScrolling());
  onCleanup(() => stopScrolling());
  return null;
}

function DropAnimation() {
  const [, { onDragStart, onDragMove, onDragEnd }] = useDragDropContext();
  let draggedTop = 0;
  let frame = 0;
  let animation;

  function cancelAnimation() {
    cancelAnimationFrame(frame);
    animation?.cancel();
  }

  onDragStart(cancelAnimation);
  onDragMove(({ draggable }) => { draggedTop = draggable.node.getBoundingClientRect().top; });
  onDragEnd(({ draggable }) => {
    frame = requestAnimationFrame(() => {
      const offset = draggedTop - draggable.node.getBoundingClientRect().top;
      animation = draggable.node.animate([
        { transform: `translateY(${offset}px)`, zIndex: 1 },
        { transform: "none", zIndex: 1 },
      ], { duration: 150, easing: "ease-out" });
    });
  });
  onCleanup(cancelAnimation);
  return null;
}

export function SortableList(props) {
  const [pendingOrder, setPendingOrder] = createSignal();
  const items = createMemo(previous => {
    const sortedAddresses = pendingOrder();
    const previousByAddress = new Map(previous.map(item => [item.address, item]));
    const current = props.items.map(item => {
      const prior = previousByAddress.get(item.address);
      return prior && isEqual(prior, item) ? prior : item;
    });
    if (!sortedAddresses) return current;

    const positions = new Map(sortedAddresses.map((address, index) => [address, index]));
    const position = item => positions.get(item.address) ?? sortedAddresses.length;
    return current.toSorted((first, second) => position(first) - position(second));
  }, []);
  const addresses = createMemo(() => items().map(item => item.address), undefined, { equals: isEqual });

  async function saveOrder(order) {
    try {
      await props.save(order);
    } catch (error) {
      console.error("Failed to save the sort order", error);
    } finally {
      if (pendingOrder() === order) setPendingOrder(undefined);
    }
  }

  function reorder({ draggable, droppable }) {
    if (!draggable || !droppable) return;
    const order = addresses();
    const from = order.indexOf(draggable.id.toString());
    const to = order.indexOf(droppable.id.toString());
    if (from === -1 || to === -1 || from === to) return;
    const next = order.slice();
    const [address] = next.splice(from, 1);
    next.splice(to, 0, address);
    setPendingOrder(next);
    saveOrder(next);
  }

  return createComponent(DragDropProvider, {
    get onDragStart() { return props.onDragStart; },
    onDragEnd: reorder,
    collisionDetector: closestCenter,
    get children() {
      return [
        createComponent(DragDropSensors, {}),
        createComponent(AutoScroll, {
          get insetTop() { return props.insetTop; },
          get insetBottom() { return props.insetBottom; },
        }),
        createComponent(DropAnimation, {}),
        createComponent(SortableProvider, {
          get ids() { return addresses(); },
          get children() {
            const list = document.createElement("div");
            use(node => props.ref?.(node), list);
            insert(list, createComponent(For, {
              get each() { return items(); },
              get children() { return props.children; },
            }));
            createRenderEffect(() => className(list, props.class));
            return list;
          },
        }),
      ];
    },
  });
}
