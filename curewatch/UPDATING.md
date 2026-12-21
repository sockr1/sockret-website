# Updating Curewatch

Curewatch (`/curewatch/`) is a tracker of progress toward a cure for type 1 diabetes.
The page is `curewatch/index.html`; everything it shows comes from `curewatch/data.json`.
A weekly Claude run follows this file, edits only `data.json`, and opens a pull request for review.
Nothing is published until the PR is merged.

## Weekly run

1. Branch from `main` as `curewatch/YYYY-MM-DD` (the Monday's date).
2. Search for type 1 diabetes cure and disease-modifying news since `lastUpdated` in `data.json`. Cover at least:
   - every track already in `data.json` (company news, trial registries, conference data)
   - stem-cell and donor islet replacement, hypoimmune or encapsulated cells, gene therapy
   - immunotherapies that prevent, delay or reverse T1D (teplizumab and successors)
   - regulatory decisions (FDA, EMA, and others) and newly started or stopped trials
   - big preclinical papers only if a reputable outlet covers them; tag them `research`
   Skip devices, pumps, CGMs and insulins: they are not cure progress.
3. Only add what a primary or reputable source confirms: a company release, a regulator, a journal,
   a trial registry, or established medical press. Never cite a source you have not opened.
   Do not trust aggregator blogs or AI-written summaries as the source; follow them to the original.
4. Edit `data.json`:
   - Add each real development to `updates` (newest dates are sorted automatically). Fields:
     `date` (YYYY-MM-DD of the event), `tag` (`milestone`, `progress`, `setback` or `research`),
     `track` (a track `id`, or omit), `title` and `body` in `en` and `sv`, and `sources`.
   - Update a track's `stage` (0 Lab, 1 Early trials, 2 Pivotal trial, 3 Filed, 4 Approved),
     `state` (`active` or `stalled`), `status`, `updated` and `sources` when it changed.
   - Keep every track's news links current; the page shows both on the card:
     - `latest` is the newest article about that effort: `date` (the article's), `title` in `en` and `sv`,
       `source` (publisher) and `url`. Check every track each week, even when its `status` has not changed,
       and replace `latest` when there is something newer that you have opened. Link the article itself, not a
       home page. The rules on sources in step 3 apply.
     - `more` is a page that always lists new items (`label` and `url`), usually the company's newsroom.
       Change it only if the page moves or stops working.
   - Add a new track only for an approach that has reached human trials or is unusually important.
     A new track needs `latest` and `more` too.
     `kind` is `cure`, `treatment` (new way to manage, not a cure) or `delay`.
   - Set `lastUpdated` to the run date. Change `verdict` only if something is actually approved as a cure.
5. Tone: plain, calm, no hype. Say the size and limits of a study (one patient, no control group,
   mice only). A press release is the company's own framing; say so where it matters.
   Swedish text should read as natural Swedish, not a word-for-word translation.
6. Check that `data.json` still parses (`python3 -m json.tool curewatch/data.json`).
7. Open a PR to `main` titled `Curewatch: week of YYYY-MM-DD`. In the body, list each change
   with its source link, and note anything you saw but left out and why.
   If nothing new happened, still bump `lastUpdated` and open the PR saying it was a quiet week.
