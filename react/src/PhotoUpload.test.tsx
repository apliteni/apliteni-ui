import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { PhotoUpload } from './PhotoUpload';

const sheet = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'PhotoUpload.css'), 'utf8');
const photo = new File(['demo'], 'portrait.png', { type: 'image/png' });

it('shows Upload on focus for an empty photo', () => {
  render(<PhotoUpload />);
  const control = screen.getByRole('button', { name: 'Upload photo' });
  control.focus();
  expect(screen.getByText('Upload')).toBeInTheDocument();
});

it('keeps the empty avatar the one button with touch, with no badge', () => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('coarse'), media: query, addEventListener() {}, removeEventListener() {} }));
  const { container } = render(<PhotoUpload />);
  expect(screen.getAllByRole('button')).toHaveLength(1);
  expect(container.querySelector('.rx-photo-upload__badge')).toBeNull();
  vi.unstubAllGlobals();
});

it('removes a saved photo at once', () => {
  const changed = vi.fn();
  render(<PhotoUpload src="/demo-person.png" onChange={changed} />);
  fireEvent.click(screen.getByRole('button', { name: 'Clear photo' }));
  expect(changed).toHaveBeenCalledWith(null);
  expect(screen.getByRole('button', { name: 'Upload photo' })).toBeInTheDocument();
});

it('offers Retry only for an upload failure', () => {
  const { rerender } = render(<PhotoUpload state="failed" />);
  expect(screen.getByRole('button', { name: 'Upload failed. Retry.' })).toBeInTheDocument();
  rerender(<PhotoUpload state="wrong-type" />);
  expect(screen.queryByRole('button', { name: 'Upload failed. Retry.' })).toBeNull();
  expect(screen.getByText('The file is not a PNG, JPG or WebP image. Choose another photo.')).toBeInTheDocument();
  rerender(<PhotoUpload state="wrong-type" fileName="notes.pdf" />);
  expect(screen.getByText('notes.pdf is not a PNG, JPG or WebP image. Choose another photo.')).toBeInTheDocument();
});

it('names the chosen file in the wrong-type message', () => {
  render(<PhotoUpload />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [new File(['demo'], 'tax-return.pdf', { type: 'application/pdf' })] } });
  expect(screen.getByRole('alert')).toHaveTextContent('tax-return.pdf is not a PNG, JPG or WebP image. Choose another photo.');
});

it('refuses a file above the size limit without Retry', () => {
  render(<PhotoUpload maxBytes={1} />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [photo] } });
  expect(screen.getByText('portrait.png is larger than 1 B. Choose another photo.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Upload failed. Retry.' })).toBeNull();
});

it('opens the crop dialog for an accepted file and keeps Cancel ghost', () => {
  render(<PhotoUpload />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [photo] } });
  expect(screen.getByRole('dialog', { name: 'Crop photo' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cancel' })).toHaveClass('ui-btn--ghost');
});

it('sends nothing on Cancel and keeps the saved photo', () => {
  const changed = vi.fn();
  render(<PhotoUpload src="/demo-person.png" onChange={changed} />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [photo] } });
  expect(screen.getByRole('dialog', { name: 'Crop photo' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(changed).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Clear photo' })).toBeInTheDocument();
});

it('sends the chosen file once on Save', () => {
  const changed = vi.fn();
  render(<PhotoUpload onChange={changed} />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [photo] } });
  fireEvent.click(screen.getByRole('button', { name: 'Save photo' }));
  expect(changed).toHaveBeenCalledTimes(1);
  expect(changed).toHaveBeenCalledWith(photo);
  expect(screen.getByRole('button', { name: 'Clear photo' })).toBeInTheDocument();
});

it('zooms the crop by keyboard', () => {
  render(<PhotoUpload />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [photo] } });
  const slider = screen.getByRole('slider');
  expect(slider).toHaveValue('1');
  fireEvent.keyDown(slider, { key: 'ArrowRight' });
  expect(slider).toHaveValue('1.1');
  fireEvent.keyDown(slider, { key: 'ArrowLeft' });
  expect(slider).toHaveValue('1');
});

it('reports the upload progress it is given, and no value without it', () => {
  const { rerender } = render(<PhotoUpload state="uploading" src="/demo-person.png" />);
  const bar = screen.getByRole('progressbar', { name: 'Uploading photo' });
  expect(bar).not.toHaveAttribute('aria-valuenow');
  rerender(<PhotoUpload state="uploading" src="/demo-person.png" progress={70} />);
  expect(bar).toHaveAttribute('aria-valuenow', '70');
  expect(bar).toHaveAttribute('aria-valuemin', '0');
  expect(bar).toHaveAttribute('aria-valuemax', '100');
});

it('gives the label the field label rule and no type values of its own', () => {
  render(<PhotoUpload />);
  expect(screen.getByText('Photo')).toHaveClass('ui-field__label');
  const labelRules = sheet.split('}').filter(rule => /label/.test(rule.split('{')[0] ?? ''));
  for (const rule of labelRules) expect(rule).not.toMatch(/font|color|line-height/);
});

it('opens the Clear photo tap layer to the 44px floor on all sides', () => {
  const rule = sheet.match(/\.rx-photo-upload__slot > \.ui-btn \{[^}]*\}/)?.[0] ?? '';
  expect(rule).toMatch(/--tap-clear-x: var\(--tap-gap-bordered, 22px\)/);
  expect(rule).toMatch(/--tap-clear-y: var\(--tap-gap-bordered, 22px\)/);
});
