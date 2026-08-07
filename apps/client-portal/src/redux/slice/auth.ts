import type { ProfileResponse } from 'src/pages/common/auth/types';

import { createSlice } from '@reduxjs/toolkit';

type AuthState = {
  user: ProfileResponse | null;
  appToken: string | null;
};

const initialState: AuthState = {
  user: null,
  appToken: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
    },
    clearAuth: (state) => {
      state.user = null;
    },
    setAppToken: (state, action) => {
      state.appToken = action.payload;
    },
  },
});

export const { setUser, clearAuth, setAppToken } = authSlice.actions;
export default authSlice.reducer;
