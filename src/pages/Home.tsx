import { createMemo, createSignal, For, onSettled, Show, useContext } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import ApplicationDialog from '../components/ApplicationDialog';
import Modal from '../components/Modal';
import Calendar from '../components/Calendar';
import ProgressBar from '../components/ProgressBar';
import { appColor } from '../data/color';
import { DataContext } from '../data/store';
import { RESULT_LABELS, ROUND_TYPE_LABELS, type Application } from '../data/model';
import { assess } from '../data/situation';
import { isOngoing, lastActivity, stageLabel } from '../data/stage';
import { byNextRound, nextRoundOf } from '../data/upcoming';
import { formatDateTime, formatDay } from '../format';
import { loadPrefs, savePref } from '../prefs';
import { situationText } from '../situationText';

const CLOSED_PAGE = 20;
const MINUTE_MS = 60_000;

export default function Home() {
  const data = useContext(DataContext);
  const navigate = useNavigate();
  const [adding, setAdding] = createSignal(false);
  // The first visit to an empty ASAP shows what it is, once.
  const [welcome, setWelcome] = createSignal(!loadPrefs().welcomed && data.doc.applications.length === 0);
  function closeWelcome(add: boolean) {
    savePref('welcomed', true);
    setWelcome(false);
    if (add) setAdding(true);
  }

  // The current time, refreshed every minute, so lines like "within 48 hours"
  // stay true while the page is open.
  const [now, setNow] = createSignal(new Date());
  onSettled(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE_MS);
    return () => clearInterval(timer);
  });

  // Active ones, the latest activity first: untouched ones sink to the bottom.
  const active = createMemo(() =>
    data.doc.applications.filter(isOngoing).sort((a, b) => lastActivity(b).localeCompare(lastActivity(a))),
  );
  // Closed ones, most recently closed first.
  const closed = createMemo(() =>
    data.doc.applications.filter((a) => !isOngoing(a)).sort((a, b) => closedOn(b).localeCompare(closedOn(a))),
  );
  const [shown, setShown] = createSignal(CLOSED_PAGE);

  // Upcoming on: only applications with a round still to come, the soonest first.
  const [upcomingOnly, setUpcomingOnly] = createSignal(loadPrefs().upcomingOnly);
  // Search: company or role contains the text, in active and closed applications.
  const [query, setQuery] = createSignal('');
  const matches = (application: Application) => {
    const text = query().trim().toLowerCase();
    return !text || `${application.company} ${application.role}`.toLowerCase().includes(text);
  };
  const shownActive = createMemo(() => (upcomingOnly() ? byNextRound(active(), now()) : active()).filter(matches));
  const closedMatches = createMemo(() => closed().filter(matches));
  function toggleUpcoming() {
    const next = !upcomingOnly();
    setUpcomingOnly(next);
    savePref('upcomingOnly', next);
  }

  return (
    <div class="home">
      <section class="panel list">
        <div class="list-head">
          <h2>
            Active <span class="count">{active().length}</span>
          </h2>
          <button
            type="button"
            class="toggle small"
            aria-pressed={upcomingOnly() ? 'true' : 'false'}
            title="Show only applications with a round still to come, the soonest first."
            onClick={toggleUpcoming}
          >
            Upcoming
          </button>
          <input
            class="search"
            type="search"
            placeholder="Search"
            aria-label="Search company or role"
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
            onKeyDown={(event) => event.key === 'Escape' && setQuery('')}
          />
          <button type="button" class="primary small" onClick={() => data.startChange(() => setAdding(true))}>
            + Add
          </button>
        </div>
        <div class="cards">
          <For
            each={shownActive()}
            fallback={
              <p class="empty">
                {query().trim() ? 'No active matches.' : upcomingOnly() ? 'No upcoming rounds.' : 'No active applications.'}
              </p>
            }
          >
            {(application) => <Card application={application} now={now()} />}
          </For>
        </div>

        <Show when={query().trim()}>
          <div class="closed">
            <p class="closed-label">
              Closed <span class="count">{closedMatches().length}</span>
            </p>
            <For each={closedMatches()} fallback={<p class="muted">No closed matches.</p>}>
              {(application) => <ClosedRow application={application} />}
            </For>
          </div>
        </Show>

        <Show when={!query().trim() && closed().length > 0}>
          <details
            class="closed"
            open={loadPrefs().closedOpen}
            onToggle={(event) => savePref('closedOpen', event.currentTarget.open)}
          >
            <summary>
              Closed <span class="count">{closed().length}</span>
            </summary>
            <For each={closed().slice(0, shown())}>{(application) => <ClosedRow application={application} />}</For>
            <Show when={closed().length > shown()}>
              <button type="button" class="more" onClick={() => setShown(shown() + CLOSED_PAGE)}>
                Show more
              </button>
            </Show>
          </details>
        </Show>
      </section>

      <Calendar applications={data.doc.applications} now={now()} />

      <Show when={welcome()}>
        <Modal title="ASAP" onClose={() => closeWelcome(false)}>
          <div class="form">
            <p>ASAP records your job applications, their rounds, debriefs and notes.</p>
            <p>
              Your data is in this browser. Download saves it as a file, and Upload loads a file. Sign in with Google
              to keep a copy in your own Google Drive and use it on other devices.
            </p>
            <div class="form-actions">
              <span class="spacer" />
              <button type="button" onClick={() => closeWelcome(false)}>
                Close
              </button>
              <button type="button" class="primary" onClick={() => closeWelcome(true)}>
                Add application
              </button>
            </div>
          </div>
        </Modal>
      </Show>

      <Show when={adding()}>
        <ApplicationDialog onClose={() => setAdding(false)} onSaved={(id) => navigate(`/applications/${id}`)} />
      </Show>
    </div>
  );
}

/** When it ended. Older data may have no closed date: then its last activity. */
function closedOn(application: Application): string {
  return application.closedDate || lastActivity(application);
}

function ClosedRow(props: { application: Application }) {
  return (
    <a class="closed-row" href={`/applications/${props.application.id}`}>
      <span>
        <span style={{ color: appColor(props.application) }}>{props.application.company}</span>
        <span class="muted"> · {props.application.role}</span>
      </span>
      <span class="muted">
        {RESULT_LABELS[props.application.result]}, {formatDay(closedOn(props.application))}
      </span>
    </a>
  );
}

function Card(props: { application: Application; now: Date }) {
  const assessment = () => assess(props.application, props.now);
  const text = () => situationText(assessment(), props.application.appliedDate);
  // The next round, when the line above is about something else.
  const next = () => {
    const round = nextRoundOf(props.application, props.now);
    return round && round.id !== assessment().round?.id ? round : null;
  };
  return (
    <a class="app-card" style={{ '--app': appColor(props.application) }} href={`/applications/${props.application.id}`}>
      <div class="app-card-top">
        <span class="app-card-name">
          <strong>{props.application.company}</strong>
          <span class="app-card-role">{props.application.role}</span>
        </span>
        <span class="pill">{stageLabel(props.application)}</span>
      </div>
      <ProgressBar application={props.application} />
      <span class="situation" title={text().hint}>
        {text().line}
      </span>
      <Show when={next()}>
        {(round) => (
          <span class="situation next">
            Next: {ROUND_TYPE_LABELS[round().type]} · {formatDateTime(round().at!)}
          </span>
        )}
      </Show>
    </a>
  );
}
