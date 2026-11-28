-- The feedback Google Sheet's ID, for the Administration dashboard. The sheet is shared "Anyone
-- with the link can view", so anyone with this ID can read every response. It lives here because
-- only the admin can read app_settings ("Admin reads app settings"), and never in the app's code,
-- env or this repo. authenticated has no update grant on it, so set it in the SQL editor:
--   update public.app_settings set feedback_sheet_id = '<the part of the sheet URL after /d/>';
alter table public.app_settings
  add column feedback_sheet_id text
  -- Just the ID, so a pasted sheet URL fails here instead of on Google.
  check (feedback_sheet_id ~ '^[A-Za-z0-9_-]+$');
