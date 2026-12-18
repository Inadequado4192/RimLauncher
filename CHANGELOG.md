# Changelog

## [v2.3.0] - 2026-12-18

### Added
- Added a single-instance lock so launching RimLauncher again focuses the existing application window.

### Fixed
- Localized Steam changelog request errors and invalidated stale changelog data when workshop details are refreshed.

## [v2.2.0] - 2026-11-23

### Changed
- Upgraded the Electron runtime from 30 to 45 and updated Electron packaging and update dependencies.

### Fixed
- Updated DevTools extension installation and console logging for the newer Electron APIs.
- Fixed development Content Security Policy connections to the webpack dev server.

## [v2.1.0] - 2026-11-22

### Added
- Added launch and stop controls for the RimWorld process, including live running-state detection.

### Changed
- Improved update indicators and handling for mod update states.
- Marked macOS as unsupported and removed macOS from release builds.

### Fixed
- Fixed Markdown formatting in application update release notes.

## [v2.0.0] - 2026-11-16

### Changed
- Completely restructured the project architecture.
- Improved application performance.
- Updated configuration and mod pack formats. Previous configurations and mod packs are no longer compatible.

## [v1.0.3] - 2025-09-16

### Added
- Added ability to split search by lists.
- Added ability to switch icon types (by type or custom icon).

### Changed
- Reduced UI size.
- Navigation through the list of modes has been slightly improved.
- Added support for Ctrl / Shift keys to select multiple modes.
- Attempt to improve startup performance.

### Fixed
- Improved error handling.


## [v1.0.2] - 2025-09-13

### Added
- Possibility to delete local mods

### Fixed
- Partially fix incorrect reading of Repo/User/Tree data when reading a git repository
- Minor improvements

## [v1.0.1] - 2025-09-07

### Fixes
- Updating modifications from git now works correctly.

## [v1.0.0] - 2025-09-05

🎉 Initial Release

First stable version of the project, ready to use.

### Known issues
- Updating mods from git may not work properly.