/* The type half of "a trigger shows only its value" (#899), and of "a panel head holds one
 * or two actions" (#970). The project in
 * tsconfig.types.json compiles this file, so a `label` prop that comes back leaves an
 * unused @ts-expect-error, and scripts/react-types.test.js fails on it.
 * Limits: it checks the published types, not what renders. */
import { Dropdown } from './Dropdown';

const items = [{ label: 'One', value: '1' }];
const act = { label: 'Mark all read', onClick: () => {} };

export const allowed = <>
  <Dropdown ariaLabel="Owner" items={items} />
  <Dropdown sections={[{ label: 'Team', items }]} />
  <Dropdown ariaLabel="Notifications" items={items} head={{ title: 'Notifications', actions: [act, act] }} />
</>;

export const refused = <>
  {/* @ts-expect-error -- a trigger has no name prefix: use a Field label or ariaLabel */}
  <Dropdown label="Owner" items={items} />
  {/* @ts-expect-error -- a panel head holds at most two actions */}
  <Dropdown ariaLabel="Notifications" items={items} head={{ title: 'Notifications', actions: [act, act, act] }} />
</>;
