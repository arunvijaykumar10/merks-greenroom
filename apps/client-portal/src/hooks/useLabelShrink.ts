import { useRef, useState, useEffect } from 'react';

export const useLabelShrink = () => {
  const [shrink, setShrink] = useState(false);
  const labelRef = useRef<HTMLLabelElement | null>(null);

  useEffect(() => {
    const node = labelRef.current;
    if (node) {
      const observer = new MutationObserver(() => {
        setShrink(node.classList.contains('MuiInputLabel-shrink'));
      });
      observer.observe(node, { attributes: true, attributeFilter: ['class'] });

      setShrink(node.classList.contains('MuiInputLabel-shrink'));

      return () => observer.disconnect();
    }
    return () => {};
  }, []);

  return { shrink, labelRef };
};
