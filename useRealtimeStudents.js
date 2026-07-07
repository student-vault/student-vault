import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { socket } from '../lib/socket';

/**
 * Mount once near the app root (inside the dashboard layout). Whenever any
 * connected client creates, edits, or deletes a student, the server emits a
 * 'students:changed' event over the shared 'app' room, and every other
 * connected browser — on any PC — invalidates its cached data and refetches.
 * No page refresh needed on the other machines.
 */
export function useRealtimeStudents() {
  const queryClient = useQueryClient();

  useEffect(() => {
    function handleChange() {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
    }

    socket.on('students:changed', handleChange);
    return () => socket.off('students:changed', handleChange);
  }, [queryClient]);
}
