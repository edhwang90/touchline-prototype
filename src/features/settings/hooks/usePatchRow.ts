import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

/**
 * A mutation that changes one row of a cached list on screen straight away, saves it, then
 * refetches the list. The refetch also puts the row back if the save failed.
 */
export const usePatchRow = <Row extends { id: string }, Patch extends Partial<Row>>(
  queryKey: QueryKey,
  save: (id: string, patch: Patch) => Promise<void>,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Patch }) => save(id, patch),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData<Row[]>(queryKey, (rows) =>
        rows?.map((row) => (row.id === id ? { ...row, ...patch } : row)),
      );
    },
    onError: () => toast.error('Couldn’t save that change. Try again.'),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
};
