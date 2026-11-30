'use client';
import { useId, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { useMosaicLocale } from './core/i18n';

export interface UploadedFileItem {
  id: string;
  file: File;
  progress: number;
  error?: string;
}

export interface FileDropzoneProps {
  label: string;
  accept?: string;
  maxSizeBytes?: number;
  maxFiles?: number;
  multiple?: boolean;
  files: readonly UploadedFileItem[];
  onFilesAdded: (files: File[]) => void;
  onRemoveFile: (id: string) => void;
  className?: string;
  style?: CSSProperties;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true;
  const rules = accept
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;

  const fileName = file.name.toLowerCase();
  const mime = file.type.toLowerCase();

  return rules.some((rule) => {
    if (rule.startsWith('.')) return fileName.endsWith(rule);
    if (rule.endsWith('/*')) return mime.startsWith(rule.slice(0, -1));
    return mime === rule;
  });
}

export function FileDropzone({
  label,
  accept,
  maxSizeBytes = 10 * 1024 * 1024,
  maxFiles,
  multiple = true,
  files = [],
  onFilesAdded,
  onRemoveFile,
  className = '',
  style,
}: FileDropzoneProps) {
  const { messages } = useMosaicLocale();
  const [dragging, setDragging] = useState(false);
  const [rejection, setRejection] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();

  const validateAndEmit = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const accepted: File[] = [];
    let rejectedMsg: string | null = null;
    const existingKeys = new Set(files.map((f) => `${f.file.name}:${f.file.size}`));

    for (const file of Array.from(list)) {
      if (!matchesAccept(file, accept)) {
        rejectedMsg = `${file.name} does not match accepted types (${accept}).`;
        continue;
      }
      if (file.size > maxSizeBytes) {
        rejectedMsg = `${file.name} exceeds the ${formatBytes(maxSizeBytes)} size limit.`;
        continue;
      }
      if (existingKeys.has(`${file.name}:${file.size}`)) {
        rejectedMsg = `${file.name} has already been added.`;
        continue;
      }
      if (maxFiles !== undefined && files.length + accepted.length >= maxFiles) {
        rejectedMsg = `Maximum of ${maxFiles} files allowed.`;
        break;
      }
      existingKeys.add(`${file.name}:${file.size}`);
      accepted.push(file);
    }

    setRejection(rejectedMsg);
    if (accepted.length > 0) {
      onFilesAdded(multiple ? accepted : [accepted[0]]);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    validateAndEmit(e.dataTransfer.files);
  };

  return (
    <div className={`ui-field ${className}`.trim()} style={style}>
      <label htmlFor={inputId} className="ui-field__label">
        {label}
      </label>
      <div
        role="button"
        tabIndex={0}
        className={`ui-dropzone ${dragging ? 'ui-dropzone--active' : ''}`.trim()}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          style={{ display: 'none' }}
          onChange={(e) => {
            validateAndEmit(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="ui-dropzone__icon">
          <Upload size={20} aria-hidden="true" />
        </div>
        <div className="ui-dropzone__title">{messages.dropFilesPrompt}</div>
        <div className="ui-dropzone__hint tabular-nums">
          {accept ? `Supported: ${accept}` : 'Any file type'} up to {formatBytes(maxSizeBytes)}
        </div>
      </div>

      {rejection && (
        <span role="alert" className="ui-field__error">
          {rejection}
        </span>
      )}

      {files.length > 0 && (
        <div className="ui-file-list">
          {files.map((item) => (
            <div key={item.id} className="ui-file-item">
              <FileText size={16} aria-hidden="true" style={{ color: 'var(--accent-text)', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="ui-file-item__top">
                  <span className="ui-file-item__name">{item.file.name}</span>
                  <span className="ui-file-item__size tabular-nums">
                    {formatBytes(item.file.size)}
                  </span>
                </div>
                <div className="ui-progress__track" style={{ height: 5, marginTop: 6 }}>
                  <div className="ui-progress__fill" style={{ width: `${item.progress}%` }} />
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${item.file.name}`}
                className="ui-field__clear"
                onClick={() => onRemoveFile(item.id)}
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
