import { TextArea } from './Field';

export const allowed = <>
  <TextArea label="Notes" />
  <TextArea ariaLabel="Message" placeholder="Message" />
</>;

export const refused = <>
  {/* @ts-expect-error -- a text area takes a label or an ariaLabel */}
  <TextArea placeholder="Message" />
  {/* @ts-expect-error -- a text area takes a label or an ariaLabel, never both */}
  <TextArea label="Notes" ariaLabel="Message" />
</>;
