// The head over a chart: the main figure, the range menu and the trend. Both
// the column charts (Chart.tsx) and the flow chart (FlowChart.tsx) draw it, so
// the two keep one head. The figure is drawn large, the trend stands beside it
// with the basis in its tooltip, and the range menu is the kit's text dropdown.
// why: docs/components/tables-and-figures.md#chart
import { Dropdown } from './Dropdown';
import { Tooltip } from './Tooltip';

export type ChartTrend = { value: string; basis: string };
export type ChartRange = { value: string; label: string };

export type ChartHeadProps = {
  title: string;
  figure?: string;
  trend?: ChartTrend;
  ranges?: readonly ChartRange[];
  range?: string;
  onRangeChange?: (value: string) => void;
};

/** The head, or null when none of its three parts is given. */
export function ChartHead(props: ChartHeadProps) {
  const { title, figure, trend, ranges, range, onRangeChange } = props;
  const shownRange = ranges?.find((r) => r.value === range);
  const pickRange = ranges && ranges.length > 0 && (
    <Dropdown variant="select" triggerClass="ui-dropdown__trigger--text" ariaLabel={`${title}, range`}
      align="start" value={shownRange?.label} selectedValue={range}
      items={ranges.map((r) => ({ value: r.value, label: r.label }))}
      onSelect={(value) => onRangeChange?.(String(value))} />
  );
  if (!figure && !trend && !pickRange) return null;
  return (
    <div className="ui-chart__summary">
      {figure && <p className="ui-stat__value">{figure}</p>}
      {(pickRange || trend) && (
        <div className="ui-chart__range">
          {pickRange}
          {trend && <Tooltip text={trend.basis}><span className="ui-chart__trend">{trend.value}</span></Tooltip>}
        </div>
      )}
    </div>
  );
}
