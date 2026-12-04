import { forwardRef, type HTMLAttributes } from 'react';

export type StatusDotProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  live?: boolean;
};

export const StatusDot = forwardRef<HTMLSpanElement, StatusDotProps>(function StatusDot({
  live = false, className, ...rest
}, ref) {
  const labelled = Boolean(rest['aria-label']?.trim() || rest['aria-labelledby']?.trim());
  const classes = ['ui-dot', live && 'is-live', className].filter(Boolean).join(' ');
  return <span role={labelled ? 'img' : undefined} aria-hidden={labelled ? undefined : true}
    {...rest} ref={ref} className={classes} />;
});

/** The mark after a new item's word. `false` keeps its room after the user opens the item. #979 */
export function NewDot({ isNew }: { isNew?: boolean }) {
  if (isNew === undefined) return null;
  return <>{isNew && <span className="ui-sr">, new</span>}<span className={`ui-dot ui-dot--new${isNew ? '' : ' is-seen'}`} aria-hidden="true" /></>;
}
