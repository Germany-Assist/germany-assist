# Repository instructions

## Delivery policy — always commit, push and deploy

Every code change in this repository is finished only when it is verified,
committed, pushed to `main`, and the production deployment has succeeded.

After making changes:

1. **Verify before committing**
   ```bash
   cd client && npm run i18n:check
   cd client && npx eslint src
   cd client && npm run build
   cd client && npx playwright test --reporter=line --workers=2
   ```
   Also run `node --check` on changed server files. Do not commit known
   failures; fix them or report the exact blocker.

2. **Commit all related changes**
   - Use a Conventional Commit message.
   - Never commit secrets, `.env` files, logs, or `server/public` build output.
   - Do not leave unrelated working-tree changes behind: if another session or
     agent produced changes, review them and include them in the delivery or
     explicitly report them as blocked.

3. **Push to `main`**
   ```bash
   git push origin main
   ```
   `main` is the deploy branch. Do not deploy from another branch.

4. **Deploy and monitor**
   - Pushing to `main` triggers `.github/workflows/deploy.yml`.
   - Watch the workflow until both `staging` and `deploy-droplet` succeed:
     ```bash
     gh run list --branch main --limit 3
     gh run watch <run-id>
     ```
   - If CI fails, fix the problem, commit, push again, and keep watching. Do not
     claim a deployment succeeded until the workflow is green.

5. **Verify production**
   - Confirm `https://germany-assist.com/` and the affected page load.
   - Confirm `https://germany-assist.com/health` responds.
   - For provider changes, sign in with the provider demo account and walk the
     affected route.

If any step is blocked (no push access, CI failure, server unreachable), stop
and report the exact step and error instead of leaving the change half-delivered.

For infrastructure details, test accounts, SSH, nginx and compose commands, use
the `deployment` skill in `.agents/skills/deployment/`.
