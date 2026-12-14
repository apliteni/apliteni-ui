import { useId } from 'react';
import { Card } from '../../../react/src/primitives/Card';
import { KeyValueList } from '../../../react/src/KeyValueList';
import { mount } from './shell';
import { denseRow, factsOf, Sent, useTeam } from './team';
import { RowWizard, type RowLayout } from './wizard';

function Flow({ layout, state }: { layout: RowLayout; state: string }) {
  const blockedId = useId();
  const { team, open, steps, foot } = useTeam(state, blockedId);
  const check = team.sent
    ? <Sent team={team} />
    : <KeyValueList rows={factsOf(team).map(fact => denseRow(team, fact))} />;
  return <Card title="Set up the team">
    <RowWizard label="Team setup steps" layout={layout} steps={steps(check)} open={team.open} onOpen={open} foot={foot()} />
  </Card>;
}

mount({
  title: 'Team',
  pathname: '/team',
  layouts: [
    { value: 'a', label: 'A. Marks on a line' },
    { value: 'b', label: 'B. Plates in a row' },
    { value: 'c', label: 'C. Underlined cells' },
  ],
  states: [
    { value: 'limits', label: 'Step 2 open' },
    { value: 'start', label: 'No member yet' },
    { value: 'blocked', label: 'Step 2 blocked' },
    { value: 'ready', label: 'Last step' },
    { value: 'sent', label: 'Invites sent' },
  ],
  render: (layout, state) => <Flow layout={layout as RowLayout} state={state} />,
});
