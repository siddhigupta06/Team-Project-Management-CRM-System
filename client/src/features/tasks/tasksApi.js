import { apiSlice } from '../api/apiSlice.js';
import { buildQuery } from '../../lib/buildQuery.js';

export const tasksApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getTasks: builder.query({
      query: (params) => `/tasks${buildQuery(params)}`,
      providesTags: (result) =>
        result?.data
          ? [...result.data.map((t) => ({ type: 'Task', id: t._id })), { type: 'Task', id: 'LIST' }]
          : [{ type: 'Task', id: 'LIST' }],
    }),
    getTask: builder.query({
      query: (id) => `/tasks/${id}`,
      providesTags: (r, e, id) => [{ type: 'Task', id }],
    }),
    createTask: builder.mutation({
      query: (body) => ({ url: '/tasks', method: 'POST', body }),
      invalidatesTags: [{ type: 'Task', id: 'LIST' }, 'Dashboard', { type: 'Project', id: 'LIST' }],
    }),
    updateTask: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/tasks/${id}`, method: 'PATCH', body }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Task', id }, { type: 'Task', id: 'LIST' }, 'Dashboard'],
    }),
    updateTaskStatus: builder.mutation({
      query: ({ id, status }) => ({ url: `/tasks/${id}/status`, method: 'PATCH', body: { status } }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Task', id }, { type: 'Task', id: 'LIST' }, 'Dashboard'],
    }),
    deleteTask: builder.mutation({
      query: (id) => ({ url: `/tasks/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Task', id: 'LIST' }, 'Dashboard'],
    }),
    getTaskComments: builder.query({
      query: (id) => `/tasks/${id}/comments`,
      providesTags: (r, e, id) => [{ type: 'Comment', id }],
    }),
    addTaskComment: builder.mutation({
      query: ({ id, body }) => ({ url: `/tasks/${id}/comments`, method: 'POST', body: { body } }),
      invalidatesTags: (r, e, { id }) => [{ type: 'Comment', id }, { type: 'Task', id }],
    }),
  }),
});

export const {
  useGetTasksQuery,
  useGetTaskQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useUpdateTaskStatusMutation,
  useDeleteTaskMutation,
  useGetTaskCommentsQuery,
  useAddTaskCommentMutation,
} = tasksApi;
