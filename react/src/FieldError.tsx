import { esc, icon } from '@apliteni/apliteni-ui';

export type FieldErrorProps = {
  id: string;
  error: string;
};

export function FieldError({ id, error }: FieldErrorProps) {
  return <div id={id} className="ui-field__error" role="alert"
    dangerouslySetInnerHTML={{ __html: icon('alert') + esc(error) }} />;
}
