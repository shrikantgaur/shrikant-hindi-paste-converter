# WordPress.org review checklist

Lessons from the WordPress.org Plugins Team review of this plugin (round 1, 17 Nov 2026), plus the rules we already follow. Check every item before submitting or releasing an update. **Fix every occurrence of a pattern, not only the examples a reviewer quotes.**

Not shipped: this file is left out of the zip by `bin/build-zip.sh`.

## 1. Name and slug (Guideline 17)
- [ ] The name starts with a **coined, distinctive brand**, followed by search keywords: `Newsglot – Multilingual News Toolkit`.
- [ ] No similar names among WordPress.org **plugins and themes** or elsewhere on the web. Check meaning and lookalikes, not just the exact slug. (Round 1: "NewsHub" was rejected because of the existing "News Hub" theme.)
- [ ] No trademarks, no generic names, no "-Press" blends (they read as a WordPress portmanteau).
- [ ] The slug is permanent after approval. To change it during review, **state the new slug explicitly** in the reply.

- [ ] Text domain = the slug on the review page, exactly (reviewers may assign it). Folder, main file `slug/slug.php`, `Text Domain` header, every i18n call, the .pot name and phpcs `text_domain` all match. *(round 2)*

## 2. Scripts and styles
- [ ] No `<style>` or `<script>` tags printed in PHP.
- [ ] Use `wp_enqueue_style()` / `wp_enqueue_script()` on `admin_enqueue_scripts` / `wp_enqueue_scripts`, or `wp_add_inline_style()` / `wp_add_inline_script()`.
- [ ] JSON-LD uses `wp_print_inline_script_tag( $json, array( 'type' => 'application/ld+json' ) )`.

## 3. Input: sanitize on receipt
- [ ] Every `$_POST` / `$_GET` / `$_REQUEST` / `$_COOKIE` / `$_SERVER` / `$_FILES` read is sanitized **where it is read**, never "later in validate()".
  - Scalars: `sanitize_text_field( wp_unslash( … ) )` (or `absint`, `sanitize_key`, `esc_url_raw`…), **then** any strict custom validator.
  - Arrays: `map_deep( wp_unslash( $_POST['x'] ), 'sanitize_text_field' )`. Use `wp_kses_post` or a kses callback when HTML is allowed.
- [ ] Array **keys** are checked against known values; unknown keys are ignored.

## 4. Requests: nonce and capability
- [ ] Every state change (admin-post, AJAX, form, REST) checks a nonce **and** `current_user_can()`.
- [ ] The capability fits the data: site-wide data needs `edit_others_posts` or `manage_options`, not `edit_posts`.

- [ ] `$_GET` that changes what gets saved (e.g. a `?lang=` prefill) also needs `wp_nonce_url()` on the link + `wp_verify_nonce()` + a capability. *(round 2)*

## 5. Core files
- [ ] No `require ABSPATH . WPINC …` for classes WordPress already loads (e.g. MO/POMO).
- [ ] `wp-admin/includes/{file,media,image}.php` are loaded only right before `download_url()` / `media_handle_sideload()`.

## 6. Admin UI (Guideline 11)
- [ ] The top-level menu uses the default position (`null`). No 3 or 25, nothing that competes with the core menus.
- [ ] Notices appear only on the Plugins screen (after activation) and on the plugin's own pages.
- [ ] Notices are always dismissible, with no dashboard-wide prompts, nags or upsells.

## 7. Readme, privacy and external services
- [ ] Every outbound HTTP request is disclosed under `== External services ==`, with:
  - what is requested and when
  - why
  - what it shares (the **server IP and user agent** count, even for image downloads)
  - links to the service's terms and privacy policy
  - how to avoid it
- [ ] The Privacy section is exact. Never write "no data is sent to third parties" if any request goes out.
- [ ] Cookies and IP handling are described, with suggested text added via `wp_add_privacy_policy_content()`.

## 8. Robustness
- [ ] Long admin jobs (imports, removals) run in **small AJAX batches** with progress, never in one long request.
- [ ] Nothing loads remotely on the front end. No tracking without opt-in.
- [ ] Nothing is locked behind a paywall or trial (Guidelines 5–6).

- [ ] Remove/undo/reset never erases data edited after the plugin wrote it: fingerprint what you wrote, restore only while unchanged (options, theme mods, menu locations, menus, images in use). *(round 3)*
- [ ] Tested on a clean install with `WP_DEBUG` on (Playground blueprint `defineWpConfigConsts`). *(round 3)*

## 9. Before every upload
- [ ] `vendor/bin/phpcs` shows 0 errors and 0 warnings, and PHPCompatibility passes for 7.4+.
- [ ] The full test suite passes.
- [ ] `bin/build-zip.sh`, then install **only the zip** on a clean site (Playground) and run **Plugin Check** there.
- [ ] Activate it, run the setup wizard, and remove the demo, with no PHP notices.
- [ ] Reply to the reviewer **in the same email thread**: short, no change list, and state any slug change.
