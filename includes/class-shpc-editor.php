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
	 * Script handle of the toolbar items and the converter popup.
	 */
	const UI_HANDLE = 'shpc-editor-ui';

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
			SHPC_Plugin::FIELDS_HANDLE,
			SHPC_URL . 'assets/js/fields.js',
			array( SHPC_Plugin::PASTE_HANDLE, 'wp-data', 'wp-i18n' ),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
		wp_set_script_translations( SHPC_Plugin::FIELDS_HANDLE, 'shrikant-hindi-paste-converter', SHPC_PATH . 'languages' );

		wp_enqueue_script(
			self::HANDLE,
			SHPC_URL . 'assets/js/editor.js',
			array( SHPC_Plugin::FIELDS_HANDLE, 'wp-a11y', 'wp-blocks', 'wp-components', 'wp-data', 'wp-dom-ready', 'wp-element', 'wp-i18n', 'wp-notices', 'wp-preferences', 'wp-url' ),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
		wp_set_script_translations( self::HANDLE, 'shrikant-hindi-paste-converter', SHPC_PATH . 'languages' );
		wp_add_inline_script( SHPC_Plugin::CONVERTER_HANDLE, SHPC_Plugin::inline_settings(), 'before' );

		wp_enqueue_script(
			self::UI_HANDLE,
			SHPC_URL . 'assets/js/editor-ui.js',
			array( self::HANDLE, 'wp-block-editor', 'wp-blocks', 'wp-components', 'wp-data', 'wp-edit-post', 'wp-element', 'wp-commands', 'wp-i18n', 'wp-plugins', 'wp-rich-text' ),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
		wp_set_script_translations( self::UI_HANDLE, 'shrikant-hindi-paste-converter', SHPC_PATH . 'languages' );

		wp_enqueue_style( SHPC_Plugin::STYLE_HANDLE, SHPC_URL . 'assets/css/common.css', array(), SHPC_VERSION );
		wp_enqueue_style( self::HANDLE, SHPC_URL . 'assets/css/editor.css', array( 'wp-components', SHPC_Plugin::STYLE_HANDLE ), SHPC_VERSION );
	}
}
