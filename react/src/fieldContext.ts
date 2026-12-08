import { createContext } from 'react';

// What a control that is not a form element needs from the Field around it: the id the
// Field gave its control, the id of its label and the label's words. A button takes the
// field's id, so the label's `for` points at it, and composes its name from the label and
// its own value. A panel that leaves the field, such as a date sheet, names itself with the words.
export const FieldContext = createContext<{ id: string; labelId: string; label: string } | null>(null);
