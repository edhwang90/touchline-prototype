import { Button } from '@/components/ui';
import type { ScoresProviderState } from '../../hooks/useScoresProvider';
import {
  PROVIDER_LABEL,
  REFRESH_SECONDS,
  SCORES_PROVIDERS,
} from '../../schemas/scoresSettings.schema';
import { SettingsSection } from '../SettingsSection';
import './ServerSettings.scss';

/** Props for ServerSettings. */
export interface ServerSettingsProps {
  /** Usually the result of `useScoresProvider()`. */
  scores: ScoresProviderState;
}

const ScoresProviderCard = ({ scores }: ServerSettingsProps) => {
  const { settings, draft } = scores;

  if (scores.status === 'loading') {
    return (
      <p className="server-settings-text" role="status">
        Loading the scores provider…
      </p>
    );
  }

  if (scores.status === 'error' || !settings) {
    return (
      <div className="server-settings-text" role="alert">
        <p>Couldn’t load the scores provider.</p>
        <Button onClick={scores.retry}>Try again</Button>
      </div>
    );
  }

  if (draft) {
    return (
      <form
        className="server-settings-form"
        onSubmit={(event) => {
          event.preventDefault();
          scores.save();
        }}
      >
        <label className="server-settings-label">
          Provider
          <select
            className="server-settings-input"
            value={draft.provider ?? ''}
            onChange={(event) => {
              const provider = SCORES_PROVIDERS.find((p) => p === event.target.value);
              if (provider) scores.changeDraft({ provider });
            }}
          >
            {draft.provider === null && (
              <option value="" disabled>
                Choose a provider
              </option>
            )}
            {SCORES_PROVIDERS.map((provider) => (
              <option key={provider} value={provider}>
                {PROVIDER_LABEL[provider]}
              </option>
            ))}
          </select>
        </label>
        <label className="server-settings-label">
          API key
          <input
            type="password"
            className="server-settings-input server-settings-key"
            autoComplete="off"
            placeholder="Paste the provider's API key"
            value={draft.key}
            onChange={(event) => scores.changeDraft({ key: event.target.value })}
          />
        </label>
        <label className="server-settings-label">
          Live refresh
          <select
            className="server-settings-input"
            value={draft.refreshSeconds}
            onChange={(event) => {
              const seconds = REFRESH_SECONDS.find((s) => String(s) === event.target.value);
              if (seconds) scores.changeDraft({ refreshSeconds: seconds });
            }}
          >
            {REFRESH_SECONDS.map((seconds) => (
              <option key={seconds} value={seconds}>
                Every {seconds} s
              </option>
            ))}
          </select>
        </label>
        <p
          role="status"
          className={
            scores.result
              ? `server-settings-status server-settings-status-${scores.result.tone}`
              : ''
          }
        >
          {scores.result?.tone === 'ok' && <span aria-hidden="true">✓ </span>}
          {scores.result?.text}
        </p>
        <div className="server-settings-actions">
          <Button disabled={!draft.provider} onClick={scores.test}>
            Test connection
          </Button>
          <Button type="submit" variant="primary" disabled={!draft.provider || scores.isSaving}>
            Save
          </Button>
          <Button className="server-settings-cancel" onClick={scores.cancel}>
            Cancel
          </Button>
        </div>
        <span>The key is stored on your server only.</span>
      </form>
    );
  }

  if (!settings.provider) {
    return (
      <Button className="server-settings-change" onClick={scores.edit}>
        Set up provider
      </Button>
    );
  }

  return (
    <>
      <p className="server-settings-text">
        Provider <strong>{PROVIDER_LABEL[settings.provider]}</strong>
      </p>
      {settings.keyLast4 && (
        <p className="server-settings-text">
          API key{' '}
          <span className="server-settings-masked">
            <span className="visually-hidden">ending in </span>
            <span aria-hidden="true">••••••••••••</span>
            {settings.keyLast4}
          </span>
        </p>
      )}
      <p className="server-settings-text">
        Live refresh every <strong>{settings.refreshSeconds} s</strong> · fixtures daily
      </p>
      <Button className="server-settings-change" onClick={scores.edit}>
        Change provider
      </Button>
    </>
  );
};

/** Server & data: the scores provider (view, change, test, save) and the X API card. */
export const ServerSettings = ({ scores }: ServerSettingsProps) => {
  const isSetUp = Boolean(scores.settings?.provider);

  return (
    <SettingsSection
      id="server"
      title="Server & data"
      intro="Your self-hosted Touchline server and the data providers it calls."
    >
      <div className="server-settings-cards">
        <section className="server-settings-card" aria-labelledby="scores-provider-title">
          <div className="server-settings-card-head">
            <h3 id="scores-provider-title" className="server-settings-card-title">
              Scores provider
            </h3>
            {scores.status === 'ready' &&
              (isSetUp ? (
                <span className="server-settings-badge server-settings-badge-on">Connected</span>
              ) : (
                <span className="server-settings-badge">Not set up</span>
              ))}
          </div>
          <ScoresProviderCard scores={scores} />
        </section>

        <section className="server-settings-card" aria-labelledby="x-api-title">
          <div className="server-settings-card-head">
            <h3 id="x-api-title" className="server-settings-card-title">
              X (Twitter) API
            </h3>
            <span className="server-settings-badge">Not set up</span>
          </div>
          <p className="server-settings-text">Optional. Needed only to follow people on X.</p>
          <Button className="server-settings-change" disabled title="Coming soon">
            Add API key
          </Button>
        </section>
      </div>
    </SettingsSection>
  );
};
