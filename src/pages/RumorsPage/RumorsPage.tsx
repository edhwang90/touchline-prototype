import { FollowModal } from '@/components/shared';
import { useFollowModal } from '@/features/following';
import { ThreadDetail, ThreadList, useRumorTracker } from '@/features/rumors';
import './RumorsPage.scss';

/** Rumor tracker: threads by club on the left, the selected thread on the right. */
export const RumorsPage = () => {
  const tracker = useRumorTracker();
  const followModal = useFollowModal();

  return (
    <div className="rumors-page">
      <ThreadList tracker={tracker} onFollowClick={followModal.open} />
      <ThreadDetail summary={tracker.selected} now={tracker.now} />
      <FollowModal {...followModal} />
    </div>
  );
};
