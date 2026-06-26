import { apiSlice } from '../api/apiSlice.js';
import { buildQuery } from '../../lib/buildQuery.js';

export const projectsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProjects: builder.query({
      query: (params) => `/projects${buildQuery(params)}`,
      providesTags: (result) =>
        result?.data
          ? [...result.data.map((p) => ({ type: 'Project', id: p._id })), { type: 'Project', id: 'LIST' }]
          : [{ type: 'Project', id: 'LIST' }],
    }),
    getProject: builder.query({
      query: (id) => `/projects/${id}`,
      providesTags: (r, e, id) => [{ type: 'Project', id }],
    }),
    createProject: builder.mutation({
      query: (body) => ({ url: '/projects', method: 'POST', body }),
      invalidatesTags: [{ type: 'Project', id: 'LIST' }, 'Dashboard'],
    }),
    updateProject: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/projects/${id}`, method: 'PATCH', body }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Project', id }, { type: 'Project', id: 'LIST' }, 'Dashboard'],
    }),
    deleteProject: builder.mutation({
      query: (id) => ({ url: `/projects/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Project', id: 'LIST' }, { type: 'Task', id: 'LIST' }, 'Dashboard'],
    }),
    addProjectMember: builder.mutation({
      query: ({ id, userId, role }) => ({ url: `/projects/${id}/members`, method: 'POST', body: { userId, role } }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Project', id }],
    }),
    removeProjectMember: builder.mutation({
      query: ({ id, userId }) => ({ url: `/projects/${id}/members/${userId}`, method: 'DELETE' }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Project', id }],
    }),
  }),
});

export const {
  useGetProjectsQuery,
  useGetProjectQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useDeleteProjectMutation,
  useAddProjectMemberMutation,
  useRemoveProjectMemberMutation,
} = projectsApi;
