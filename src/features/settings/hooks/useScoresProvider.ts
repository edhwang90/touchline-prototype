import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRole } from '@/features/auth';
import { useSettingsStore } from '@/store';
import { PROVIDER_LABEL } from '../schemas/scoresSettings.schema';
import { scoresProviderService } from '../services/scoresProviderService';
import type { ProviderDraft, ScoresProvider } from '../types/settings.types';

/** Query keys for the scores provider setup. */
export const scoresKeys = {
  all: ['settings', 'scores-provider'] as const,
};

/** The line under the provider form after Test connection or Save. */
export interface ProviderStatus {
  tone: 'pending' | 'ok' | 'error';
  text: string;
}

/** Server & data: the scores provider, and the form that changes, tests and saves it. */
export const useScoresProvider = () => {
  // Server & data is the admin's alone: RLS gives anyone else no row to read.
  const isAdmin = useRole() === 'admin';
  const query = useQuery({
    queryKey: scoresKeys.all,
    queryFn: scoresProviderService.getSettings,
    enabled: isAdmin,
  });
  const queryClient = useQueryClient();
  const draft = useSettingsStore((state) => state.providerDraft);
  const setDraft = useSettingsStore((state) => state.setProviderDraft);
  const test = useMutation({ mutationFn: scoresProviderService.testConnection });
  const save = useMutation({
    mutationFn: scoresProviderService.save,
    onSuccess: (saved) => {
      queryClient.setQueryData(scoresKeys.all, saved);
      setDraft(null);
    },
  });

  // Any edit makes an earlier test or save result stale, and drops a test still in flight.
  const openDraft = (next: ProviderDraft | null) => {
    test.reset();
    save.reset();
    setDraft(next);
  };

  const status: ProviderStatus | null = save.isError
    ? { tone: 'error', text: `Couldn’t save: ${save.error.message}` }
    : test.isPending
      ? { tone: 'pending', text: 'Testing connection…' }
      : test.isError
        ? { tone: 'error', text: `Couldn’t connect: ${test.error.message}` }
        : test.isSuccess
          ? { tone: 'ok', text: `Connection works with ${PROVIDER_LABEL[test.variables.provider]}` }
          : null;

  const withProvider = (run: (draft: ProviderDraft & { provider: ScoresProvider }) => void) => {
    if (draft?.provider) run({ ...draft, provider: draft.provider });
  };

  return {
    status: query.isPending ? 'loading' : query.isError ? 'error' : 'ready',
    retry: () => void query.refetch(),
    settings: query.data ?? null,
    draft,
    result: status,
    isSaving: save.isPending,
    edit: () => {
      if (query.data) openDraft({ provider: query.data.provider, key: '' });
    },
    changeDraft: (changes: Partial<ProviderDraft>) => {
      if (draft) openDraft({ ...draft, ...changes });
    },
    test: () => withProvider((d) => test.mutate({ provider: d.provider, key: d.key })),
    save: () => withProvider((d) => save.mutate(d)),
    cancel: () => openDraft(null),
  } as const;
};

/** Everything the Server & data section needs, as returned by `useScoresProvider`. */
export type ScoresProviderState = ReturnType<typeof useScoresProvider>;
