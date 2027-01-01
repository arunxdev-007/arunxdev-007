import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

const user = 'arunxdev-007'
async function get(url) {
  const response = await fetch(url, { headers: url.startsWith('https://api.github.com/') && process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, 'User-Agent': 'profile-refresh' } : { 'User-Agent': 'profile-refresh' }, signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw Error(`${response.status} for ${url}`)
  return response
}
const api = async path => (await get('https://api.github.com/' + path)).json()
const profile = await api('users/' + user)
const repos = []; for (let page = 1;; page++) { const batch = await api('users/' + user + '/repos?type=owner&per_page=100&page=' + page); repos.push(...batch.filter(r => !r.private && r.owner.login.toLowerCase() === user.toLowerCase())); if (batch.length < 100) break }
assert.equal(repos.length, profile.public_repos, 'Incomplete list of public repos')
const languages = {}
for (const repo of repos.filter(r => !r.fork)) {
  languages[repo.name] = await api(`repos/${repo.full_name}/languages`)
}
const counts = {}
for (const [metric, query] of Object.entries({
  commits: 'commits?q=author:' + user,
  prs: 'issues?q=author:' + user + '+is:pr',
  issues: 'issues?q=author:' + user + '+is:issue'
})) {
  const results = await api(`search/${query}+is:public&per_page=1`)
  assert.equal(results.incomplete_results, false)
  counts[metric] = results.total_count
}
const calendar = await get(`https://github.com/users/${user}/contributions`)
const html = await calendar.text()
const total = Number(html.match(/>\s*([\d,]+)\s+contributions?\s+in the last year/)?.[1].replaceAll(',', ''))
const days = {}
for (const [,date,level,count] of html.matchAll(/data-date="([\d-]+)"[^>]*data-level="(\d)"[^>]*><\/td>\s*<tool-tip[^>]*>(No|[\d,]+) contributions? on /g)) {
  const number = count === 'No' ? 0 : Number(count.replaceAll(',', ''))
  assert.equal(number > 0, Number(level) > 0)
  days[date] = [number, Number(level)]
}
const dates = Object.keys(days).sort()
assert(dates.length >= 365 && dates.length <= 371)
const last = dates.at(-1)
assert.equal(last, new Date(calendar.headers.get('date')).toISOString().slice(0,10))
assert.equal(Date.parse(last) - Date.parse(dates[0]), (dates.length - 1) * 86400000)
assert.equal(Object.values(days).reduce((sum,[n]) => sum+n,0), total)
const snapshot = {
  user, from: dates[0], through: last, total,
  activity: Object.fromEntries(dates.filter(d=>days[d][0]).map(d=>[d,days[d]])),
  repos: repos.length, stars: repos.filter(r=>!r.fork).reduce((s,r)=>s+r.stargazers_count,0),
  followers: profile.followers, ...counts, languages
}
// Replace the local snapshot only after all sources agree.
writeFileSync(new URL('github.json',import.meta.url),JSON.stringify(snapshot,null,2)+'\n')
console.log(last, total, 'contributions on', Object.keys(snapshot.activity).length, 'days')
