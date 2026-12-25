# Publishing

The package is ready to publish, but it is not on npm or in the MCP Registry yet.
The registry stores metadata only. It reads the package from npm, so npm comes first.

| Where | Name |
| --- | --- |
| npm | `@ng-sama/magpie-mcp` |
| MCP Registry | `io.github.NG-sama/magpie-mcp` |

The unscoped npm name `magpie-mcp` belongs to an unrelated project. Do not write `npx magpie-mcp` in any instructions: it runs that project's code.

## Before the first release

1. Sign in to https://www.npmjs.com and turn on two-factor authentication.
2. Check that you own the `@ng-sama` scope. The scope must be your npm user name or an npm organization that you own.
3. If you use a different scope, change `name` in `package.json` and `identifier` in `server.json`. A test fails if they differ.

## Check the release

1. Set the same version in `package.json` and in both `version` fields of `server.json`.
2. Run `pnpm typecheck` and `pnpm test`. The tests compare the names and versions in the 2 files.
3. Run `pnpm test:package`. It packs the tarball, installs it in an empty folder and calls the installed server. It needs the network.
4. Run `pnpm validate:server`. It downloads the registry schema and checks `server.json`.
5. Run `pnpm pack --dry-run` and read the file list.

## Publish to npm with provenance

Provenance is a signed link from the package to the commit and workflow that built it.
npm accepts it only from a supported CI service, for example a GitHub-hosted runner. A publish from a laptop has no provenance.
`.github/workflows/publish.yml` does the release. It starts only by hand and only from `main`.
One job runs the checks and packs the tarball. A second job publishes that tarball. Only the second job can sign in to npm, and it runs no code from this repo.

**Warning:** You cannot reuse a published version number, even after you unpublish it.

### First release

npm has no settings page for a package that does not exist yet, so the first release needs a token.

1. Create a granular npm token that expires soon and can write to the scope.
2. Save it as the repository secret `NPM_TOKEN`: run `gh secret set NPM_TOKEN` and paste the token.
3. Open Actions, select `publish` and run it from `main` with `dry-run` checked. Read the file list in the log.
4. Run it again with `dry-run` cleared.
5. Delete the repository secret, then delete the token on npmjs.com.

### Later releases

A trusted publisher lets npm accept this workflow without a stored token. GitHub gives each run a short-lived identity.

**Warning:** A new trusted publisher expires after 2 days if no release succeeds. Add it when the next release is ready.

1. Open the package settings on npmjs.com and add a trusted publisher for GitHub Actions.
2. Enter `NG-sama`, `magpie-mcp` and `publish.yml`. Allow `npm publish`.
3. Set the new version, merge it, and run the workflow from `main`.
4. After it succeeds, select "Require two-factor authentication and disallow tokens" under Publishing access.

Use pnpm in this repo. `devEngines` in `package.json` makes npm commands fail here.

## Verify the npm package

Run these commands outside this repo:

1. Run `npm view @ng-sama/magpie-mcp version mcpName`. `mcpName` must be `io.github.NG-sama/magpie-mcp`.
2. Check that the package page on npmjs.com shows a provenance section.
3. Run `npx -y @ng-sama/magpie-mcp`. It prints `magpie-mcp: ready (stdio)`. Press Ctrl+C to stop it.

## Publish to the MCP Registry

The registry is in preview. Its rules can change, and it can reset its data.

1. Install `mcp-publisher`. See the [registry quickstart](https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/quickstart.mdx).
2. Run `mcp-publisher validate`.
3. Run `mcp-publisher login github` and sign in as `NG-sama`. This login allows names that start with `io.github.NG-sama/`.
4. Run `mcp-publisher publish` in the repo root. The registry compares `mcpName` in the npm package with `name` in `server.json`.
5. Check the listing:

   ```bash
   curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.NG-sama/magpie-mcp"
   ```

## What the package holds

- It ships `dist/`, `sample-registry/`, `skills/` and `THIRD_PARTY_NOTICES.md`, plus the README and the licence. The demo, eval, preview and docs stay out.
- The usage log stays in memory. Set `MAGPIE_USAGE_FILE` to a path to keep it in a file.
- `animejs` and `@pxlkit/ui-kit` are runtime dependencies, because the server reads their type files. Both versions are exact, because the entries describe those versions.
- `@pxlkit/ui-kit` also installs React and 2 icon packs that have their own asset licence. The server does not serve the icons. See `THIRD_PARTY_NOTICES.md`.
