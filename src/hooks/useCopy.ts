import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";

/**
 * Copies text to the clipboard and remembers which item was copied last
 * (for ~1.5 s), so the UI can swap its copy icon for a check mark.
 */
export function useCopy() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const copy = useCallback((value: string, key: string, label?: string) => {
    if (!value) return;
    // navigator.clipboard is undefined outside secure contexts (http on a LAN IP).
    if (!navigator.clipboard?.writeText) {
      toast.error("Clipboard is unavailable here. Select the text and copy it manually.");
      return;
    }
    navigator.clipboard.writeText(value).then(
      () => {
        setCopiedKey(key);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopiedKey(null), 1500);
        toast.success(label ? `${label} copied` : "Copied", {
          id: "copy",
          duration: 1200,
        });
      },
      () => toast.error("Could not copy to clipboard."),
    );
  }, []);

  return { copy, copiedKey };
}
