/**
 * Server-side rules for a shared pairing. The caller must authenticate the
 * captain, resolve their team membership and save state with an atomic
 * compare-and-swap on revision. Never use a team ID supplied by the client
 * as proof of membership.
 */
function requireId(value, label) {
  if (typeof value !== "string" || !value.trim() || value !== value.trim()) {
    throw new TypeError(`Invalid ${label}`);
  }
  return value;
}

function copyTeam(team) {
  const id = requireId(team.id, "team ID");
  if (!Array.isArray(team.playerIds) || team.playerIds.length === 0) {
    throw new TypeError("Each team needs a roster");
  }
  const playerIds = team.playerIds.map((playerId) => requireId(playerId, "player ID"));
  if (new Set(playerIds).size !== playerIds.length) {
    throw new TypeError("Duplicate player in roster");
  }
  return { id, playerIds };
}

export function createSession({ id, source, tournamentId, roundId, teams }) {
  if (!Array.isArray(teams) || teams.length !== 2) {
    throw new TypeError("A pairing session requires two teams");
  }
  const sides = teams.map(copyTeam);
  const rosterIds = sides.flatMap((team) => team.playerIds);
  if (sides[0].id === sides[1].id ||
      sides[0].playerIds.length !== sides[1].playerIds.length ||
      new Set(rosterIds).size !== rosterIds.length) {
    throw new TypeError("Expected distinct teams with equal, disjoint rosters");
  }
  return {
    id: requireId(id, "session ID"),
    source: requireId(source, "source"),
    tournamentId: requireId(tournamentId, "tournament ID"),
    roundId: requireId(roundId, "round ID"),
    teams: sides,
    revision: 0,
    status: "draft",
    proposal: null,
    confirmedBy: [],
  };
}

function checkWrite(session, captainTeamId, expectedRevision) {
  if (!session.teams.some((team) => team.id === captainTeamId)) {
    throw new Error("Captain does not belong to this session");
  }
  if (session.status === "finalized") {
    throw new Error("Pairing is finalized");
  }
  if (expectedRevision !== session.revision) {
    throw new Error("Session revision is stale");
  }
}

function normalizeMatches(session, matches) {
  const [home, away] = session.teams;
  if (!Array.isArray(matches) || matches.length !== home.playerIds.length) {
    throw new TypeError("Expected one matchup per player");
  }
  const homeRemaining = new Set(home.playerIds);
  const awayRemaining = new Set(away.playerIds);
  const normalized = matches.map(({ homePlayerId, awayPlayerId }) => {
    if (!homeRemaining.delete(homePlayerId) || !awayRemaining.delete(awayPlayerId)) {
      throw new TypeError("Unknown, misplaced or repeated player");
    }
    return { homePlayerId, awayPlayerId };
  });
  const byHome = new Map(normalized.map((match) => [match.homePlayerId, match]));
  return home.playerIds.map((playerId) => byHome.get(playerId));
}

export function proposeMatches(session, { captainTeamId, expectedRevision, matches }) {
  checkWrite(session, captainTeamId, expectedRevision);
  return {
    ...session,
    revision: session.revision + 1,
    proposal: normalizeMatches(session, matches),
    confirmedBy: [],
  };
}

export function confirmMatches(session, { captainTeamId, expectedRevision }) {
  checkWrite(session, captainTeamId, expectedRevision);
  if (!session.proposal) {
    throw new Error("There is no proposal to confirm");
  }
  if (session.confirmedBy.includes(captainTeamId)) {
    return session;
  }
  const confirmedBy = [...session.confirmedBy, captainTeamId];
  return {
    ...session,
    revision: session.revision + 1,
    confirmedBy,
    status: confirmedBy.length === session.teams.length ? "finalized" : "draft",
  };
}

/** Internal export payload. The transport must authorize the requesting integration. */
export function finalizedResult(session) {
  if (session.status !== "finalized") {
    throw new Error("Result is not finalized");
  }
  return {
    sessionId: session.id,
    source: session.source,
    tournamentId: session.tournamentId,
    roundId: session.roundId,
    teamIds: session.teams.map((team) => team.id),
    matches: session.proposal.map((match) => ({ ...match })),
  };
}
