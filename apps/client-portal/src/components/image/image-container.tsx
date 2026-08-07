import { useState, useEffect } from 'react';

import { Box } from '@mui/material';

import { Image } from './image';

// ----------------------------------------------------------------------

type ImageContainerProps = {
  src?: string;
  alt?: string;
};

export function ImageContainer({ src, alt = 'image' }: Readonly<ImageContainerProps>) {
  const [displaySrc, setDisplaySrc] = useState<string | undefined>(src);

  useEffect(() => {
    if (!src) return;

    const isHeic = /\.(heic|heif)$/i.test(src);
    if (!isHeic) {
      setDisplaySrc(src);
      return;
    }

    const convertHeic = async () => {
      try {
        const heic2any = (await import('heic2any')).default;
        const response = await fetch(src);
        const blob = await response.blob();
        const convertedBlob = (await heic2any({ blob, toType: 'image/jpeg' })) as Blob;
        setDisplaySrc(URL.createObjectURL(convertedBlob));
      } catch {
        setDisplaySrc(src);
      }
    };

    convertHeic();
  }, [src]);

  return (
    <Box
      sx={{
        border: '2px dashed #e0e0e0',
        borderRadius: 2,
        p: 2,
        textAlign: 'center',
        bgcolor: 'grey.50',
        mt: 1,
        height: 200,
        width: 400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Image
        alt={alt}
        src={displaySrc}
        sx={{
          maxWidth: '100%',
          maxHeight: '100%',
          objectFit: 'contain',
        }}
      />
    </Box>
  );
}
