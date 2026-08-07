import React from 'react';
import { useForm, FormProvider } from 'react-hook-form';
// src/components/hook-form/__tests__/canvas-signature.test.tsx
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen, fireEvent } from 'src/test/test-utils';

import { CanvasSignature } from '../canvas-signature';

const mockClearRect = vi.fn();
const mockLineTo = vi.fn();
const mockMoveTo = vi.fn();
const mockBeginPath = vi.fn();
const mockStroke = vi.fn();

beforeEach(() => {
  vi.restoreAllMocks();

  // Stub canvas context methods
  HTMLCanvasElement.prototype.getContext = vi.fn(function getContextMock(
    this: HTMLCanvasElement,
    contextId: string
  ): any {
    if (contextId === '2d') {
      return {
        clearRect: mockClearRect,
        lineTo: mockLineTo,
        moveTo: mockMoveTo,
        beginPath: mockBeginPath,
        stroke: mockStroke,
        canvas: document.createElement('canvas'),
        globalAlpha: 1,
        globalCompositeOperation: 'source-over',
        drawImage: vi.fn(),
        // Add other required properties/methods as needed
      } as unknown as CanvasRenderingContext2D;
    }
    if (contextId === 'bitmaprenderer') {
      return {
        transferFromImageBitmap: vi.fn(),
      } as unknown as ImageBitmapRenderingContext;
    }
    // You can add mocks for 'webgl' and other contexts if needed
    return null;
  });

  // Stub canvas dimensions
  HTMLCanvasElement.prototype.getBoundingClientRect = () =>
    ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 500,
      height: 270,
      right: 500,
      bottom: 270,
      toJSON: () => ({
        x: 0,
        y: 0,
        left: 0,
        top: 0,
        width: 500,
        height: 270,
        right: 500,
        bottom: 270,
      }),
    }) as DOMRect;

  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,fake-signature';
});

const Wrapper = ({ name = 'signature' }: { name?: string }) => {
  const methods = useForm();
  return (
    <FormProvider {...methods}>
      <CanvasSignature name={name} />
    </FormProvider>
  );
};

describe('<CanvasSignature />', () => {
  it('renders the canvas and clear button', () => {
    render(<Wrapper />);
    expect(screen.getByRole('button', { name: /clear/i })).toBeInTheDocument();

    const canvas = document.querySelector('canvas');
    expect(canvas).toBeInTheDocument();
  });

  it('draws on the canvas', () => {
    render(<Wrapper />);
    const canvas = document.querySelector('canvas') as HTMLCanvasElement;

    fireEvent.mouseDown(canvas, { clientX: 10, clientY: 10 });
    fireEvent.mouseMove(canvas, { clientX: 20, clientY: 20 });
    fireEvent.mouseUp(canvas);

    expect(mockBeginPath).toHaveBeenCalled();
    expect(mockMoveTo).toHaveBeenCalled();
    expect(mockLineTo).toHaveBeenCalled();
    expect(mockStroke).toHaveBeenCalled();
  });

  it('clears the canvas on clear button click', () => {
    render(<Wrapper />);
    const clearBtn = screen.getByRole('button', { name: /clear/i });
    fireEvent.click(clearBtn);
    expect(mockClearRect).toHaveBeenCalled();
  });
});
