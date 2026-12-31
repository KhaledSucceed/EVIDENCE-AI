"""Count the repository's development history for the story's last slide.

  python tools/story_stats.py           ask GitHub and write arrival-stats.mjs
  python tools/story_stats.py --check   recount the commits from this clone

The first form needs the GitHub command line tool, signed in. Pushes are the "push"
entries in the repository's activity log. A merge or a new branch has its own kind
of entry and is not counted as a push. Commits are those on main, merges included.
"""
from collections import Counter
from pathlib import Path
import json, subprocess, sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'app/Studio/dive/inside/scene/arrival-stats.mjs'
REPO = 'repos/KhaledSucceed/EVIDENCE-AI'


def run(*a):
    return subprocess.run(a, cwd=ROOT, check=True, capture_output=True, text=True).stdout


def ask(path, pick):
    return [json.loads(l) for l in run('gh', 'api', '--paginate', f'{REPO}/{path}', '--jq', f'.[]|{pick}|@json').splitlines()]


def commits(sha):
    """Every commit on main, oldest first."""
    return run('git', 'log', '--reverse', '--topo-order', '--format=%H', sha).split()


def read():
    return json.loads(OUT.read_text(encoding='utf-8').split('export default ', 1)[1].rstrip().rstrip(';'))


def count():
    run('git', 'fetch', '-q', 'origin')
    sha = run('git', 'rev-parse', 'origin/main').strip()
    kinds = Counter(ask('activity?per_page=100', '.activity_type'))
    pulls = ask('pulls?state=all&per_page=100', '[.merged_at,.merge_commit_sha]')
    each = commits(sha)
    # Where in the row of commits a pull request was merged.
    gold = sorted(each.index(c) for at, c in pulls if at)
    return dict(main=sha, commits=len(each), pushes=kinds['push']+kinds['force_push'], pulls=len(pulls), merged=len(gold),
                branches=kinds['branch_creation'], gold=gold)


if __name__ == '__main__':
    if '--check' in sys.argv:
        s = read()
        each = commits(s['main'])
        if len(each) != s['commits']:
            sys.exit('The commits on the slide do not match this clone.')
        if len(s['gold']) != s['merged'] or any(len(run('git', 'log', '-1', '--format=%P', each[k]).split()) < 2 for k in s['gold']):
            sys.exit('The merged pull requests do not match this clone.')
        print(f"{s['commits']} commits and {s['merged']} merged pull requests match this clone.")
    else:
        s = count()
        OUT.write_text('/* Written by tools/story_stats.py. Run it again to refresh the numbers. */\nexport default '+json.dumps(s)+';\n', encoding='utf-8')
        print(json.dumps(s))
