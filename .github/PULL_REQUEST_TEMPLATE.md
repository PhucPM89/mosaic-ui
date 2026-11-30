## Summary

- What problem does this PR solve?
- Link related issue(s): `#...`

## Verification Checklist

- [ ] `npm run typecheck` passes
- [ ] `npm test` passes (including `axe-core` / protocol / CLI tests as relevant)
- [ ] `npm run verify:arch` passes (`0` hardcoded colors, `0` `transition: all`, `0` physical RTL CSS, RSC `'use client'`)
- [ ] `npm run verify:size` stays within transitive gzip budgets
- [ ] If UI exports or protocol nodes changed, ran `npm run generate:agent-docs`
