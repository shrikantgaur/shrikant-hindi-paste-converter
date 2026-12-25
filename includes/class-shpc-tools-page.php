<?php
/**
 * Tools → Hindi Converter.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */

defined( 'ABSPATH' ) || exit;

/**
 * The converter page, for everyone who can write posts.
 */
final class SHPC_Tools_Page {

	/**
	 * Page slug (tools.php?page=…).
	 */
	const SLUG = 'shrikant-hindi-paste-converter';

	/**
	 * Script handle.
	 */
	const HANDLE = 'shpc-tools';

	/**
	 * User meta: the SK ePaper Manager note was closed.
	 */
	const HIDE_META = 'shpc_hide_epaper_note';

	/**
	 * AJAX action / nonce action for closing that note.
	 */
	const DISMISS = 'shpc_dismiss_epaper_note';

	/**
	 * Hook suffix of the page.
	 *
	 * @var string
	 */
	private static $hook = '';

	/**
	 * Hook into WordPress.
	 *
	 * @return void
	 */
	public static function init() {
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
		add_action( 'wp_ajax_' . self::DISMISS, array( __CLASS__, 'dismiss' ) );
	}

	/**
	 * Whether to show the SK ePaper Manager note: not when that plugin is
	 * already active, and not after the user closed it.
	 *
	 * @return bool
	 */
	public static function show_epaper_note() {
		return ! defined( 'SK_EPAPER_VERSION' ) && ! get_user_meta( get_current_user_id(), self::HIDE_META, true );
	}

	/**
	 * Remember that the user closed the note.
	 *
	 * @return void
	 */
	public static function dismiss() {
		check_ajax_referer( self::DISMISS );
		if ( ! current_user_can( 'edit_posts' ) ) {
			wp_send_json_error( null, 403 );
		}
		update_user_meta( get_current_user_id(), self::HIDE_META, 1 );
		wp_send_json_success();
	}

	/**
	 * Add the page under Tools.
	 *
	 * @return void
	 */
	public static function menu() {
		$hook       = add_management_page(
			__( 'Hindi Converter', 'shrikant-hindi-paste-converter' ),
			__( 'Hindi Converter', 'shrikant-hindi-paste-converter' ),
			'edit_posts',
			self::SLUG,
			array( __CLASS__, 'render' )
		);
		self::$hook = $hook ? $hook : '';
	}

	/**
	 * Scripts for the page.
	 *
	 * @param string $hook_suffix Current admin page.
	 * @return void
	 */
	public static function enqueue( $hook_suffix ) {
		if ( ! self::$hook || self::$hook !== $hook_suffix ) {
			return;
		}
		wp_enqueue_script(
			self::HANDLE,
			SHPC_URL . 'assets/js/tools.js',
			array( SHPC_Plugin::PASTE_HANDLE, 'wp-a11y', 'wp-i18n' ),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
		wp_set_script_translations( self::HANDLE, 'shrikant-hindi-paste-converter', SHPC_PATH . 'languages' );
		wp_add_inline_script( SHPC_Plugin::CONVERTER_HANDLE, SHPC_Plugin::inline_settings(), 'before' );
		wp_enqueue_style( SHPC_Plugin::STYLE_HANDLE, SHPC_URL . 'assets/css/common.css', array(), SHPC_VERSION );
	}

	/**
	 * The page.
	 *
	 * @return void
	 */
	public static function render() {
		if ( ! current_user_can( 'edit_posts' ) ) {
			return;
		}
		?>
		<div class="wrap shpc-tools">
			<h1><?php esc_html_e( 'Hindi Converter', 'shrikant-hindi-paste-converter' ); ?></h1>
			<p><?php esc_html_e( 'Convert between Kruti Dev and Unicode Hindi. Everything happens in your browser: the text is not sent anywhere.', 'shrikant-hindi-paste-converter' ); ?></p>
			<?php if ( self::show_epaper_note() ) : ?>
				<div class="notice notice-info inline is-dismissible shpc-epaper-note" data-action="<?php echo esc_attr( self::DISMISS ); ?>" data-nonce="<?php echo esc_attr( wp_create_nonce( self::DISMISS ) ); ?>">
					<p>
						<?php esc_html_e( 'Does your newspaper also come out in print? SK ePaper Manager, a free plugin by the same author, shows each edition on your site as a page-by-page ePaper.', 'shrikant-hindi-paste-converter' ); ?>
						<?php if ( current_user_can( 'install_plugins' ) ) : ?>
							<a href="<?php echo esc_url( admin_url( 'plugin-install.php?s=sk-epaper-manager&tab=search&type=term' ) ); ?>"><?php esc_html_e( 'Find it in Add Plugins', 'shrikant-hindi-paste-converter' ); ?></a>
						<?php else : ?>
							<a href="https://wordpress.org/plugins/sk-epaper-manager/" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'See it on WordPress.org', 'shrikant-hindi-paste-converter' ); ?><span class="screen-reader-text"> <?php esc_html_e( '(opens in a new tab)', 'shrikant-hindi-paste-converter' ); ?></span></a>
						<?php endif; ?>
					</p>
				</div>
			<?php endif; ?>
			<?php if ( current_user_can( 'manage_options' ) ) : ?>
				<p class="description">
					<?php
					printf(
						/* translators: %s: link to Settings → Writing. */
						esc_html__( 'Paste options for the editor: %s', 'shrikant-hindi-paste-converter' ),
						'<a href="' . esc_url( admin_url( 'options-writing.php#' . SHPC_Settings::SECTION ) ) . '">' . esc_html__( 'Settings → Writing', 'shrikant-hindi-paste-converter' ) . '</a>'
					);
					?>
				</p>
			<?php endif; ?>

			<div class="shpc-tools__tabs" role="group" aria-label="<?php esc_attr_e( 'Direction', 'shrikant-hindi-paste-converter' ); ?>">
				<button type="button" class="button button-primary" data-dir="k2u" aria-pressed="true"><?php esc_html_e( 'Kruti Dev → Unicode', 'shrikant-hindi-paste-converter' ); ?></button>
				<button type="button" class="button" data-dir="u2k" aria-pressed="false"><?php esc_html_e( 'Unicode → Kruti Dev (for the print desk)', 'shrikant-hindi-paste-converter' ); ?></button>
			</div>

			<div class="shpc-tools__panes">
				<div class="shpc-tools__pane">
					<label for="shpc-input" class="shpc-tools__label" data-k2u="<?php esc_attr_e( 'Kruti Dev text', 'shrikant-hindi-paste-converter' ); ?>" data-u2k="<?php esc_attr_e( 'Unicode Hindi', 'shrikant-hindi-paste-converter' ); ?>"><?php esc_html_e( 'Kruti Dev text', 'shrikant-hindi-paste-converter' ); ?></label>
					<textarea id="shpc-input" class="large-text" rows="14" spellcheck="false"></textarea>
					<p class="description"><span><?php esc_html_e( 'Paste from Word, WhatsApp or anywhere', 'shrikant-hindi-paste-converter' ); ?></span> <span id="shpc-count" aria-live="polite"></span></p>
				</div>
				<div class="shpc-tools__pane">
					<label for="shpc-output" class="shpc-tools__label" data-k2u="<?php esc_attr_e( 'Unicode Hindi', 'shrikant-hindi-paste-converter' ); ?>" data-u2k="<?php esc_attr_e( 'Kruti Dev text', 'shrikant-hindi-paste-converter' ); ?>"><?php esc_html_e( 'Unicode Hindi', 'shrikant-hindi-paste-converter' ); ?></label>
					<textarea id="shpc-output" class="large-text is-hindi" rows="14" readonly></textarea>
					<p class="description shpc-tools__missing" id="shpc-missing" hidden></p>
				</div>
			</div>

			<p class="shpc-tools__actions">
				<button type="button" class="button" id="shpc-clear"><?php esc_html_e( 'Clear', 'shrikant-hindi-paste-converter' ); ?></button>
				<button type="button" class="button button-primary" id="shpc-copy"><?php esc_html_e( 'Copy', 'shrikant-hindi-paste-converter' ); ?></button>
				<button type="button" class="button-link" id="shpc-report"><?php esc_html_e( 'Report a wrong conversion', 'shrikant-hindi-paste-converter' ); ?></button>
			</p>
			<p id="shpc-status" role="status"></p>
			<noscript><p><?php esc_html_e( 'The converter needs JavaScript.', 'shrikant-hindi-paste-converter' ); ?></p></noscript>
		</div>
		<?php
	}
}
