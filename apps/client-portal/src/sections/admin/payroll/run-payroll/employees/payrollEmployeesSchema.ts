import _ from 'lodash';
import { z } from 'zod';

export interface SchemaArgs {
  empSalaryAndHoursRate: Record<
    number,
    {
      pay_rate: number;
      salary_adjustments_total: number;
      hourly_rate: number;
    }
  >;
}

const hoursValidation = z.union([z.string(), z.number()]).refine(
  (val) => {
    const num = _.toNumber(val);
    return _.gt(num, 0) && _.lte(num, 40);
  },
  {
    message: 'Hours must be greater than 0 and cannot exceed 40',
  }
);

export const createPayrollEmployeesSchema = ({ empSalaryAndHoursRate }: SchemaArgs) =>
  z
    .object({
      employees: z.record(
        z.string(),
        z.object({
          hours: hoursValidation,
        })
      ),
    })
    .superRefine((data, ctx) => {
      _.forEach(data.employees, (val, key) => {
        const employeeId = _.toNumber(key);
        const salaryAndHoursRate = empSalaryAndHoursRate[employeeId];

        if (!salaryAndHoursRate) return;

        const { salary_adjustments_total, hourly_rate } = salaryAndHoursRate;
        const hours = _.toNumber(val.hours);
        const wage = salary_adjustments_total;
        const hours_wage = _.multiply(hourly_rate, hours);

        if (_.lt(wage, 0) && _.lt(hours_wage, Math.abs(wage))) {
          const minHours = _.ceil(_.divide(Math.abs(wage), hourly_rate));
          const adjustmentAmount = _.round(Math.abs(wage), 2);
          const currentWage = _.round(hours_wage, 2);
          const shortage = _.round(_.subtract(adjustmentAmount, currentWage), 2);

          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Insufficient hours to cover salary adjustments. Current wage: $${currentWage}, Required: $${adjustmentAmount}, Shortage: $${shortage}. Minimum hours needed: ${minHours}`,
            path: ['employees', key, 'hours'],
          });
        }
      });
    });
