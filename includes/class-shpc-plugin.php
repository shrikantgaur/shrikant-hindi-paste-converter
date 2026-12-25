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
	}

	/**
	 * Settings with defaults filled in and unknown values replaced.
	 *
	 * @return array{paste: string, plain: string, digits: string}
	 */
	public static function settings() {
		$saved    = get_option( self::OPTION, array() );
		$saved    = is_array( $saved ) ? $saved : array();
		$allowed  = array(
			'paste'  => array( 'convert', 'ask', 'off' ),
			'plain'  => array( 'ask', 'off' ),
			'digits' => array( 'keep', 'devanagari' ),
		);
		$settings = array();
		foreach ( $allowed as $key => $values ) {
			$value            = isset( $saved[ $key ] ) ? (string) $saved[ $key ] : '';
			$settings[ $key ] = in_array( $value, $values, true ) ? $value : $values[0];
		}
		return $settings;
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
	}
}
