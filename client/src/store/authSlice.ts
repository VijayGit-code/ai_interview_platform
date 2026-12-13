import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { User } from '@/lib/types';

interface AuthState { user: User | null; token: string | null; bootstrapped: boolean }
const initialState: AuthState = { user: null, token: null, bootstrapped: false };

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(state, a: PayloadAction<{ user: User; token: string }>) {
      state.user = a.payload.user;
      state.token = a.payload.token;
      state.bootstrapped = true;
    },
    clearSession(state) {
      state.user = null;
      state.token = null;
      state.bootstrapped = true;
    },
    markBootstrapped(state) { state.bootstrapped = true; },
  },
});

export const { setSession, clearSession, markBootstrapped } = authSlice.actions;
export default authSlice.reducer;
