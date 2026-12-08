import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { PhotoUpload } from './PhotoUpload';
import { clampView, cropRect } from './PhotoCrop';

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

// JSDOM lays nothing out, so Save keeps the chosen file here. The crop square is
// proven on cropRect below; the drawn pixels are a browser's question.
it('sends the chosen file once on Save', async () => {
  const changed = vi.fn();
  render(<PhotoUpload onChange={changed} />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [photo] } });
  fireEvent.click(screen.getByRole('button', { name: 'Save photo' }));
  expect(await screen.findByRole('button', { name: 'Clear photo' })).toBeInTheDocument();
  expect(changed).toHaveBeenCalledTimes(1);
  expect(changed).toHaveBeenCalledWith(photo);
});

it('moves the photo with the arrow keys on the crop stage', () => {
  render(<PhotoUpload />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [photo] } });
  const stage = screen.getByRole('group', { name: 'Photo position' });
  fireEvent.keyDown(stage, { key: 'ArrowLeft' });
  fireEvent.keyDown(stage, { key: 'ArrowUp' });
  expect(stage.querySelector('img')!.style.transform).toBe('translate(-10px, -10px) scale(1)');
});

describe('the crop square', () => {
  // A 600 by 450 stage over a 1200 by 900 photo: the cover fit is 0.5, the circle's radius 168.75.
  const box = { width: 600, height: 450, nw: 1200, nh: 900 };
  it('is the circle at the centre at rest', () => {
    expect(cropRect({ zoom: 1, x: 0, y: 0 }, box)).toEqual({ x: 262.5, y: 112.5, size: 675 });
  });
  it('shrinks with the zoom and follows a move', () => {
    expect(cropRect({ zoom: 2, x: 50, y: 0 }, box)).toEqual({ x: 381.25, y: 281.25, size: 337.5 });
  });
  it('stops a move where the photo edge meets the circle', () => {
    expect(clampView({ zoom: 1, x: 999, y: -999 }, box)).toEqual({ zoom: 1, x: 131.25, y: -56.25 });
  });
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
