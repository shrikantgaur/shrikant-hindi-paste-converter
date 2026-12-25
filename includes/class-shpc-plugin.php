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
	 * Hook into WordPress.
	 *
	 * @return void
	 */
	public static function init() {
		add_action( 'init', array( __CLASS__, 'register_scripts' ) );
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
