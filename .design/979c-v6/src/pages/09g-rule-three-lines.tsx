import { RulePage } from '../rules';
import { FILED, mount, useVariant } from '../shared';
import { Charts } from '../totals';

function App() {
  useVariant();
  return <RulePage title="Compare up to three lines"
    current={{ text: 'Draw one line on a chart, or two when the reader compares them.',
      result: <><Charts title="Net change and money in" rows={FILED} selected={['Net change', 'Money in']} /><Charts title="Money out" rows={FILED} selected={['Money out']} /></> }}
    proposed={{ text: 'Draw up to three lines on a chart when the reader compares them. Name each line in the legend.',
      result: <Charts rows={FILED} selected={['Net change', 'Money in', 'Money out']} /> }} />;
}
mount(App);
