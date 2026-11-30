// The shape of a rule: AGENTS.md#the-guidelines-collection
import type { Meta, StoryObj } from '@storybook/react';
import { createContext, useContext, useState } from 'react';
import { GuidelinePage, Raw } from '../_guideline';
import { Segmented } from '../../react/src/Segmented';
// @ts-expect-error -- plain JS story modules, read by the Node gates as well
import { RULES, SPEC_CSS, TITLE } from './_file-drop.js';

// The drop rows are drawn as markup in _file-drop.js, from the kit's classes and
// glyphs alone: each state is a picture of the row, which no live picker holds
// still. So the specimens are those pictures, and only the page around them and the
// switch above the on-drag pair are React.
type Html = (state?: { over?: boolean }) => string;
type HtmlRule = { id: string; doHtml?: Html; dontHtml?: Html };

// The on-drag pair has two states, a file over the target and no file, and one switch
// above the pair sets both pictures. why: #877, rev_410ee3d67d2b/d13
const Over = createContext<[boolean, (over: boolean) => void]>([true, () => {}]);
const DropState = () => {
  const [over, setOver] = useContext(Over);
  return <Segmented label="Drop state" value={over ? 'over' : 'none'} onChange={value => setOver(value === 'over')}
    options={[{ value: 'over', label: 'File over target' }, { value: 'none', label: 'No file' }]} />;
};
const Picture = ({ html }: { html: Html }) => <Raw block html={html({ over: useContext(Over)[0] })} />;

const specimens = (RULES as HtmlRule[]).map(({ id, doHtml, dontHtml }) => ({
  id,
  do: doHtml && (() => <Picture html={doHtml} />),
  dont: dontHtml && (() => <Picture html={dontHtml} />),
  ...(id === 'on-drag' ? { above: () => <DropState /> } : {}),
}));

const Page = () => {
  const over = useState(true);
  return <Over.Provider value={over}>
    <GuidelinePage content={{ title: TITLE, rules: RULES }} specimens={specimens} css={SPEC_CSS} />
  </Over.Provider>;
};

const meta: Meta = { title: 'Guidelines/File drop', parameters: { layout: 'fullscreen' } };
export default meta;

export const FileDrop: StoryObj = {
  name: 'File drop',
  render: () => <Page />,
};
