import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { PhotoUpload } from './PhotoUpload';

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
  expect(screen.getByText('notes.pdf is not a PNG, JPG or WebP image. Choose another photo.')).toBeInTheDocument();
});

it('refuses a file above the size limit without Retry', () => {
  render(<PhotoUpload maxBytes={1} />);
  const picker = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(picker, { target: { files: [photo] } });
  expect(screen.getByText('holiday-raw.png is larger than 10 MB. Choose another photo.')).toBeInTheDocument();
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
