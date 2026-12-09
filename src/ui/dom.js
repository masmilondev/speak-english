/**
 * Creates an element. Text always goes in as text nodes, never as HTML.
 *
 * Props: `class` (string), `dataset` (object), `on<Event>` (listener), anything else is set as a
 * property when the element has it, otherwise as an attribute. `null`, `undefined` and `false`
 * values are skipped. Children may be nodes, strings, numbers, nested arrays, or falsy (skipped).
 */
export function h(tag, props = {}, ...children) {
  if (typeof tag !== 'string' || tag === '') {
    throw new TypeError('h(): tag must be a non-empty string');
  }
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    applyProp(node, key, value);
  }
  appendChildren(node, children);
  return node;
}

function applyProp(node, key, value) {
  if (value === null || value === undefined || value === false) {
    return;
  }
  if (key === 'class') {
    node.className = value;
  } else if (key === 'dataset') {
    Object.assign(node.dataset, value);
  } else if (key.startsWith('on') && typeof value === 'function') {
    node.addEventListener(key.slice(2).toLowerCase(), value);
  } else if (key in node && !key.startsWith('aria-')) {
    node[key] = value;
  } else {
    node.setAttribute(key, value === true ? '' : String(value));
  }
}

function appendChildren(node, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false || child === '') {
      continue;
    }
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** Formats a whole number with Bangla digits, for counts shown in the interface. */
export function bnNumber(value) {
  if (!Number.isFinite(value)) {
    throw new TypeError('bnNumber(): value must be a finite number');
  }
  return new Intl.NumberFormat('bn-BD', { useGrouping: false }).format(value);
}

/** Formats seconds as m:ss in Bangla digits, for timers and recording lengths. */
export function bnDuration(totalSeconds) {
  if (!Number.isFinite(totalSeconds)) {
    throw new TypeError('bnDuration(): totalSeconds must be a finite number');
  }
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = String(safeSeconds % 60).padStart(2, '0');
  const toBangla = (text) => text.replace(/\d/g, (digit) => bnNumber(Number(digit)));
  return `${toBangla(String(minutes))}:${toBangla(seconds)}`;
}
