'use client';
import { useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({ name, src, size = 'md' }: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <span className={`ui-avatar ui-avatar--${size}`} title={name} aria-label={name}>
      {src && !imgError ? (
        <img src={src} alt={name} onError={() => setImgError(true)} />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}

export function AvatarGroup({ children }: { children: ReactNode }) {
  return <div className="ui-avatar-group">{children}</div>;
}

export interface TagProps {
  label: string;
  onRemove?: () => void;
}

export function Tag({ label, onRemove }: TagProps) {
  return (
    <span className="ui-tag">
      <span>{label}</span>
      {onRemove && (
        <button
          type="button"
          className="ui-tag__remove"
          aria-label={`Remove ${label}`}
          onClick={onRemove}
        >
          <X size={12} />
        </button>
      )}
    </span>
  );
}
