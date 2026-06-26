import { apiSlice } from '../api/apiSlice.js';
import { buildQuery } from '../../lib/buildQuery.js';

export const dashboardApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getDashboardSummary: builder.query({
      query: () => '/dashboard/summary',
      providesTags: ['Dashboard'],
    }),
    getActivity: builder.query({
      query: (params) => `/dashboard/activity${buildQuery(params)}`,
      providesTags: ['Activity'],
    }),
  }),
});

export const { useGetDashboardSummaryQuery, useGetActivityQuery } = dashboardApi;
