<?php
/**
 * Block editor integration.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */

defined( 'ABSPATH' ) || exit;

/**
 * Loads the paste converter in the post editor.
 */
final class SHPC_Editor {

	/**
	 * Script handle.
	 */
	const HANDLE = 'shpc-editor';

	/**
	 * Hook into WordPress.
	 *
	 * @return void
	 */
	public static function init() {
		add_action( 'enqueue_block_editor_assets', array( __CLASS__, 'enqueue' ) );
	}

	/**
	 * Enqueue the editor script on post editing screens only.
	 *
	 * @return void
	 */
	public static function enqueue() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || 'post' !== $screen->base ) {
			return;
		}

		wp_enqueue_script(
			self::HANDLE,
			SHPC_URL . 'assets/js/editor.js',
			array( SHPC_Plugin::CONVERTER_HANDLE, 'wp-data', 'wp-dom-ready', 'wp-i18n', 'wp-notices', 'wp-url' ),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
		wp_set_script_translations( self::HANDLE, 'shrikant-hindi-paste-converter', SHPC_PATH . 'languages' );
		wp_add_inline_script(
			self::HANDLE,
			'window.shpcSettings = ' . wp_json_encode( SHPC_Plugin::settings() ) . ';',
			'before'
		);
	}
}
