import { FollowModal } from '@/components/shared';
import { useFollowModal } from '@/features/following';
import { ThreadDetail, ThreadList, useRumourTracker } from '@/features/rumours';
import './RumoursPage.scss';

/** Rumour tracker: threads by club on the left, the selected thread on the right. */
export const RumoursPage = () => {
  const tracker = useRumourTracker();
  const followModal = useFollowModal();

  return (
    <div className="rumours-page">
      <ThreadList tracker={tracker} onFollowClick={followModal.open} />
      <ThreadDetail summary={tracker.selected} now={tracker.now} />
      <FollowModal {...followModal} />
    </div>
  );
};
