import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { setCredentials, clearCredentials } from '../auth/authSlice.js';

const API_ROOT = `${import.meta.env.VITE_API_URL || ''}/api/v1`;

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_ROOT,
  credentials: 'include', // send the refresh cookie
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

// avoid firing multiple refresh calls when several requests 401 at once
let refreshPromise = null;

// on a 401, try to refresh the token once and retry the request
const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    const url = typeof args === 'string' ? args : args.url;
    if (url?.includes('/auth/refresh') || url?.includes('/auth/login')) {
      return result;
    }

    if (!refreshPromise) {
      refreshPromise = rawBaseQuery({ url: '/auth/refresh', method: 'POST' }, api, extraOptions);
    }
    const refreshResult = await refreshPromise;
    refreshPromise = null;

    if (refreshResult.data?.data?.accessToken) {
      api.dispatch(setCredentials(refreshResult.data.data));
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(clearCredentials());
    }
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Project', 'Task', 'Client', 'Interaction', 'User', 'Notification', 'Dashboard', 'Activity', 'Comment'],
  endpoints: () => ({}),
});

export default apiSlice;
