import userEvent from '@testing-library/user-event';
import { it, vi, expect, describe, beforeEach } from 'vitest';

import { render, screen } from 'src/test/test-utils';

import { ReviewActions } from '../ReviewActions';
import { useReviewDetails } from '../useReviewDetails';

// Mock the custom hook that provides the actions
vi.mock('../useReviewDetails');

// Mock child components
vi.mock('src/components/iconify', () => ({
  Iconify: ({ icon }: { icon: string }) => <div data-testid="iconify">{icon}</div>,
}));

// Set Up mock functions that will be provided by the mocked hook
const mockHandleApprove = vi.fn();
const mockHandleReject = vi.fn();

describe('ReviewActions', () => {
  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();

    // Provide the mock implementation for the hook
    vi.mocked(useReviewDetails).mockReturnValue({
      handleApprove: mockHandleApprove,
      handleReject: mockHandleReject,
    } as any);
  });

  it('should render the notes field and action buttons', () => {
    render(<ReviewActions isSubmitting={false} />);

    expect(screen.getByLabelText(/Notes/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reject/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Approve/i })).toBeInTheDocument();
  });

  it('should call handleApprove with notes when the approve button is clicked', async () => {
    const user = userEvent.setup();
    render(<ReviewActions isSubmitting={false} />);

    const notesInput = screen.getByLabelText(/Notes/i);
    const approveButton = screen.getByRole('button', { name: /Approve/i });

    await user.type(notesInput, 'Looks good!');
    await user.click(approveButton);

    expect(mockHandleApprove).toHaveBeenCalledTimes(1);
    expect(mockHandleApprove).toHaveBeenCalledWith('Looks good!');
    expect(mockHandleReject).not.toHaveBeenCalled();
  });

  it('should NOT call handleReject and should show an error if notes are empty on rejection', async () => {
    const user = userEvent.setup();
    render(<ReviewActions isSubmitting={false} />);

    const rejectButton = screen.getByRole('button', { name: /Reject/i });
    await user.click(rejectButton);

    expect(mockHandleReject).not.toHaveBeenCalled();
    expect(screen.getByText('Notes are required for request changes')).toBeInTheDocument();
  });

  it('should clear the rejection error when a user types in the notes field', async () => {
    const user = userEvent.setup();
    render(<ReviewActions isSubmitting={false} />);

    const rejectButton = screen.getByRole('button', { name: /Reject/i });
    const notesInput = screen.getByLabelText(/Notes/i);

    await user.click(rejectButton);
    expect(screen.getByText('Notes are required for request changes')).toBeInTheDocument();

    await user.type(notesInput, 'a');
    expect(screen.queryByText('Notes are required for request changes')).not.toBeInTheDocument();
  });

  it('should call handleReject with notes when the reject button is clicked and notes are provided', async () => {
    const user = userEvent.setup();
    render(<ReviewActions isSubmitting={false} />);

    await user.type(screen.getByLabelText(/Notes/i), 'Missing documentation.');
    await user.click(screen.getByRole('button', { name: /Reject/i }));

    expect(mockHandleReject).toHaveBeenCalledTimes(1);
    expect(mockHandleReject).toHaveBeenCalledWith('Missing documentation.');
    expect(mockHandleApprove).not.toHaveBeenCalled();
  });
});
