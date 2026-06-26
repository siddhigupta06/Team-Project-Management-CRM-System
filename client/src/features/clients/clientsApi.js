import { apiSlice } from '../api/apiSlice.js';
import { buildQuery } from '../../lib/buildQuery.js';

export const clientsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getClients: builder.query({
      query: (params) => `/clients${buildQuery(params)}`,
      providesTags: (result) =>
        result?.data
          ? [...result.data.map((c) => ({ type: 'Client', id: c._id })), { type: 'Client', id: 'LIST' }]
          : [{ type: 'Client', id: 'LIST' }],
    }),
    getClient: builder.query({
      query: (id) => `/clients/${id}`,
      providesTags: (r, e, id) => [{ type: 'Client', id }],
    }),
    createClient: builder.mutation({
      query: (body) => ({ url: '/clients', method: 'POST', body }),
      invalidatesTags: [{ type: 'Client', id: 'LIST' }, 'Dashboard'],
    }),
    updateClient: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/clients/${id}`, method: 'PATCH', body }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Client', id }, { type: 'Client', id: 'LIST' }, 'Dashboard'],
    }),
    deleteClient: builder.mutation({
      query: (id) => ({ url: `/clients/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Client', id: 'LIST' }, 'Dashboard'],
    }),
    addInteraction: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/clients/${id}/interactions`, method: 'POST', body }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Client', id }],
    }),
    deleteInteraction: builder.mutation({
      query: ({ id, interactionId }) => ({ url: `/clients/${id}/interactions/${interactionId}`, method: 'DELETE' }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Client', id }],
    }),
  }),
});

export const {
  useGetClientsQuery,
  useGetClientQuery,
  useCreateClientMutation,
  useUpdateClientMutation,
  useDeleteClientMutation,
  useAddInteractionMutation,
  useDeleteInteractionMutation,
} = clientsApi;
