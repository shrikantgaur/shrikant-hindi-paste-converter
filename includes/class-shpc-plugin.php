<?php
/**
 * Plugin bootstrap.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */

defined( 'ABSPATH' ) || exit;

/**
 * Registers the converter script. The editor, Classic Editor and Tools page
 * integrations (Days 3–6) enqueue it where they need it.
 */
final class SHPC_Plugin {

	/**
	 * Script handle of the converter core.
	 */
	const CONVERTER_HANDLE = 'shpc-converter';

	/**
	 * Script handle of the shared "Kruti Dev text in pasted HTML" code.
	 */
	const PASTE_HANDLE = 'shpc-paste-html';

	/**
	 * Script handle of the "Convert" button next to plain fields.
	 */
	const FIELDS_HANDLE = 'shpc-fields';

	/**
	 * Style handle shared by both editors.
	 */
	const STYLE_HANDLE = 'shpc-common';

	/**
	 * Option that holds the settings.
	 */
	const OPTION = 'shpc_settings';

	/**
	 * Hook into WordPress.
	 *
	 * @return void
	 */
	public static function init() {
		add_action( 'init', array( __CLASS__, 'register_scripts' ) );

		require_once SHPC_PATH . 'includes/class-shpc-editor.php';
		SHPC_Editor::init();

		require_once SHPC_PATH . 'includes/class-shpc-classic.php';
		SHPC_Classic::init();

		require_once SHPC_PATH . 'includes/class-shpc-settings.php';
		SHPC_Settings::init();

		require_once SHPC_PATH . 'includes/class-shpc-tools-page.php';
		SHPC_Tools_Page::init();
	}

	/**
	 * Whether the current user ticked "Always convert text that looks like
	 * Kruti Dev". Kept in the block editor's per-user preferences, so the
	 * choice is the same in both editors.
	 *
	 * @return bool
	 */
	public static function always_convert() {
		global $wpdb;
		$prefs = get_user_meta( get_current_user_id(), $wpdb->get_blog_prefix() . 'persisted_preferences', true );
		return is_array( $prefs ) && ! empty( $prefs['shrikant-hindi-paste-converter']['alwaysConvert'] );
	}

	/**
	 * Inline script with the settings for the editor scripts.
	 *
	 * @param array $extra More values for the scripts.
	 * @return string JavaScript.
	 */
	public static function inline_settings( $extra = array() ) {
		$data           = array_merge( self::settings(), $extra );
		$data['always'] = self::always_convert();
		return 'window.shpcSettings = ' . wp_json_encode( $data ) . ';';
	}

	/**
	 * Allowed values of each setting; the first one is the default.
	 *
	 * @return array<string, string[]>
	 */
	public static function allowed() {
		return array(
			'paste'  => array( 'convert', 'ask', 'off' ),
			'plain'  => array( 'ask', 'off' ),
			'digits' => array( 'keep', 'devanagari' ),
		);
	}

	/**
	 * Clean a settings array: unknown keys dropped, unknown values replaced
	 * by the default.
	 *
	 * @param mixed $input Raw value.
	 * @return array{paste: string, plain: string, digits: string}
	 */
	public static function sanitize( $input ) {
		$input    = is_array( $input ) ? $input : array();
		$settings = array();
		foreach ( self::allowed() as $key => $values ) {
			$value            = isset( $input[ $key ] ) && is_scalar( $input[ $key ] ) ? sanitize_key( (string) $input[ $key ] ) : '';
			$settings[ $key ] = in_array( $value, $values, true ) ? $value : $values[0];
		}
		return $settings;
	}

	/**
	 * Settings with defaults filled in and unknown values replaced.
	 *
	 * @return array{paste: string, plain: string, digits: string}
	 */
	public static function settings() {
		return self::sanitize( get_option( self::OPTION, array() ) );
	}

	/**
	 * Register the converter core so other scripts can depend on it.
	 *
	 * @return void
	 */
	public static function register_scripts() {
		wp_register_script(
			self::CONVERTER_HANDLE,
			SHPC_URL . 'assets/js/converter.js',
			array(),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
		wp_register_script(
			self::PASTE_HANDLE,
			SHPC_URL . 'assets/js/paste-html.js',
			array( self::CONVERTER_HANDLE ),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
	}
}
