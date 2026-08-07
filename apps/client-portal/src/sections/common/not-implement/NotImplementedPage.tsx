import React from 'react';

import { Paper, Container, Typography } from '@mui/material';

const NotImplementedPage = () => (
  <Container maxWidth="sm">
    <Paper
      elevation={3}
      sx={{
        mt: 8,
        p: 4,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      <Typography variant="h4" component="h1" gutterBottom>
        Coming Soon
      </Typography>
      <Typography variant="body1" color="text.secondary">
        This page is not implemented yet. Please check back later!
      </Typography>
    </Paper>
  </Container>
);

export default NotImplementedPage;
