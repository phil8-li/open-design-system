import { DS_SECTION_BY_KEY } from "../../ds-nav-registry"
import { DS_TEAM_STATE_LABELS } from "../../ds-team-state-labels"

// Only existing prop-driven specimens. No invented branches or product seams.
const accessStates = new Set(["admin-populated", "member-populated", "with-join-requests", "requests-hidden-from-member"])
const states = DS_SECTION_BY_KEY["right-panel/team-tab"].states
export const TEAM_STATE_GROUPS = [
  { id: "access", label: "Access", states: states.filter(state => accessStates.has(state)) },
  { id: "roster", label: "Roster", states: states.filter(state => !accessStates.has(state)) },
].map(group => ({ ...group, states: group.states.map(id => ({ id, label: DS_TEAM_STATE_LABELS[id] ?? id })) }))
export const TEAM_STATES = TEAM_STATE_GROUPS.flatMap(group => group.states)
