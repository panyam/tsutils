
Collection of random utils still to be classified.   Some things like efficient priority queue implementations, 
ui helpers, google appengine wrappers etc. 


NOT READY FOR PUBLIC USE.

## CI

CI lives in `scripts/ci.sh`. `make ci` runs every group, and `make ci-test` runs the one group:
the workflows check, `npm install`, `npm run lint` and `npm test`. The workflow in
`.github/workflows/blank.yml` only sets up Node and runs `make ci-test`
(panyam/ci-actions local-ci), and `scripts/local-ci check-workflows` fails if it runs anything
else. `make hooks` installs the pre-push hook, which runs `make prepush` (`tsc --noEmit`
and `npm run lint`) while CI runs on GitHub.
