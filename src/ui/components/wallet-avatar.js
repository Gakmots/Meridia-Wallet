import { insert } from "../runtime/dom-slots.js";
import { setAttribute, spread } from "../runtime/dom-properties.js";
import { createComponent, createMemo, createRenderEffect, mergeProps, Show } from "../runtime/solid-reactivity.js";
import { mergeClasses } from "../vendor/classes.js";

const avatarSize = 36;
const walletColors = ["#184663", "#7ADBE7", "#087B97", "#B3F0FA"];
function shape(tag, attributes = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function avatarHash(name) {
  let hash = 0;
  for (let index = 0; index < name.length; index++) {
    hash = ((hash << 5) - hash + name.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
}

function decimalDigit(value, position) {
  return Math.floor(value / Math.pow(10, position) % 10);
}

function isEvenDigit(value, position) {
  return decimalDigit(value, position) % 2 === 0;
}

function signedRemainder(value, divisor, signPosition) {
  const remainder = value % divisor;
  return signPosition && isEvenDigit(value, signPosition) ? -remainder : remainder;
}

function contrastColor(color) {
  const hex = color.startsWith("#") ? color.slice(1) : color;
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 >= 128 ? "#000000" : "#FFFFFF";
}

function avatarFeatures(hash, colors) {
  const bodyColor = colors[hash % colors.length];
  const offsetX = signedRemainder(hash, 10, 1);
  const offsetY = signedRemainder(hash, 10, 2);
  const bodyX = offsetX < 5 ? offsetX + avatarSize / 9 : offsetX;
  const bodyY = offsetY < 5 ? offsetY + avatarSize / 9 : offsetY;
  return {
    bodyColor,
    faceColor: contrastColor(bodyColor),
    backgroundColor: colors[(hash + 13) % colors.length],
    bodyX,
    bodyY,
    bodyRotation: signedRemainder(hash, 360),
    bodyScale: 1 + signedRemainder(hash, avatarSize / 12) / 10,
    hasCurvedMouth: isEvenDigit(hash, 2),
    hasRoundBody: isEvenDigit(hash, 1),
    eyeSpread: signedRemainder(hash, 5),
    mouthOffset: signedRemainder(hash, 3),
    faceRotation: signedRemainder(hash, 10, 3),
    faceX: bodyX > avatarSize / 6 ? bodyX / 2 : signedRemainder(hash, 8, 1),
    faceY: bodyY > avatarSize / 6 ? bodyY / 2 : signedRemainder(hash, 7, 2)
  };
}

function translateAndRotate(x, y, rotation) {
  const center = avatarSize / 2;
  return `translate(${x} ${y}) rotate(${rotation} ${center} ${center})`;
}

function renderMouth(features, curved) {
  const mouth = shape("path", curved ? { fill: "none", "stroke-linecap": "round" } : {});
  createRenderEffect(() => {
    const { mouthOffset, faceColor } = features();
    const position = 19 + mouthOffset;
    setAttribute(mouth, "d", curved ? `M15 ${position}c2 1 4 1 6 0` : `M13,${position} a1,0.75 0 0,0 10,0`);
    setAttribute(mouth, curved ? "stroke" : "fill", faceColor);
  });
  return mouth;
}

function FaceAvatar(props) {
  const hash = createMemo(() => avatarHash(props.name));
  const features = createMemo(() => avatarFeatures(hash(), props.colors));
  const image = shape("svg", { fill: "none", role: "img" });
  const mask = shape("mask", { maskUnits: "userSpaceOnUse", x: 0, y: 0 });
  const maskShape = shape("rect", { fill: "#fff" });
  const subject = shape("g");
  const background = shape("rect");
  const body = shape("rect");
  const face = shape("g");
  const eye = { y: 14, width: 1.5, height: 2, rx: 1, stroke: "none" };
  const leftEye = shape("rect", eye);
  const rightEye = shape("rect", eye);
  mask.append(maskShape);
  face.append(leftEye, rightEye);
  subject.append(background, body, face);
  image.append(mask, subject);

  setAttribute(image, "viewBox", `0 0 ${avatarSize} ${avatarSize}`);
  spread(image, mergeProps({
    get width() { return props.size; },
    get height() { return props.size; }
  }, props), true, true);
  insert(image, createComponent(Show, {
    get when() { return props.title; },
    get children() {
      const title = shape("title");
      insert(title, () => props.name);
      return title;
    }
  }), mask);
  for (const element of [mask, maskShape, background, body]) {
    setAttribute(element, "width", avatarSize);
    setAttribute(element, "height", avatarSize);
  }
  insert(face, createComponent(Show, {
    get when() { return features().hasCurvedMouth; },
    get fallback() { return renderMouth(features, false); },
    get children() { return renderMouth(features, true); }
  }), leftEye);
  createRenderEffect(() => {
    const appearance = features();
    const maskId = `mask${hash()}`;
    setAttribute(mask, "id", maskId);
    setAttribute(maskShape, "rx", props.square ? undefined : avatarSize * 2);
    setAttribute(subject, "mask", `url(#${maskId})`);
    setAttribute(background, "fill", appearance.backgroundColor);
    setAttribute(body, "transform", `${translateAndRotate(appearance.bodyX, appearance.bodyY, appearance.bodyRotation)} scale(${appearance.bodyScale})`);
    setAttribute(body, "fill", appearance.bodyColor);
    setAttribute(body, "rx", appearance.hasRoundBody ? avatarSize : avatarSize / 6);
    setAttribute(face, "transform", translateAndRotate(appearance.faceX, appearance.faceY, appearance.faceRotation));
    setAttribute(leftEye, "x", 14 - appearance.eyeSpread);
    setAttribute(leftEye, "fill", appearance.faceColor);
    setAttribute(rightEye, "x", 20 + appearance.eyeSpread);
    setAttribute(rightEye, "fill", appearance.faceColor);
  });
  return image;
}

export function Avatar(props) {
  return createComponent(FaceAvatar, {
    get name() { return props.id; },
    colors: walletColors,
    get class() { return mergeClasses("size-8", props.class); }
  });
}
