import { createMemo, createSignal, For, Show, useContext } from 'solid-js';
import Modal from './Modal';
import RoundForm, { type RoundFields } from './RoundForm';
import { DataContext } from '../data/store';
import { newId, today, OUTCOME_LABELS, ROUND_TYPE_LABELS, type Application, type Round } from '../data/model';
import { formatDateTime } from '../format';
import { splitRounds } from '../data/upcoming';

/** The rounds of one application with their debriefs: rounds to come first, then past rounds. */
export default function Rounds(props: { application: Application }) {
  const data = useContext(DataContext);
  // Which pop-up is open: 'new', a round id, or none.
  const [editing, setEditing] = createSignal<string | null>(null);

  const rounds = createMemo(() => splitRounds(props.application.rounds, new Date()));

  const change = (edit: (app: Application) => void) => data.updateApplication(props.application.id, edit);

  function remove(round: Round) {
    if (!window.confirm(`Delete this ${ROUND_TYPE_LABELS[round.type].toLowerCase()} round and its debrief?`)) return;
    change((app) => {
      const index = app.rounds.findIndex((r) => r.id === round.id);
      if (index >= 0) app.rounds.splice(index, 1);
    });
    setEditing(null);
  }

  // The round being edited, when the pop-up is open for one.
  const editingRound = () => props.application.rounds.find((r) => r.id === editing());

  // True after a round becomes Failed while the application is active.
  const [offerClose, setOfferClose] = createSignal(false);

  function save(fields: RoundFields) {
    const id = editing();
    const before = props.application.rounds.find((r) => r.id === id);
    if (fields.outcome === 'failed' && before?.outcome !== 'failed' && props.application.result === '') setOfferClose(true);
    change((app) => {
      const target = app.rounds.find((r) => r.id === id);
      if (target) Object.assign(target, fields);
      else app.rounds.push({ id: newId(), ...fields });
    });
    setEditing(null);
  }

  return (
    <section class="card">
      <div class="card-head">
        <h2>Rounds</h2>
        <button type="button" onClick={() => data.startChange(() => setEditing('new'))}>
          Add round
        </button>
      </div>

      <Show when={props.application.rounds.length > 0} fallback={<p class="muted">No rounds yet.</p>}>
        <Show when={rounds().coming.length > 0}>
          <h3 class="rounds-head">Upcoming</h3>
          <div class="rounds">
            <For each={rounds().coming}>{(round) => <RoundView round={round} onEdit={() => data.startChange(() => setEditing(round.id))} />}</For>
          </div>
        </Show>
        <Show when={rounds().past.length > 0}>
          <h3 class="rounds-head">Past</h3>
          <div class="rounds">
            <For each={rounds().past}>{(round) => <RoundView round={round} onEdit={() => data.startChange(() => setEditing(round.id))} />}</For>
          </div>
        </Show>
      </Show>

      <Show when={offerClose()}>
        <Modal title="Round failed" onClose={() => setOfferClose(false)}>
          <div class="form">
            <p>The application is still active. It can close now with the result Rejected.</p>
            <div class="form-actions">
              <span class="spacer" />
              <button type="button" onClick={() => setOfferClose(false)}>
                Keep open
              </button>
              <button
                type="button"
                class="primary"
                onClick={() => {
                  change((app) => {
                    app.result = 'rejected';
                    app.closedDate = today();
                  });
                  setOfferClose(false);
                }}
              >
                Close as Rejected
              </button>
            </div>
          </div>
        </Modal>
      </Show>

      <Show when={editing()}>
        <Modal title={editingRound() ? 'Edit round' : 'Add round'} onClose={() => setEditing(null)}>
          <RoundForm
            round={editingRound()}
            onSave={save}
            onCancel={() => setEditing(null)}
            onDelete={editingRound() ? () => remove(editingRound()!) : undefined}
          />
        </Modal>
      </Show>
    </section>
  );
}

function RoundView(props: { round: Round; onEdit: () => void }) {
  return (
    <article class={['round', { cancelled: props.round.outcome === 'cancelled' }]}>
      <div class="round-head">
        <strong>{ROUND_TYPE_LABELS[props.round.type]}</strong>
        <span class="muted">{props.round.at ? formatDateTime(props.round.at) : 'Not planned'}</span>
        <span class={['tag', props.round.outcome]}>{OUTCOME_LABELS[props.round.outcome]}</span>
        <span class="spacer" />
        <button type="button" onClick={() => props.onEdit()}>
          Edit
        </button>
      </div>
      <Show when={props.round.felt !== null || props.round.difficulty !== null}>
        <p class="scores muted">
          <Show when={props.round.felt !== null}>Felt {props.round.felt}/5</Show>
          <Show when={props.round.felt !== null && props.round.difficulty !== null}> · </Show>
          <Show when={props.round.difficulty !== null}>Difficulty {props.round.difficulty}/5</Show>
        </p>
      </Show>
      <Field label="Questions and answers" text={props.round.questions} />
      <Field label="Thoughts" text={props.round.thoughts} />
    </article>
  );
}

function Field(props: { label: string; text: string }) {
  return (
    <Show when={props.text}>
      <div class="round-field">
        <span class="label">{props.label}</span>
        <p class="prewrap">{props.text}</p>
      </div>
    </Show>
  );
}
