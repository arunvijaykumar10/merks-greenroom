import type { ApexOptions } from 'apexcharts';

import _ from 'lodash';
import Chart from 'react-apexcharts';

import { Box, Divider, Typography } from '@mui/material';

interface CategoryData {
  name: string;
  percentage: string;
  color: string;
}

interface PayrollChartProps {
  categories: CategoryData[];
}

export const PayrollSuccessChart = ({ categories }: PayrollChartProps) => {
  const chartOptions: ApexOptions = {
    chart: {
      type: 'donut',
    },
    labels: _.map(categories, 'name'),
    colors: _.map(categories, 'color'),
    legend: {
      show: false,
    },
    plotOptions: {
      pie: {
        expandOnClick: false,
        donut: {
          size: '60%',
        },
      },
    },
    states: {
      active: {
        filter: {
          type: 'none',
        },
      },
      hover: {
        filter: {
          type: 'none',
        },
      },
    },
    dataLabels: {
      enabled: false,
    },
    tooltip: {
      enabled: true,
      style: {
        fontSize: '16px',
        fontFamily: 'inherit',
      },
      y: {
        formatter: (value: number) => `${value}%`,
      },
      fillSeriesColor: false,
      theme: 'dark',
    },
  };

  const chartSeries = _.map(categories, (cat) => Number.parseFloat(cat.percentage));

  return (
    <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 4 }}>
      <Box sx={{ position: 'relative', flex: 1 }}>
        <Chart options={chartOptions} series={chartSeries} type="donut" height={300} />
      </Box>
      <Box sx={{ flex: 1 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3 }}>
          {_.map(categories, (category, index) => (
            <Box key={category.name}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.5 }}>
                <Box
                  sx={{
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    bgcolor: category.color,
                    flexShrink: 0,
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                    {category.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {category.percentage}%
                  </Typography>
                </Box>
              </Box>
              {index < categories.length - 1 && <Divider sx={{ gridColumn: { sm: '1 / -1' } }} />}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
};
