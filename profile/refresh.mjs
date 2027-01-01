import './fetch.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const file = new URL('github.json', import.meta.url)
const data = JSON.parse(readFileSync(file, 'utf8'))
const user = data.user
const headers = { 'User-Agent': 'profile-refresh' }
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN
const api = async path => { const r = await fetch('https://api.github.com/' + path, {headers, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw new Error('GitHub API: ' + r.status); return r.json() }
const repos = []; for (let page = 1;; page++) { const batch = await api('users/' + user + '/repos?type=owner&per_page=100&page=' + page); repos.push(...batch.filter(r => !r.private && r.owner.login.toLowerCase() === user.toLowerCase())); if (batch.length < 100) break }
assert.equal(repos.length, data.repos)
const clean = s=>String(s||'').replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim()
const described = r => { const s = clean(r.description || 'Public repository on GitHub'); const first = s.length <= 30 ? s : s.slice(0,30).replace(/\s+\S*$/, ''); const rest = s.slice(first.length).trim(); const second = rest.length <= 30 ? rest : rest.slice(0,29).replace(/\s+\S*$/, '') + '…'; return [first, second] }
const langs = r=>Object.keys(data.languages[r.name] || {}).sort((a,b)=>data.languages[r.name][b]-data.languages[r.name][a])
const projects = repos.filter(r=>r.name.toLowerCase()!==user.toLowerCase()).sort((a,b)=>b.created_at.localeCompare(a.created_at))
data.projects = projects.map(r=>[r.name,...described(r),langs(r)[0]||'GitHub',...langs(r).slice(1,3)])
const query = 'author:' + user + ' user:' + user + ' is:public'
const recent = await api('search/commits?q=' + encodeURIComponent(query) + '&sort=author-date&order=desc&per_page=3')
assert.equal(recent.incomplete_results, false)
const fmt = d=>new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})
const publicCommits = recent.items.filter(c=>!c.repository.private && c.repository.owner.login.toLowerCase()===user.toLowerCase())
data.log = publicCommits.map(c=>[c.sha.slice(0,7),Array.from(clean(c.commit.message.split('\n')[0])).slice(0,55).join(''),fmt(c.commit.author.date),c.repository.name])
writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
await import('./render.mjs')
