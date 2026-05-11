interface Props {
  onImport: (filePath: string) => Promise<void> | void;
}

type ImportableFile = File & { path?: string };

export function getSelectedImportPath(file?: ImportableFile | null): string | null {
  return typeof file?.path === 'string' && file.path.length > 0 ? file.path : null;
}

export async function handleImportSelection(
  file: ImportableFile | null | undefined,
  onImport: Props['onImport']
): Promise<boolean> {
  const selectedPath = getSelectedImportPath(file);
  if (!selectedPath) {
    return false;
  }

  await onImport(selectedPath);
  return true;
}

export function ImportPanel({ onImport }: Props) {
  return (
    <div
      style={{
        padding: '20px',
        background: '#11192c',
        borderRadius: '8px',
        border: '1px dashed #334155',
        color: '#cbd5e1',
      }}
    >
      <div style={{ fontSize: '14px', marginBottom: '8px', color: '#f8fafc', fontWeight: 600 }}>
        Import document
      </div>
      <div style={{ fontSize: '12px', lineHeight: 1.6 }}>
        Choose a local Markdown or text file to copy into the knowledge base data directory.
      </div>
      <input
        type="file"
        accept=".txt,.md"
        onChange={event => {
          void handleImportSelection(event.target.files?.[0] as ImportableFile | undefined, onImport);
          event.target.value = '';
        }}
        style={{ marginTop: '14px', width: '100%' }}
      />
    </div>
  );
}
