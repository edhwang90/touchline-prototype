import { MessageSquare } from 'lucide-react';
import { Outlet } from 'react-router';
import { AppHeader } from '@/components/shared';
import { Button } from '@/components/ui';
import { useRole } from '@/features/auth';
import { useFeedUpdated } from '@/features/feed';
import './MainLayout.scss';

/** Page frame for signed-in pages: the header, the current page, and the Feedback button. */
export const MainLayout = () => {
  const updated = useFeedUpdated();
  const role = useRole();

  return (
    <div className="main-layout">
      <AppHeader updated={updated} isAdmin={role === 'admin'} />
      <div className="main-layout-body">
        <Outlet />
      </div>
      {/* shortcut: does nothing yet, give it an onClick when the feedback form exists. */}
      <Button 
        variant="pill" 
        className="main-layout-feedback"
        data-tally-open="9NQMvQ" 
        data-tally-emoji-text="👋" 
        data-tally-emoji-animation="wave">
          <MessageSquare size={16} aria-hidden="true" />
        Feedback
      </Button>
    </div>
  );
};
