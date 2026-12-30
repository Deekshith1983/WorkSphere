import { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";

import { apiClient } from "../../services/apiClient";

export interface AuthenticatedImageProps {
  url: string;
  alt: string;
  className?: string;
  onClick?: () => void;
}

function toApiPath(url: string): string {
  return url.startsWith("/api/v1/") ? url.slice("/api/v1".length) : url;
}

export function AuthenticatedImage({
  url,
  alt,
  className,
  onClick,
}: AuthenticatedImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let created: string | null = null;

    apiClient
      .get<Blob>(toApiPath(url), { responseType: "blob" })
      .then((res) => {
        if (!active) return;
        created = URL.createObjectURL(res.data);
        setObjectUrl(created);
        setFailed(false);
      })
      .catch(() => {
        if (!active) return;
        setFailed(true);
      });

    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [url]);

  if (failed) {
    return (
      <div
        className={className}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "var(--color-surface-muted)",
          color: "var(--color-text-secondary)",
        }}
      >
        <ImageOff size={18} aria-hidden="true" />
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div
        className={className}
        style={{ backgroundColor: "var(--color-surface-muted)" }}
      />
    );
  }

  return (
    <img
      src={objectUrl}
      alt={alt}
      className={className}
      onClick={onClick}
      style={onClick ? { cursor: "pointer" } : undefined}
    />
  );
}
