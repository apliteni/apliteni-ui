import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { AccountMenu, AccountWindow, AppShell, BusyRegion, Button, CommandPalette, CopyButton, DataTable, DatePicker, Denied, Drawer, FileDrop, FileField, Footer, KeyValueList, KitWordsProvider, Modal, Pagination, Snippet, TextField, ThemeChoice, ThemeToggle, type KitWords } from './index';

afterEach(cleanup);

const many = (count: number, one: string, few: string, other: string) => {
  const ten = count % 10, hundred = count % 100;
  if (ten === 1 && hundred !== 11) return one;
  return ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14) ? few : other;
};

const russian: KitWords = {
  signedInAs: (name, email) => `Вы вошли как ${name}, ${email}`,
  signOut: 'Выйти',
  account: 'Аккаунт',
  theme: 'Тема',
  themeAuto: 'Авто',
  themeLight: 'Светлая',
  themeDark: 'Тёмная',
  themeSystem: 'Системная',
  themeSwitch: (current, next) => `Тема: ${current}. Включить: ${next}.`,
  themeShown: (current) => `Тема: ${current}`,
  backFrom: (label) => `Назад из раздела ${label}`,
  collapseSidebar: 'Свернуть панель',
  expandSidebar: 'Развернуть панель',
  sidebar: 'Боковая панель',
  sections: 'Разделы',
  menu: 'Меню',
  menuSections: 'Разделы меню',
  close: 'Закрыть',
  search: 'Найти или выполнить команду…',
  commandPalette: 'Палитра команд',
  paletteResults: (label) => `${label}: результаты`,
  noMatches: 'Ничего не найдено',
  resultCount: (count) => (count === 0 ? 'Нет результатов' : `${count} ${many(count, 'результат', 'результата', 'результатов')}`),
  hintMove: 'выбрать',
  hintRun: 'выполнить',
  hintClose: 'закрыть',
  table: 'Таблица',
  noRows: 'Нет строк',
  loadingRows: 'Загрузка строк…',
  selectAllRows: 'Выбрать все строки на странице',
  selectRow: (name) => `Выбрать ${name}`,
  holdHint: 'Удерживайте для подтверждения',
  holdHelp: 'Удерживайте или нажмите дважды.',
  fieldAction: (verb, label) => `${{ show: 'Показать', hide: 'Скрыть', clear: 'Очистить', copy: 'Копировать' }[verb]}: ${label}`,
  copied: 'Скопировано',
  copyFailed: 'Не удалось скопировать',
  copyCode: 'Копировать код',
  edit: 'Изменить',
  add: 'Добавить',
  factTitle: (verb, label) => `${verb === 'edit' ? 'Изменить' : 'Добавить'}: ${label}`,
  change: 'Сменить',
  update: 'Обновить',
  cancel: 'Отмена',
  saving: 'Сохранение…',
  saved: 'Сохранено',
  notSaved: 'Ошибка: не сохранено.',
  hidden: 'Скрыто',
  about: (label) => `О поле ${label}`,
  requestChange: 'Запросить изменение',
  requestTitle: (label) => `Запрос на изменение: ${label}`,
  newValue: (label) => `Новое значение: ${label}`,
  sendRequest: 'Отправить запрос',
  fileCount: (count, limit, uploading) => `Файлов: ${count}${limit === undefined ? '' : ` из ${limit}`}${uploading ? `, загружается: ${uploading}` : ''}`,
  removeAll: 'Удалить все',
  remove: 'Удалить',
  retry: 'Повторить',
  uploading: 'Загрузка',
  uploadFailed: 'Не удалось загрузить',
  uploadProgress: (status, percent, size) => `${status} ${percent}%${size ? ` из ${size}` : ''}`,
  dragFile: 'Перетащите файл сюда',
  dragFiles: 'Перетащите файлы сюда',
  orFile: 'или',
  orFiles: 'или вставьте картинку, или',
  dropFile: 'Отпустите, чтобы заменить',
  dropFiles: 'Отпустите, чтобы добавить',
  chooseFile: 'Выбрать файл',
  chooseFiles: 'Выбрать файлы',
  replace: 'Заменить',
  keepFiles: 'Оставить файлы',
  limitReached: 'Достигнут предел',
  removeToAdd: 'Удалите файл, чтобы добавить другой.',
  fileRefused: (name, fault) => `${name}: ${{ type: 'этот тип не принимается', size: 'больше предела', duplicate: 'уже в списке' }[fault]}.`,
  filesOverLimit: (names, limit) => `Не добавлены: ${names.join(', ')}. Предел: ${limit}.`,
  uploadCancelled: (name) => `Загрузка ${name} отменена.`,
  fileReplaced: (next, old) => `${next} заменяет ${old}.`,
  removeAllTitle: (count) => `Удалить файлы (${count})?`,
  removeAllBody: (uploading) => `${uploading ? `Загрузки остановятся: ${uploading}. ` : ''}Это нельзя отменить.`,
  selectMonth: 'Выберите месяц',
  selectPeriod: 'Выберите период',
  selectDate: 'Выберите дату',
  selectDates: 'Выберите даты',
  dateFrom: (date) => `С ${date}`,
  dateUntil: (date) => `До ${date}`,
  previousYear: (year) => `Прошлый год, ${year}`,
  nextYear: (year) => `Следующий год, ${year}`,
  previousMonth: (month) => `Прошлый месяц, ${month}`,
  nextMonth: (month) => `Следующий месяц, ${month}`,
  periodShortcuts: 'Быстрый выбор периода',
  today: 'сегодня',
  thisMonth: 'этот месяц',
  selected: 'выбрано',
  rangeStart: 'начало периода',
  rangeEnd: 'конец периода',
  inRange: 'в периоде',
  footer: 'Подвал',
  legal: 'Правовая информация',
  loading: 'Загрузка…',
  loaded: 'Загружено',
  noAccess: 'Нет доступа',
  needs: 'Нужно',
  pagination: 'Страницы',
  firstPage: 'Первая страница',
  previousPage: 'Предыдущая страница',
  nextPage: 'Следующая страница',
  pagerFirst: 'Первая',
  pagerPrev: 'Назад',
  pagerNext: 'Вперёд',
  pagerLast: 'Последняя',
  pageNumber: (page) => `Страница ${page}`,
  pageOfPages: (page, last) => `страница ${page} из ${last}`,
  rowCount: (count, shown) => `${shown} ${many(count, 'строка', 'строки', 'строк')}`,
  rowRange: (from, to, total) => (from === to ? `${from} из ${total}` : `${from}–${to} из ${total}`),
  jumpPage: 'Страница',
  jumpOf: (last) => `из ${last}`,
  rowsPerPage: 'Строк',
  on: 'Вкл.',
  assistant: 'Ассистент',
  askAssistant: 'Спросить ассистента',
  openPage: 'Открыть страницу',
  collapse: 'Свернуть',
  history: 'История',
  searchConversations: 'Найти разговор',
  newChat: 'Новый разговор',
  startWithQuestion: 'Начните с вопроса',
  youAsked: 'Ваш вопрос: ',
  stepState: (state) => ({ done: ', готово', now: ', выполняется', next: ', не начато' })[state],
  stepPosition: (step, count) => `Шаг ${step} из ${count}`,
  stepsCompleted: 'Завершённые шаги',
  stepsComplete: (done, count) => `Завершено шагов: ${done} из ${count}`,
  stepDone: 'Готово',
  stepBlocked: 'Заблокирован',
  stepIsBlocked: (name, reason) => `Шаг «${name}» заблокирован. ${reason}`,
  back: 'Назад',
  continue: 'Продолжить',
  message: 'Сообщение',
  send: 'Отправить',
  stop: 'Остановить',
};

const account = { name: 'Анна Ли', email: 'анна@почта.рф' };
const sections = [{ href: '/', label: 'Задачи', icon: 'home' }, { href: '/done', label: 'Готово', icon: 'check' }];
const inRussian = (ui: ReactNode) => render(<KitWordsProvider words={russian}>{ui}</KitWordsProvider>);

const english = () => {
  const named = [...document.body.querySelectorAll('*')].flatMap((el) =>
    ['aria-label', 'title', 'placeholder'].map((name) => el.getAttribute(name) ?? ''));
  const shown = [...document.body.querySelectorAll('*')].filter((el) => !el.closest('kbd') && !el.closest('svg'))
    .flatMap((el) => [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent ?? ''));
  return [...named, ...shown].filter((text) => /[A-Za-z]{2,}/.test(text));
};

it('draws the topbar shell, its account menu, its Theme submenu, the menu drawer and the palette in Russian', () => {
  inRussian(<AppShell sections={sections} pathname="/" title="Задачи" word="Продукт" account={account} onSignOut={() => {}} />);
  fireEvent.click(screen.getAllByRole('button', { name: 'Вы вошли как Анна Ли, анна@почта.рф' })[0]);
  fireEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: /^Тема/ }));
  expect(screen.getByRole('menu', { name: 'Тема' })).toHaveTextContent('АвтоСветлаяТёмная');
  fireEvent.click(screen.getByRole('button', { name: 'Меню' }));
  fireEvent.click(screen.getByRole('button', { name: /^Найти или выполнить команду…/ }));
  expect(screen.getByRole('combobox', { name: 'Палитра команд' })).toHaveAttribute('placeholder', 'Найти или выполнить команду…');
  expect(screen.getByRole('status')).toHaveTextContent('2 результата');
  expect(english()).toEqual([]);
});

it('draws the rail shell and the shell with one section, its theme toggle and its bar menu in Russian', () => {
  inRussian(<AppShell layout="rail" sections={sections} pathname="/" title="Задачи" word="Продукт" account={account} onSignOut={() => {}} />);
  expect(screen.getByRole('button', { name: 'Свернуть панель' })).toBeInTheDocument();
  cleanup();
  inRussian(<AppShell sections={sections.slice(0, 1)} pathname="/" title="Задачи" word="Продукт" account={account} onSignOut={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Вы вошли как Анна Ли, анна@почта.рф' }));
  expect(screen.getByRole('menuitem', { name: 'Выйти' })).toBeInTheDocument();
  expect(english()).toEqual([]);
});

it('counts the palette rows with the plural forms of the given language', () => {
  const items = Array.from({ length: 21 }, (_, i) => ({ id: `${i}`, label: `Команда ${i + 1}` }));
  const { rerender } = inRussian(<CommandPalette open onClose={() => {}} groups={[{ items }]} />);
  expect(screen.getByRole('status')).toHaveTextContent('21 результат');
  for (const [count, words] of [[5, '5 результатов'], [1, '1 результат'], [0, 'Нет результатов']] as const) {
    rerender(<KitWordsProvider words={russian}><CommandPalette open onClose={() => {}} groups={[{ items: items.slice(0, count) }]} /></KitWordsProvider>);
    expect(screen.getByRole('status')).toHaveTextContent(words);
  }
  expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
  expect(english()).toEqual([]);
});

it('draws Modal, AccountWindow, Drawer, DataTable, Button hold, ThemeToggle and the top bar account menu in Russian', () => {
  inRussian(<>
    <ThemeToggle labelled />
    <AccountMenu name="Анна Ли" email="анна@почта.рф" items={[{ label: 'Профиль', value: 'profile' }]} defaultOpen />
    <Button hold onConfirm={() => {}}>Удалить</Button>
    <DataTable columns={[{ key: 'name', label: 'Имя' }]} rows={[]} loading stickyHeader selectable={false} />
    <DataTable columns={[{ key: 'name', label: 'Имя' }]} rows={[{ name: 'Счёт' }]} selected={new Set()} onToggle={() => {}} onTogglePage={() => {}} />
    <Modal open title="Окно" onClose={() => {}}>Текст</Modal>
    <AccountWindow open onClose={() => {}} reader={account} sections={[{ id: 'me', label: 'Профиль', content: 'Данные' }]} />
    <Drawer open title="Панель" onClose={() => {}}>Текст</Drawer>
  </>);
  expect(screen.getByText('Загрузка строк…')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Таблица' })).toBeInTheDocument();
  expect(screen.getByRole('checkbox', { name: 'Выбрать Счёт' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Удалить' })).toHaveAccessibleDescription('Удерживайте или нажмите дважды.');
  expect(screen.getByRole('dialog', { name: 'Аккаунт' })).toBeInTheDocument();
  expect(english()).toEqual([]);
});

it('keeps a prop over the provider words, and English for a key that the provider leaves out', () => {
  inRussian(<>
    <AppShell sections={sections} pathname="/" title="Задачи" account={account} onSignOut={() => {}} searchLabel="Поиск" />
    <DataTable columns={[{ key: 'name', label: 'Имя' }]} rows={[]} empty="Пусто" scrollLabel="Счета" stickyHeader selectable={false} />
    <Drawer open title="Панель" onClose={() => {}} closeLabel="Скрыть">Текст</Drawer>
    <AccountWindow open onClose={() => {}} reader={account} label="Профиль" sections={[{ id: 'me', label: 'Данные', content: 'Данные' }]} />
  </>);
  expect(screen.getByText('Поиск')).toBeInTheDocument();
  expect(screen.getByText('Пусто')).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Счета' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Скрыть' })).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Профиль' })).toBeInTheDocument();
  cleanup();
  inRussian(<CommandPalette open onClose={() => {}} groups={[]} placeholder="Команда" label="Команды" empty="Пусто" />);
  expect(screen.getByRole('combobox', { name: 'Команды' })).toHaveAttribute('placeholder', 'Команда');
  expect(screen.getByRole('listbox', { name: 'Команды: результаты' })).toBeInTheDocument();
  expect(screen.getByText('Пусто')).toBeInTheDocument();
  cleanup();
  render(<KitWordsProvider words={{ close: 'Закрыть' }}><Modal open title="Окно" onClose={() => {}}>Текст</Modal><Button hold onConfirm={() => {}}>Удалить</Button></KitWordsProvider>);
  expect(screen.getByRole('button', { name: 'Закрыть' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Удалить' })).toHaveAccessibleDescription('Hold to confirm, or press twice.');
});

it('draws Field, FileField, FileDrop, CopyButton, Snippet, DatePicker, Footer, BusyRegion, Denied and setting rows in Russian', () => {
  inRussian(<>
    <TextField label="Пароль" action="reveal" />
    <TextField label="Имя" action="clear" defaultValue="Анна" />
    <TextField label="Ключ" action="copy" />
    <CopyButton value="1" label="Номер" />
    <FileField label="Файлы" limit={5} onRemove={() => {}} onRetry={() => {}} onRemoveAll={() => {}} files={[
      { name: 'отчёт.док', size: '2 МБ', status: 'uploading', progress: 40 },
      { name: 'счёт.док', status: 'error', retryable: true }]} />
    <FileField label="Документ" compact />
    <FileDrop limit={3} onRemove={() => {}} onReplace={() => {}} onRemoveAll={() => {}} files={[
      { name: 'акт.пдф', status: 'done' }, { name: 'чек.пдф', status: 'uploading' }, { name: 'смета.пдф', status: 'done' }]} />
    <FileField label="Документы" />
    <Snippet label="Команда" code="эхо" />
    <DatePicker mode="day-range" locale="ru" today="2026-03-10" defaultOpen defaultRange={{ start: '2026-03-02', end: null }}
      presets={[{ label: 'Март', range: { start: '2026-03-01', end: '2026-03-31' } }]} />
    <DatePicker mode="month" locale="ru" today="2026-03" defaultOpen />
    <Footer word="Продукт" legal="© Компания" legalLinks={[{ label: 'Условия', href: '/' }]} brand={false} columns={[{ title: 'Раздел', links: [{ label: 'Помощь', href: '/' }] }]} />
    <BusyRegion busy>Данные</BusyRegion>
    <Denied need="админ" />
    <KeyValueList form="settings" rows={[
      { label: 'Название', value: 'Норд', locked: 'Только поддержка.', onRequest: () => {} },
      { label: 'Пароль', mask: '••••', onEdit: () => {}, status: 'failed', onRetry: () => {} },
      { label: 'Телефон', value: '', onSave: () => {} },
      { label: 'Сайт', value: 'норд.рф', onSave: () => {} },
    ]} />
  </>);
  expect(screen.getByRole('button', { name: 'Показать: Пароль' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Очистить: Имя' })).toBeInTheDocument();
  expect(screen.getByText('Файлов: 2 из 5, загружается: 1')).toBeInTheDocument();
  expect(screen.getByText('Загрузка 40% из 2 МБ')).toBeInTheDocument();
  expect(screen.getByText('Достигнут предел')).toBeInTheDocument();
  expect(screen.getAllByRole('button', { name: 'Заменить' })).toHaveLength(2);
  fireEvent.click(screen.getAllByRole('button', { name: 'Удалить все' })[1]);
  expect(screen.getByRole('alertdialog', { name: 'Удалить файлы (3)?' })).toHaveAccessibleDescription('Загрузки остановятся: 1. Это нельзя отменить.');
  fireEvent.click(screen.getByRole('button', { name: 'Оставить файлы' }));
  expect(screen.getByRole('button', { name: /^Прошлый месяц, / })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /^С / })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'О поле Название' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Сменить Пароль' })).toBeInTheDocument();
  expect(screen.getByText('Ошибка: не сохранено.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Добавить Телефон' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Изменить Сайт' }));
  expect(screen.getByRole('dialog', { name: 'Изменить: Сайт' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Обновить' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
  fireEvent.click(screen.getByRole('button', { name: 'Запросить изменение Название' }));
  expect(screen.getByRole('dialog', { name: 'Запрос на изменение: Название' })).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Новое значение: Название' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Отправить запрос' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Отмена' })).toBeInTheDocument();
  expect(english()).toEqual([]);
});

it('keeps an empty DataTable row empty when empty is null', () => {
  render(<DataTable columns={[{ key: 'name', label: 'Name' }]} rows={[]} empty={null} selectable={false} />);
  expect(screen.getAllByRole('cell')[0]).toBeEmptyDOMElement();
});

it('draws Pagination and ThemeChoice in Russian, and keeps their props over the provider', () => {
  inRussian(<>
    <Pagination total={21} page={2} pageSize={10} />
    <Pagination variant="numbered" total={95} page={5} pageSize={10} pageSizes={[10, 25]} />
    <Pagination variant="jump" total={95} page={5} pageSize={10} />
    <Pagination total={null} page={3} hasMore />
    <ThemeChoice />
  </>);
  expect(screen.getByText('21 строка')).toBeInTheDocument();
  expect(screen.getByText(', страница 2 из 3')).toBeInTheDocument();
  expect(screen.getAllByText('41–50 из 95')).toHaveLength(2);
  expect(screen.getByText('Страница 3')).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'Системная' })).toBeInTheDocument();
  expect(english()).toEqual([]);
  cleanup();
  inRussian(<><Pagination total={5} pageSize={2} label="Счета" totalLabel={['счёт', 'счета']} /><ThemeChoice label="Вид" /></>);
  expect(screen.getByRole('navigation', { name: 'Счета' })).toHaveTextContent('5 счета');
  expect(screen.getByRole('radiogroup', { name: 'Вид' })).toBeInTheDocument();
});
