import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Props = {
  label: string;
  hint?: string;
  error?: string;
  multiline?: boolean;
} & InputHTMLAttributes<HTMLInputElement> & TextareaHTMLAttributes<HTMLTextAreaElement>;

const box =
  "mt-1.5 block w-full rounded-md border bg-white px-3 py-2.5 text-base sm:text-sm " +
  "focus:outline-2 focus:outline-offset-1 focus:outline-ink";

// The one text input: label, optional hint, error message below.
export default function Field({ label, hint, error, multiline, className = "", ...props }: Props) {
  const id = useId();
  const note = error || hint ? `${id}-note` : undefined;
  const cls = `${box} ${error ? "border-changed" : "border-line"} ${multiline ? "font-mono" : ""}`;
  const shared = { id, "aria-invalid": !!error || undefined, "aria-describedby": note, className: cls };

  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {multiline ? <textarea rows={4} {...props} {...shared} /> : <input {...props} {...shared} />}
      {note && (
        <p id={note} className={`mt-1.5 text-sm text-pretty ${error ? "text-changed" : "text-ink/70"}`}>{error || hint}</p>
      )}
    </div>
  );
}
