# Changelog

## Unreleased

### Fixes

- Preserve dependency-addition and removal findings when replay input contains a null unused source side.

## [0.6.0](https://github.com/rvagg/depsound-action/compare/v0.5.1...v0.6.0) (2026-12-04)


### ⚠ BREAKING CHANGES

* run review from workflow_run instead of pull_request_target ([#13](https://github.com/rvagg/depsound-action/issues/13))

### Features

* run review from workflow_run instead of pull_request_target ([#13](https://github.com/rvagg/depsound-action/issues/13)) ([f5cc420](https://github.com/rvagg/depsound-action/commit/f5cc4204a6cadc54753599a6db77f6f0629ffa97))

## [0.5.1](https://github.com/rvagg/depsound-action/compare/v0.5.0...v0.5.1) (2026-11-27)


### Bug Fixes

* harden CLI verification and release publishing ([ba993cf](https://github.com/rvagg/depsound-action/commit/ba993cfcb9357da09db926826aeb684991cdbcd9))
* **post:** accept null source sides in one-sided lock changes ([394a2b2](https://github.com/rvagg/depsound-action/commit/394a2b2d4663bb44c8ccf9950ee6b7261f4a8b1c))
* **post:** skip new PR comments when dependencies are unchanged ([#11](https://github.com/rvagg/depsound-action/issues/11)) ([beb23ef](https://github.com/rvagg/depsound-action/commit/beb23efc539d0a7a3a6b6168337bc05818a513de))

## [0.5.0](https://github.com/rvagg/depsound-action/releases/tag/v0.5.0)

See the release notes linked above.
