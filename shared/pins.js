// A picture PIN is four pictures in order, e.g. "mango-fish-kite-mango".
export const PIN_PICTURES = ['mango', 'fish', 'kite', 'drum', 'leaf', 'lamp', 'cow', 'boat', 'sun', 'pot', 'bell', 'bird'];
export const PIN_LENGTH = 4;
export const isPin = (v) =>
  typeof v === 'string' && v.split('-').length === PIN_LENGTH && v.split('-').every((p) => PIN_PICTURES.includes(p));
