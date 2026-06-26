import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { setCredentials, setBootstrapped, selectAccessToken, selectCurrentUser } from './authSlice.js';
import { connectSocket, disconnectSocket } from '../../lib/socket.js';
import { notificationsApi } from '../notifications/notificationsApi.js';
import { tasksApi } from '../tasks/tasksApi.js';

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const accessToken = useSelector(selectAccessToken);
  const user = useSelector(selectCurrentUser);
  const socketRef = useRef(null);

  // try to restore the session on first load using the refresh cookie
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const base = `${import.meta.env.VITE_API_URL || ''}/api/v1`;
        const resp = await fetch(`${base}/auth/refresh`, { method: 'POST', credentials: 'include' });
        if (active && resp.ok) {
          const json = await resp.json();
          if (json?.data?.accessToken) dispatch(setCredentials(json.data));
        }
      } catch {
        // no active session
      } finally {
        if (active) dispatch(setBootstrapped());
      }
    })();
    return () => {
      active = false;
    };
  }, [dispatch]);

  // connect the socket once we're authed and listen for live updates
  useEffect(() => {
    if (!accessToken || !user) {
      disconnectSocket();
      socketRef.current = null;
      return undefined;
    }

    const socket = connectSocket(accessToken);
    socketRef.current = socket;

    const onNotification = (n) => {
      toast(n.title, { icon: '🔔' });
      dispatch(notificationsApi.util.invalidateTags(['Notification']));
    };
    const onTaskChange = () => {
      dispatch(tasksApi.util.invalidateTags([{ type: 'Task', id: 'LIST' }]));
    };

    socket.on('notification:new', onNotification);
    socket.on('task:created', onTaskChange);
    socket.on('task:updated', onTaskChange);
    socket.on('task:deleted', onTaskChange);

    return () => {
      socket.off('notification:new', onNotification);
      socket.off('task:created', onTaskChange);
      socket.off('task:updated', onTaskChange);
      socket.off('task:deleted', onTaskChange);
    };
  }, [accessToken, user, dispatch]);

  return children;
}

export default AuthProvider;
