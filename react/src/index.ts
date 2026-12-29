// A sheet imported from src/styles/ is re-emitted after the kit's own copy in the consumer's
// document, where it outranks it — #551, which is why input.css is imported nowhere under
// react/src. These three are kept because order cannot change what they decide: every
// declaration is behind a media query and wins by `!important` or at no specificity at all.
// They serve the consumer who takes only this stylesheet, as Tooltip's tooltip.css does.
// From the entry rather than motion.css because both icon gates read each sheet under
// src/styles/ alone and refuse an @import inside one. Adding another means measuring it:
// stories/react-bundle-cascade.test.js allows a re-emitted sheet only while it moves nothing.
// why: docs/foundations.md#motion
// why: docs/foundations.md#a-field-is-16px-on-a-touch-screen
// why: docs/components.md#load-both-stylesheets
import '../../src/styles/reduced-motion.css';
import '../../src/styles/field-zoom.css';
import '../../src/styles/tap-zone.css';

export { Icon } from './primitives/Icon';
export { Checkbox, CheckList } from './Checkbox';
export type { CheckboxProps, CheckListProps } from './Checkbox';
export { Switch } from './Switch';
export type { SwitchProps } from './Switch';
export { RangeSlider } from './RangeSlider';
export type { RangeSliderProps } from './RangeSlider';
export { Button } from './primitives/Button';
export type { ButtonProps, NativeButtonProps, ButtonLinkProps } from './primitives/Button';
export { Badge } from './primitives/Badge';
export { Avatar } from './primitives/Avatar';
export type { AvatarProps } from './primitives/Avatar';
export { Pill } from './primitives/Pill';
export type { PillProps } from './primitives/Pill';
export { StatusDot } from './primitives/StatusDot';
export type { StatusDotProps } from './primitives/StatusDot';
export { Card, CardSection } from './primitives/Card';
export type { CardProps, CardSectionProps } from './primitives/Card';
export { ChoiceCard, ChoiceCards } from './ChoiceCard';
export type { ChoiceCardProps, ChoiceCardsProps, ChoiceCardAction, ChoiceCardBlocked } from './ChoiceCard';
export { RowCard, RowCardList } from './RowCard';
export type { RowCardProps, RowCardListProps } from './RowCard';
export { Callout } from './primitives/Callout';
export type { CalloutProps, CalloutVariant } from './primitives/Callout';
export { StatBand } from './primitives/StatBand';
export type { StatBandProps, StatFigure, StatDelta, StatTone, StatVariant, StatMeter, StatMeterTone } from './primitives/StatBand';
export { Confirm } from './Confirm';
export type { ConfirmProps } from './Confirm';
export { Modal } from './Modal';
export type { ModalProps } from './Modal';
export { AccountWindow } from './AccountWindow';
export type { AccountWindowProps, AccountSection, AccountReader } from './AccountWindow';
export { Drawer } from './Drawer';
export type { DrawerProps } from './Drawer';
export { CommandPalette } from './CommandPalette';
export type { CommandPaletteProps, CommandGroup, CommandItem } from './CommandPalette';
export { DataTable, sortTableRows } from './DataTable';
export type { Column, DataTableProps, TableSort } from './DataTable';
export type { TableGroup } from './data-table/Body';
export { Pagination } from './Pagination';
export type { PaginationProps } from './Pagination';
export { LoadMore } from './LoadMore';
export type { LoadMoreProps } from './LoadMore';
// The page-size scale is the kit's, not this workspace's: taken from the vanilla
// component so no call site writes either number.
//
// Imported and re-declared rather than re-exported. `export … from` is copied
// straight through into the emitted index.d.ts, and the package's "." export is
// a bare "./src/index.js" with no `types` condition — so a consumer reading the
// published types was sent to a module they cannot resolve (TS7016 with
// skipLibCheck off, `any` with it on). The declaration that ships now names
// only itself. `readonly`, because the scale is the kit's answer and not an
// array a call site may push a fourth step onto.
// why: docs/components/tables-and-figures.md#pagination
import { PAGE_SIZES as KIT_PAGE_SIZES, DEFAULT_PAGE_SIZE as KIT_DEFAULT_PAGE_SIZE } from '@apliteni/apliteni-ui';

export const PAGE_SIZES: readonly number[] = KIT_PAGE_SIZES;
export const DEFAULT_PAGE_SIZE: number = KIT_DEFAULT_PAGE_SIZE;
export { Skeleton, SkeletonTable, BusyRegion, Denied } from './Loading';
export type { SkeletonProps, SkeletonTableProps, BusyRegionProps, DeniedProps } from './Loading';
export { DatePicker } from './DatePicker';
export type {
  DatePickerProps, DatePickerMode, DatePickerRange, DatePickerPreset,
} from './DatePicker';
export { Dropdown } from './Dropdown';
export { ProposedValue } from './ProposedValue';
export type { ProposedValueProps } from './ProposedValue';
export type {
  DropdownProps, DropdownItem, DropdownEntry, DropdownSection, DropdownSeparator,
  DropdownBadge, DropdownRowProps, DropdownSearch, DropdownAvatar,
  DropdownError, DropdownHead, DropdownHeadAction, DropdownRowAction,
} from './Dropdown';
export { Coachmark } from './Coachmark';
export type { CoachmarkProps, CoachmarkLink } from './Coachmark';
export { Tile, TileGrid } from './Tile';
export type { TileProps, TileGridProps } from './Tile';
export { AssistantDock, AssistantTools } from './AssistantDock';
export type { AssistantDockProps, AssistantToolsProps, AssistantTurn, AssistantStep, AssistantConversation } from './AssistantDock';
export { BackLink } from './BackLink';
export type { BackLinkProps, BackLinkOwnProps } from './BackLink';

export * from './TableValues';
export * from './Segmented';
export * from './FilterBar';
export { SelectionBar } from './SelectionBar';
export type { SelectionBarProps, SelectionBarAction } from './SelectionBar';
export { KeyValueList, DrawerSection } from './KeyValueList';
export type { KeyValueRow, KeyValueSetting, KeyValuePart, SaveStatus, KeyValueListProps, DrawerSectionProps } from './KeyValueList';
export { Snippet } from './Snippet';
export type { SnippetProps } from './Snippet';
export { Tabs } from './Tabs';
export type { TabsProps, TabItem } from './Tabs';
export { Timeline } from './Timeline';
export type { TimelineProps, TimelineEvent, TimelineEventKind } from './Timeline';
export { TimelineDays } from './TimelineDays';
export type { TimelineDaysProps, TimelineDay, TimelineDayRange } from './TimelineDays';
export { StepForm } from './StepForm';
export type { StepFormProps, StepFormStep, StepFormResult } from './StepForm';
export { Wizard, WizardCheck, WizardFinalAction, WizardActions } from './Wizard';
export type { WizardProps, WizardStep, WizardStepState, WizardFinal, WizardCheckGroup } from './Wizard';
export { Field, TextField, TextArea, SelectField, FileField } from './Field';
export { FileDrop } from './FileDrop';
export type { FileDropProps, FileDropFile, FileDropStatus, FileDropKind } from './FileDrop';
export { restoreFile } from './fileChecks';
export type { RestoredFiles } from './fileChecks';
export type { FieldProps, FieldControlProps, TextFieldProps, TextAreaProps, SelectFieldProps, FileFieldProps } from './Field';
export { FieldError } from './FieldError';
export type { FieldErrorProps } from './FieldError';
export { SearchField } from './SearchField';
export { CopyButton } from './FieldAction';
export type { CopyButtonProps } from './FieldAction';
export type { SearchFieldProps } from './SearchField';
export { QuerySearch } from './QuerySearch';
export type { QuerySearchProps } from './QuerySearch';
export { parseQuery, readQuery, matchQuery, findQueryKey, QueryError } from './query';
export type { QueryKey, QueryValue, QueryNode, QueryTerm, QueryState } from './query';
export { MovableCard, CardSlot } from './MovableCard';
export type { MovableCardProps } from './MovableCard';
export { Toast, useToast } from './Toast';
export type { ToastNotice, ToastProps } from './Toast';
export { Popover } from './Popover';
export type { PopoverProps, PopoverHandle, PopoverHeadProps, PopoverHeadAction, PopoverRowProps } from './Popover';


export { AppShell } from './AppShell';
export type { AppShellProps, AppShellSection, AppShellLink, AppShellGroup, AppShellBookmark, AppShellBookmarks } from './AppShell';
export { AuthShell } from './AuthShell';
export type { AuthShellProps } from './AuthShell';
export { ThreeColumnPage } from './ThreeColumnPage';
export type { ThreeColumnPageProps, ThreeColumn, ThreeColumnDepth, ThreeColumnMenu } from './ThreeColumnPage';
export { SplitLayout } from './SplitLayout';
export type { SplitLayoutProps, SplitLayoutPreview, SplitLayoutPreviewState, SplitLayoutZoom } from './SplitLayout';
export { Footer } from './Footer';
export type { FooterProps, FooterLink, FooterColumn, FooterSocial } from './Footer';
export { EmptyState } from './EmptyState';
export type { EmptyStateProps, EmptyStateVariant } from './EmptyState';

export { ThemeToggle, THEME_INIT_SCRIPT } from './ThemeToggle';
export type { ThemeToggleProps } from './ThemeToggle';
export { ThemeChoice } from './ThemeChoice';
export type { ThemeChoiceProps } from './ThemeChoice';
export { Tooltip } from './Tooltip';
export type { TooltipProps } from './Tooltip';
export { Success, SuccessCheck } from './Success';
export type { SuccessProps, SuccessCheckProps, SuccessCountdown } from './Success';

export { Chart } from './Chart';
export type {
  ChartProps, ChartTone, ChartPeriod, ChartEstimate, ChartSeries, ChartBridgeStep, ChartBridgeTones, ChartLookSeries,
} from './Chart';
export type { ChartFlow, ChartFlowOrder } from './chart-flow';
export type {
  ChartLineLook, ChartAreaLook, ChartStackedLook, ChartDonutLook, ChartMonthsLook, ChartSlice,
} from './chart-looks';

export { SidebarNav } from './SidebarNav';
export type { SidebarNavProps, SidebarNavItem, SidebarNavLeaf, SidebarNavRow, SidebarNavSection, SidebarNavGroup, SidebarNavBlock, SidebarNavSections, SidebarNavBadge, SidebarNavStatus, SidebarNavBookmark } from './SidebarNav';
export { TopBar, ViewSwitch, VersionSwitcher, AccountMenu } from './TopBar';
export type { TopBarProps, ViewSwitchProps, ViewSwitchItem, VersionSwitcherProps, Version, AccountMenuProps } from './TopBar';
export { NavTabs } from './NavTabs';
export type { NavTabsProps, NavTabItem, NavTabBadge } from './NavTabs';
export { KitWordsProvider } from './KitWords';
export type { KitWords } from './KitWords';
