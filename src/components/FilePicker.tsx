/** A button that lets the user choose files from their device. */
export function FilePicker({
  label,
  accept,
  multiple = false,
  disabled = false,
  onChoose,
}: {
  label: string
  accept: string
  multiple?: boolean
  disabled?: boolean
  onChoose: (files: File[]) => void
}) {
  return (
    <label
      className={`relative inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-4 font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${disabled ? 'opacity-60' : 'cursor-pointer hover:bg-canvas'}`}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])]
          // Clear the picker, or choosing the same file again would not count as a change.
          event.target.value = ''
          if (files.length > 0) onChoose(files)
        }}
        className="sr-only"
      />
      {label}
    </label>
  )
}
