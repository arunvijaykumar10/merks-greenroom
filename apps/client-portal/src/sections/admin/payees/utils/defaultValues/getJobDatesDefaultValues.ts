import type { Payee } from 'src/pages/admin/payees/types';

import type { JobDatesFormData } from '../schemas/jobDatesSchema';

interface JobDatesProps {
  job_start_date?: Payee['job_start_date'];
  job_end_date?: Payee['job_end_date'];
}

export const getJobDatesDefaultValues = ({
  job_start_date,
  job_end_date,
}: JobDatesProps = {}): JobDatesFormData => ({
  job_start_date: job_start_date || '',
  job_end_date: job_end_date || '',
});
