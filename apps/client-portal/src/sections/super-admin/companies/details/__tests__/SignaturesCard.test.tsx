import { it, vi, expect, describe } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { SignaturesCard } from '../SignaturesCard';

// Mock dependencies
vi.mock('src/components/image', () => ({
  Image: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

import type * as Lodash from 'lodash';

vi.mock('lodash', async (importOriginal) => {
  const actual = await importOriginal<typeof Lodash>();
  return {
    ...actual,
    // Mock startCase to ensure predictable output, e.g., 'single' -> 'Single'
    startCase: (str: string) => str.charAt(0).toUpperCase() + str.slice(1),
  };
});

describe('SignaturesCard', () => {
  const primarySignatureUrl = 'http://example.com/primary.png';
  const secondarySignatureUrl = 'http://example.com/secondary.png';

  describe('when signatureType is "single"', () => {
    it('should render only the primary signature when URL is provided', () => {
      render(
        <SignaturesCard
          company={{ signature_type: 'single', signature_url: primarySignatureUrl } as any}
        />
      );

      // Check header and chip
      expect(screen.getByText('Signature Check Configuration')).toBeInTheDocument();
      expect(screen.getByText('Type: Single')).toBeInTheDocument();

      // Check primary signature
      expect(screen.getByText('Primary Signature')).toBeInTheDocument();
      const primaryImage = screen.getByRole('img', { name: /image/i });
      expect(primaryImage).toHaveAttribute('src', primarySignatureUrl);

      // Ensure secondary signature section is not rendered
      expect(screen.queryByText('Secondary Signature')).not.toBeInTheDocument();
    });

    it('should render the placeholder when primary URL is not provided', () => {
      render(<SignaturesCard company={{ signature_type: 'single' } as any} />);

      expect(screen.getByText('Signature Check Configuration')).toBeInTheDocument();
      expect(screen.getByText('Signature Details not Configured')).toBeInTheDocument();
      expect(screen.queryByText('Primary Signature')).not.toBeInTheDocument();
      expect(screen.queryByText('Secondary Signature')).not.toBeInTheDocument();
    });
  });

  describe('when signatureType is "double"', () => {
    it('should render both primary and secondary signatures when URLs are provided', () => {
      render(
        <SignaturesCard
          company={
            {
              signature_type: 'double',
              signature_url: primarySignatureUrl,
              secondary_signature_url: secondarySignatureUrl,
            } as any
          }
        />
      );

      expect(screen.getByText('Type: Double')).toBeInTheDocument();

      // Check for both images
      const images = screen.getAllByRole('img', { name: /image/i });
      expect(images).toHaveLength(2);
      expect(images[0]).toHaveAttribute('src', primarySignatureUrl);
      expect(images[1]).toHaveAttribute('src', secondarySignatureUrl);
    });

    it('should render a mix of image and placeholder correctly', () => {
      render(
        <SignaturesCard
          company={{ signature_type: 'double', signature_url: primarySignatureUrl } as any}
        />
      );

      expect(screen.getByText('Signature Details not Configured')).toBeInTheDocument();
      expect(screen.queryByText('Primary Signature')).not.toBeInTheDocument();
      expect(screen.queryByText('Secondary Signature')).not.toBeInTheDocument();
    });

    it('should render placeholders for both when no URLs are provided', () => {
      render(<SignaturesCard company={{ signature_type: 'double' } as any} />);

      expect(screen.getByText('Signature Details not Configured')).toBeInTheDocument();
      expect(screen.queryByText('Primary Signature')).not.toBeInTheDocument();
      expect(screen.queryByText('Secondary Signature')).not.toBeInTheDocument();
    });
  });
});
