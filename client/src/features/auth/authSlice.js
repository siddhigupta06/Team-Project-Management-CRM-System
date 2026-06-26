import { createSlice } from '@reduxjs/toolkit';

// access token is kept in memory only; on reload we re-auth via the refresh cookie
const initialState = {
  user: null,
  accessToken: null,
  bootstrapping: true,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      const { user, accessToken } = action.payload;
      state.user = user ?? state.user;
      state.accessToken = accessToken ?? state.accessToken;
    },
    setUser(state, action) {
      state.user = action.payload;
    },
    clearCredentials(state) {
      state.user = null;
      state.accessToken = null;
    },
    setBootstrapped(state) {
      state.bootstrapping = false;
    },
  },
});

export const { setCredentials, setUser, clearCredentials, setBootstrapped } = authSlice.actions;

export const selectCurrentUser = (state) => state.auth.user;
export const selectAccessToken = (state) => state.auth.accessToken;
export const selectIsAuthenticated = (state) => Boolean(state.auth.user);
export const selectBootstrapping = (state) => state.auth.bootstrapping;

export default authSlice.reducer;
