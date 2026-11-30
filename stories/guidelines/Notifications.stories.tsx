// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { ConfirmPicture, GuidelinePage, NoticePicture } from '../_guideline';
import { NotificationsBell } from '../../react/src/showcases/Notifications';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { loadGuideline } from './_markdown.js';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { SPEC_CSS } from './_notifications.js';

const content = await loadGuideline('notifications.md', new URL('../../guidelines/notifications.md', import.meta.url));

// The bell is the showcase's own, with its panel and rows, so the guideline and the showcase
// show one pattern. Mark all read, its Undo, a row and Retry work. why: #877, rev_410ee3d67d2b/d17
const Bell = () => <div className="gl-stage gl-stage--menu"><NotificationsBell /></div>;

const Notice = (props: Parameters<typeof NoticePicture>[0]) => <div className="gl-stage"><NoticePicture {...props} /></div>;

const specimens = [
  { id: 'bell-toast-callout',
    do: () => <Bell />,
    dont: () => <Notice tone="danger" title="Payout run PR-204 failed" text="The bank refused 2 transfers." /> },
  { id: 'read-state',
    do: () => <Notice tone="success" title="3 notifications marked read" action="Undo" />,
    dont: () => <div className="gl-stage gl-stage--confirm"><ConfirmPicture title="Mark all notifications read?"
      cancelLabel="Keep unread" confirmLabel="Mark all read" /></div> },
  // The same panel twice: the failed load with Retry, against the empty state it must not borrow.
  { id: 'failed-load',
    do: () => <div className="gl-stage gl-stage--menu"><NotificationsBell initialLoad="error" pinned /></div>,
    dont: () => <div className="gl-stage gl-stage--menu"><NotificationsBell initialLoad="empty" pinned /></div> },
];

const meta: Meta = { title: 'Guidelines/Notifications', parameters: { layout: 'fullscreen' } };
export default meta;

export const Notifications: StoryObj = {
  name: 'Notifications',
  render: () => <GuidelinePage content={content} specimens={specimens} css={SPEC_CSS} />,
};
