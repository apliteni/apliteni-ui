import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { composeStories } from '@storybook/react';
import { SELECT_STORY, UPDATE_GLOBALS } from 'storybook/internal/core-events';
import preview from '../../.storybook/preview.js';
import * as preferences from '../../stories/apps/Preferences.stories';
import * as profile from '../../stories/apps/Profile.stories';
import * as accountWindow from './AccountWindow.stories';
import * as themeChoice from './ThemeChoice.stories';
import { PREFERENCES_STORY, PROFILE_STORY } from '../../stories/apps/_account-pages';
import { previewHref, wireStoryLinks } from '../../stories/lib/story-link.js';

const { Default: Preferences, NoConnections } = composeStories(preferences);
const { Default: Profile } = composeStories(profile);
const { Preferences: WindowPreferences } = composeStories(accountWindow);
const { Default: ThemeStory } = composeStories(themeChoice);
const root = document.documentElement;
// The browser asks for light, so a System choice that turns into Dark shows.
const media = window.matchMedia;
beforeEach(() => { window.matchMedia = ((query: string) => ({ matches: query.includes('light'), addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia; });
afterEach(() => { cleanup(); root.removeAttribute('data-theme-choice'); window.matchMedia = media; });

// The page that a link opens, drawn by the preview's own decorator with the globals that
// the frame then holds: the manager's dark, and what the click handed over.
const arrive = (globals: Record<string, string>) => {
  cleanup();
  const { Default } = composeStories(profile, { ...preview, initialGlobals: { theme: 'dark', ...globals } });
  render(<Default />);
  return [root.getAttribute('data-theme-choice'), root.getAttribute('data-theme')];
};
const handedOver = () => (frame.emitted.find((sent) => sent.type === UPDATE_GLOBALS)?.payload as { globals: Record<string, string> } | undefined)?.globals ?? {};

// The preview decorator wires the links once per frame, so this file wires its one
// document once. `framed` says whether a Storybook manager sits over the frame.
const frame = { framed: true, emitted: [] as { type: string; payload: unknown }[], assigned: '' };
const win = {
  document,
  location: { hash: '', assign: (url: string) => { frame.assigned = url; } },
  addEventListener: () => {},
  scrollTo: () => {},
  get parent() { return frame.framed ? { location: { hash: '' } } : win; },
};
wireStoryLinks({ win, channel: { emit: (type: string, payload: unknown) => frame.emitted.push({ type, payload }), on: () => {} } });

const follow = (label: string) => {
  frame.emitted = [];
  frame.assigned = '';
  fireEvent.click(screen.getByRole('button', { name: /^Signed in as/ }));
  fireEvent.click(screen.getByRole('menuitem', { name: label }));
};

// Reads the story markup and the link wiring in JSDOM. It lays nothing out, so the
// rows' wrap and the toast's place are measured in a browser and recorded in the pull
// request.
describe('account pages', () => {
  it('opens each page from the other through the account menu', () => {
    render(<Preferences />);
    follow('Profile');
    expect(frame.emitted.at(-1)).toEqual({ type: SELECT_STORY, payload: { storyId: PROFILE_STORY, scrollTo: undefined } });
    cleanup();
    render(<Profile />);
    // The owner's choice: Sign out is in the account menu only, not on the Profile page.
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
    follow('Preferences');
    expect(frame.emitted.at(-1)).toEqual({ type: SELECT_STORY, payload: { storyId: PREFERENCES_STORY, scrollTo: undefined } });
  });

  it('opens the other page in the theme that Preferences chose', () => {
    for (const [name, choice, theme] of [['Light', 'light', 'light'], ['System', 'auto', 'light']]) {
      render(<Preferences />);
      fireEvent.click(screen.getByRole('radio', { name }));
      follow('Profile');
      expect(arrive(handedOver())).toEqual([choice, theme]);
      cleanup();
    }
  });

  it('keeps the theme when a bare preview opens the other page', () => {
    frame.framed = false;
    try {
      for (const [choice, theme] of [['light', 'light'], ['auto', 'light']]) {
        root.setAttribute('data-theme-choice', choice);
        render(<Profile />);
        follow('Preferences');
        expect(frame.assigned).toBe(previewHref(PREFERENCES_STORY, '', `theme:${choice}`));
        expect(arrive({ theme: choice })).toEqual([choice, theme]);
        cleanup();
      }
    } finally { frame.framed = true; }
  });

  it('chooses the theme in one group of pictures, with no Save', () => {
    render(<Preferences />);
    const group = screen.getByRole('radiogroup', { name: 'Theme' });
    expect(group.closest('.ui-card')).toContainElement(screen.getByRole('heading', { name: 'Theme' }));
    expect(within(group).getAllByRole('radio').map((radio) => radio.closest('label')!.textContent)).toEqual(['System', 'Light', 'Dark']);
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  });

  // Each connection is a setting row, so no table and no scroll frame. A browser measured
  // the wrap between the two dates and the place of Revoke in the pull request.
  it('gives each connection a row with its access, its two dates and its Revoke', () => {
    render(<Preferences />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Connections' })).toBeNull();
    const row = screen.getByRole('button', { name: 'Revoke Research bot' }).closest('.ui-card__row')!;
    expect([...row.querySelectorAll('.lab, .hint, .hint > span')].map((el) => el.textContent))
      .toEqual(['Research bot', 'Read only', 'Connected 2 Sep 2026Used today', 'Connected 2 Sep 2026', 'Used today']);
    expect(screen.getAllByRole('button', { name: /^Revoke / })).toHaveLength(4);
  });

  it('moves the keyboard to the next Revoke and reports each revoke', async () => {
    render(<Preferences />);
    const revoke = async (app: string) => {
      fireEvent.click(screen.getByRole('button', { name: `Revoke ${app}` }));
      const dialog = await screen.findByRole('alertdialog');
      await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: 'Revoke access' })); });
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
      expect(await screen.findByText(`${app} revoked`)).toBeInTheDocument();
    };
    await revoke('Deck summariser');
    expect(screen.getByRole('button', { name: 'Revoke Spreadsheet sync' })).toHaveFocus();
    await revoke('Calendar bridge with a very long name for a narrow screen');
    expect(screen.getByRole('button', { name: 'Revoke Spreadsheet sync' })).toHaveFocus();
    await revoke('Spreadsheet sync');
    expect(screen.getByRole('button', { name: 'Revoke Research bot' })).toHaveFocus();
    await revoke('Research bot');
    expect(screen.getByRole('button', { name: 'Browse apps' })).toHaveFocus();
  });

  it('says how an app connects when none is connected, and offers the next step', () => {
    render(<NoConnections />);
    expect(screen.queryByRole('button', { name: /^Revoke / })).toBeNull();
    expect(screen.getByText('No apps connected')).toBeInTheDocument();
    expect(screen.getByText('Apps that you allow to use your account show here.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Browse apps' })).toBeInTheDocument();
  });
});

// #1009: one theme control in the three places. The ThemeChoice story draws it at the width
// of a settings column, and the account window has a Preferences section with it.
it('draws the same ThemeChoice on the page, in the account window and in its story', () => {
  const groups = () => screen.getAllByRole('radiogroup', { name: 'Theme' })
    .map((group) => within(group).getAllByRole('radio').map((radio) => radio.parentElement!.textContent));
  render(<Preferences />);
  const page = groups();
  expect(page).toEqual([['System', 'Light', 'Dark']]);
  cleanup();
  render(<WindowPreferences />);
  const dialog = screen.getByRole('dialog', { name: 'Account' });
  expect(within(dialog).getByRole('heading', { level: 2, name: 'Preferences' })).toBeTruthy();
  expect(within(dialog).getByRole('heading', { level: 3, name: 'Theme' })).toBeTruthy();
  expect(groups()).toEqual(page);
  cleanup();
  const { container } = render(<ThemeStory />);
  expect(groups()).toEqual(page);
  expect((container.querySelector('.ui-card')!.parentElement as HTMLElement).style.maxWidth).toBe('var(--measure)');
});
