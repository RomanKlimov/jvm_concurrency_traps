# Security Policy

Thread Traps is a static educational web app. It does not currently collect
credentials, process payments, or run user-submitted Java code on a server.

## Supported Versions

Security fixes are handled on the `main` branch until a formal release process
exists.

## Reporting a Vulnerability

Please do not open a public issue for a sensitive vulnerability. If the GitHub
repository has private vulnerability reporting enabled, use that first.
Otherwise, contact the maintainer privately through the profile linked from the
repository.

Include:

- A short description of the issue
- Steps to reproduce
- Affected files or routes
- Any known impact

## Dependency Security

Run an audit locally with:

```bash
npm audit
```

Development-server advisories still matter for contributors, but production
hosting should serve only the generated static files from `dist/`.
