import { useRef, useEffect } from 'react';
import { useWatch, useFormContext } from 'react-hook-form';

import { Box, Button, Typography } from '@mui/material';

export interface SignatureCanvasProps {
  name: string;
}

export const loadImageToCanvas = (imageUrl: string, canvas: HTMLCanvasElement) => {
  const ctx = canvas.getContext('2d');
  const img = new Image();

  img.crossOrigin = 'anonymous';
  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx?.drawImage(img, 0, 0);
  };
  img.src = imageUrl;
};

export const CanvasSignature = ({ name }: SignatureCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { setValue, formState, control } = useFormContext();
  const signatureValue = useWatch({ control, name });

  const error = formState.errors[name]?.message as string;

  const isDrawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = 270;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
  }, []);

  const startDrawing = (e: React.MouseEvent) => {
    isDrawing.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const draw = (e: React.MouseEvent) => {
    if (!isDrawing.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;

    const canvas = canvasRef.current;
    if (!canvas) return;

    setValue(name, canvas.toDataURL());
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setValue(name, '');
  };

  const getBorderColor = () => {
    if (error) return 'red';
    if (signatureValue) return 'green';
    return '#ddd';
  };

  const borderColor = getBorderColor();
  return (
    <Box>
      <canvas
        ref={canvasRef}
        height={150}
        style={{
          width: '100%',
          border: borderColor,
          borderRadius: '10px',
          background: 'white',
          cursor: 'crosshair',
          display: 'block',
        }}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
      />
      {error && (
        <Typography variant="caption" color="error">
          {error}
        </Typography>
      )}
      <Box mt={1}>
        <Button variant="outlined" onClick={clearCanvas}>
          Clear
        </Button>
      </Box>
    </Box>
  );
};
