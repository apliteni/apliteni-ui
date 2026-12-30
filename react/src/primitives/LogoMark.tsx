import { avatarInitials } from '@apliteni/apliteni-ui';
import { Photo } from './Avatar';

export function LogoMark({ name, src }: { name: string; src?: string }) {
  return (
    <span className="ui-avatar ui-avatar--logo" data-letters={avatarInitials(name.trim().split(/\s+/)[0])} aria-hidden="true">
      <Photo src={src} />
    </span>
  );
}
