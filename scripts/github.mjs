// Reads public profile numbers from the GitHub GraphQL API. Private repositories are never listed.
async function ask(token, query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'kretek-profile' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.errors) throw new Error(`GitHub GraphQL ${res.status}: ${JSON.stringify(json.errors || json.message || '')}`);
  return json.data.user;
}
const DAYS = 'contributionCalendar { totalContributions weeks { contributionDays { date weekday contributionCount contributionLevel } } }';
const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];

export function streaks(days) {
  let run = 0, best = 0;
  for (const d of days) { run = d.count ? run + 1 : 0; best = Math.max(best, run); }
  // Today may simply not have started yet, so an empty last day does not break the streak.
  let i = days.length - 1, now = 0;
  if (i >= 0 && !days[i].count) i--;
  for (; i >= 0 && days[i].count; i--) now++;
  return { now, best };
}

export async function load(login, token) {
  if (!token) throw new Error('GITHUB_TOKEN is not set');
  const u = await ask(token, `query($login:String!){user(login:$login){createdAt followers{totalCount} pullRequests{totalCount} issues{totalCount}
    contributionsCollection{contributionYears ${DAYS}}}}`, { login });
  if (!u) throw new Error(`no such user: ${login}`);

  const repos = [];
  for (let after = null, more = true; more;) {
    const { repositories: r } = await ask(token, `query($login:String!,$after:String){user(login:$login){repositories(first:100,after:$after,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false,orderBy:{field:PUSHED_AT,direction:DESC}){
      pageInfo{hasNextPage endCursor} nodes{name description stargazerCount primaryLanguage{name} languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`, { login, after });
    for (const n of r.nodes) repos.push({
      name: n.name, description: n.description || '', stars: n.stargazerCount, language: n.primaryLanguage?.name || '',
      languages: n.languages.edges.map((e) => [e.node.name, e.size]),
    });
    more = r.pageInfo.hasNextPage;
    after = r.pageInfo.endCursor;
  }

  let commits = 0, total = 0;
  const all = [];
  const today = new Date().toISOString().slice(0, 10);
  for (const y of u.contributionsCollection.contributionYears) {
    const { contributionsCollection: c } = await ask(token, `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){totalCommitContributions ${DAYS}}}}`,
      { login, from: `${y}-01-01T00:00:00Z`, to: `${y}-12-31T23:59:59Z` });
    commits += c.totalCommitContributions;
    total += c.contributionCalendar.totalContributions;
    for (const w of c.contributionCalendar.weeks) for (const d of w.contributionDays) {
      if (d.date <= today) all.push({ date: d.date, count: d.contributionCount });
    }
  }
  all.sort((a, b) => (a.date < b.date ? -1 : 1));
  const cal = u.contributionsCollection.contributionCalendar;
  return {
    since: u.createdAt.slice(0, 4), followers: u.followers.totalCount, prs: u.pullRequests.totalCount, issues: u.issues.totalCount,
    commits, total, streak: streaks(all), repos, yearTotal: cal.totalContributions,
    weeks: cal.weeks.map((w) => w.contributionDays.map((d) => ({ date: d.date, weekday: d.weekday, count: d.contributionCount, level: Math.max(0, LEVELS.indexOf(d.contributionLevel)) }))),
  };
}
