import { Box, TableRow, TableCell, Typography } from '@mui/material';

interface PayrollDetailsDepartmentRowProps {
  department: string;
  jobTitle?: string;
  colSpan: number;
}

export const PayrollDetailsDepartmentRow = ({
  department,
  jobTitle,
  colSpan,
}: PayrollDetailsDepartmentRowProps) => (
  <TableRow>
    <TableCell
      colSpan={colSpan}
      sx={(theme) => ({
        backgroundColor: jobTitle ? theme.vars.palette.grey[50] : theme.vars.palette.grey[100],
        borderBottom: 1,
        borderColor: theme.vars.palette.grey[300],
        py: jobTitle ? 0.75 : 1,
        px: 2,
      })}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Box>
          <Typography
            variant="subtitle2"
            sx={(theme) => ({
              color: theme.vars.palette.text.primary,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            })}
          >
            Department
          </Typography>
          <Typography
            variant={jobTitle ? 'body2' : 'subtitle1'}
            sx={(theme) => ({
              fontWeight: jobTitle ? 400 : 600,
              color: theme.vars.palette.grey[jobTitle ? 700 : 800],
            })}
          >
            {department}
          </Typography>
        </Box>
        {jobTitle && (
          <Box>
            <Typography
              variant="subtitle2"
              sx={(theme) => ({
                color: theme.vars.palette.text.primary,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              })}
            >
              Job Title
            </Typography>
            <Typography
              variant="body2"
              sx={(theme) => ({ fontWeight: 500, color: theme.vars.palette.grey[700] })}
            >
              {jobTitle}
            </Typography>
          </Box>
        )}
      </Box>
    </TableCell>
  </TableRow>
);
