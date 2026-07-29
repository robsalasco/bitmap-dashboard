/**
 * Minimal JSX factory producing the React-element shape satori expects.
 * Function components are resolved here so satori only ever sees plain
 * `{ type, props }` nodes.
 */
export const h = (type, props, ...children) => {
  const config = { ...(props || {}) };

  if (children.length) {
    config.children = children.length === 1 ? children[0] : children;
  }

  if (typeof type === 'function') {
    return type(config);
  }

  return { type, props: config };
};

export const Fragment = ({ children }) => children;
