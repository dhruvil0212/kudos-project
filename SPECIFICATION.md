# Kudos Feature Specification

## 1. Feature Overview

The Kudos feature allows employees to select a colleague, compose a short appreciation message, and submit that recognition to a shared dashboard feed. Submitted kudos are visible publicly when they are approved by default, while administrator moderation permits hiding, restoring, or permanently deleting inappropriate entries.

## 2. User Stories

- As an employee, I want to select a colleague from a list and give kudos so I can recognize their contribution.
- As an employee, I want to see recent kudos in the public feed so I can celebrate team achievements.
- As an administrator, I want to view hidden kudos so I can review content that has been removed from the public feed.
- As an administrator, I want to hide inappropriate kudos so they no longer appear in the public feed.
- As an administrator, I want to restore hidden kudos so they can be made visible again after review.
- As an administrator, I want to permanently delete inappropriate kudos so that unacceptable content is removed from the system.
- As an administrator, I want to hide or delete inappropriate kudos messages so that inappropriate content can be removed from the public feed.

## 3. Functional Requirements

- The UI must present a colleague selector with valid employee options.
- The UI must provide a message input field for short appreciation text, limited to a reasonable maximum length.
- Users must be able to submit kudos only after selecting a colleague and entering a non-empty message.
- Submitted kudos must be stored persistently so the public feed retains entries across reloads.
- The public feed must show recent kudos in reverse chronological order.
- The public feed must display only kudos whose visibility flag is set to true.
- Administrators must be able to enter a moderation mode or access moderation controls.
- Administrators must be able to hide a visible kudos by setting its visibility flag to false.
- Administrators must be able to restore a hidden kudos by setting its visibility flag to true.
- Administrators must be able to permanently delete a kudos entry from storage.
- Deletion must be a separate permanent action, not a visibility toggle.
- The public feed must exclude kudos with `is_visible = FALSE`.

## 4. Acceptance Criteria

### Employee functionality
- Given an employee opens the kudos dashboard, when they select a colleague and enter a message, then they can submit kudos and see it appear in the public feed.
- Given an employee opens the public feed, when recent kudos exist, then they see kudos ordered from newest to oldest.
- Given an employee submits kudos without a selected recipient or without a message, when they try to submit, then the form prevents submission and displays an error message.

### Administrator functionality
- Given an administrator is in moderation mode, when they view hidden kudos, then hidden entries are displayed separately from the public feed.
- Given an administrator identifies inappropriate kudos, when they hide the entry, then the kudos no longer appears in the public feed.
- Given an administrator has hidden a kudos entry, when they restore it, then it reappears in the public feed.
- Given an administrator identifies an inappropriate kudos, when they permanently delete it, then the entry is removed from storage and cannot reappear.
- Given the public feed is rendered, when a kudos has `is_visible = FALSE`, then it is not shown in the public feed.

## 5. Technical Design

### Frontend
- The dashboard includes a kudos submission form with colleague selection and message input.
- The dashboard includes a public feed area showing recent visible kudos.
- Administrator moderation controls allow hiding, restoring, and deleting kudos.
- The form validates required fields and surface errors for missing recipient or missing message.

### Storage / API behavior
- Kudos records are persisted in storage and include a visibility flag.
- New kudos are created with `is_visible = TRUE` by default.
- The public feed query is restricted to visible kudos only.
- Moderation updates the `is_visible` field for hide/restore behavior.
- Permanent deletion removes the kudos record from storage completely.

### Feed behavior
- Only kudos where `is_visible = TRUE` appear in the public feed.
- Hidden kudos remain stored but are excluded from the public display.
- The feed is refreshed after kudos submission, hiding, restoring, or deletion.

### Moderation behavior
- Hiding kudos sets `is_visible = FALSE` and removes the entry from the public feed.
- Restoring kudos sets `is_visible = TRUE` and returns the entry to the public feed.
- Permanent deletion removes the kudos record completely.
- Administrator actions are separate from public user submission flow.

## 6. Database Schema

### Users
- `id` UUID / string, primary key
- `name` string
- `email` string (optional)
- other user metadata as needed

### Kudos
- `id` UUID / string, primary key
- `sender_id` UUID / string, foreign key → `users.id`
- `recipient_id` UUID / string, foreign key → `users.id`
- `message` string / text, not null
- `created_at` timestamp, not null
- `is_visible` boolean NOT NULL DEFAULT TRUE
- `updated_at` timestamp (optional)
- `deleted_at` timestamp or `is_deleted` boolean (optional, if soft delete is supported)

Only kudos records where `is_visible = TRUE` appear in the public feed.

## 7. Edge Cases and Assumptions

- If the colleague list is empty, the submission form should disable submission and show an explanatory message.
- If the message is empty or contains only whitespace, the form must prevent submission and display an error.
- If persistence fails at save time, the app should display an error and preserve the entered content.
- Hidden kudos remain stored for audit and restoration but are not displayed publicly.
- Restoring a hidden kudos should make it visible again immediately.
- Permanent deletion should remove the record entirely and not be reversible.
- Duplicate submissions are treated as separate kudos entries unless otherwise constrained.
- The current user is assumed to be authenticated and available as the sender.
- Self-kudos should be excluded unless explicitly allowed by policy.
