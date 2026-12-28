// Supersets: neighbouring exercises that share a `superset` id are done in turns, resting once a round.
// Pure functions on any list of exercises (a workout in progress, a saved one or a plan).

/** The list cut into blocks: one exercise on its own, or a whole superset. */
export function blocksOf(list) {
  const blocks = [];
  for (const ex of list) {
    const block = blocks.at(-1);
    if (ex.superset && block?.[0].superset === ex.superset) block.push(ex);
    else blocks.push([ex]);
  }
  return blocks;
}

const without = ({ superset, ...ex }) => ex;
/** A superset of one is just an exercise. */
export const tidy = (list) => blocksOf(list).flatMap((b) => (b.length > 1 ? b : b.map(without)));

/** The other exercises in the same superset. */
export const partners = (list, ex) => blocksOf(list).find((b) => b.includes(ex))?.filter((e) => e !== ex) || [];

/** Puts `other` (new, or already in the list) at the end of the superset `ex` is in, starting one if needed. */
export function joinSuperset(list, ex, other, newId) {
  const id = ex.superset || newId;
  const rest = list.filter((e) => e !== other).map((e) => (e === ex ? { ...e, superset: id } : e));
  const end = rest.map((e) => e.superset).lastIndexOf(id);
  return tidy([...rest.slice(0, end + 1), { ...other, superset: id }, ...rest.slice(end + 1)]);
}

/** Takes one exercise out, next to the superset it was in. */
export const leaveSuperset = (list, ex) =>
  tidy(blocksOf(list).flatMap((b) => {
    if (!b.includes(ex)) return b;
    const others = b.filter((e) => e !== ex);
    return b[0] === ex ? [without(ex), ...others] : [...others, without(ex)];
  }));

/** Links the exercise at `i` with the one below it, or cuts them apart. */
export function toggleLink(list, i, newId) {
  const blocks = blocksOf(list);
  const at = blocks.findIndex((b) => b.includes(list[i]));
  const block = blocks[at];
  if (block.includes(list[i + 1])) {
    const cut = block.indexOf(list[i]) + 1;
    blocks[at] = [...block.slice(0, cut), ...block.slice(cut).map((e) => ({ ...e, superset: newId }))];
  } else if (blocks[at + 1]) {
    const id = block[0].superset || newId;
    blocks.splice(at, 2, [...block, ...blocks[at + 1]].map((e) => ({ ...e, superset: id })));
  }
  return tidy(blocks.flat());
}

/** Moves within a superset first; from its edge the whole superset moves. Never lands inside another one. */
export function moveExercise(list, ex, by) {
  const blocks = blocksOf(list);
  const at = blocks.findIndex((b) => b.includes(ex));
  const swap = (arr, i) => {
    const next = [...arr];
    if (next[i + by]) [next[i], next[i + by]] = [next[i + by], next[i]];
    return next;
  };
  const i = blocks[at].indexOf(ex);
  if (blocks[at][i + by]) blocks[at] = swap(blocks[at], i);
  else return swap(blocks, at).flat();
  return blocks.flat();
}

/** What to do next: { ex, index }. Supersets go round by round. Null when everything is ticked. */
export function nextSet(list) {
  for (const block of blocksOf(list)) {
    const open = block.map((ex) => ({ ex, index: ex.sets.findIndex((s) => !s.done) })).filter((x) => x.index >= 0);
    if (open.length) return open.reduce((a, b) => (b.index < a.index ? b : a));
  }
  return null;
}

/** True when ticking set `index` of `ex` ends the round, so it is time to rest. */
export const endsRound = (list, ex, index) => partners(list, ex).every((e) => !e.sets[index] || e.sets[index].done);
