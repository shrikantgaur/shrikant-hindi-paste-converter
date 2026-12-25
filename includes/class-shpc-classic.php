<?php
/**
 * Classic Editor integration.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */

defined( 'ABSPATH' ) || exit;

/**
 * Loads the paste converter on the Classic Editor screen.
 */
final class SHPC_Classic {

	/**
	 * Script handle.
	 */
	const HANDLE = 'shpc-classic';

	/**
	 * Hook into WordPress.
	 *
	 * @return void
	 */
	public static function init() {
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
		add_filter( 'mce_external_plugins', array( __CLASS__, 'mce_plugin' ) );
		add_filter( 'mce_buttons', array( __CLASS__, 'mce_button' ) );
	}

	/**
	 * Is this the post editing screen with the Classic Editor?
	 *
	 * @return bool
	 */
	private static function is_classic_screen() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		return $screen && 'post' === $screen->base && ! $screen->is_block_editor();
	}

	/**
	 * Enqueue the scripts.
	 *
	 * @return void
	 */
	public static function enqueue() {
		if ( ! self::is_classic_screen() ) {
			return;
		}

		wp_enqueue_script(
			SHPC_Plugin::FIELDS_HANDLE,
			SHPC_URL . 'assets/js/fields.js',
			array( SHPC_Plugin::PASTE_HANDLE, 'wp-i18n' ),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
		wp_set_script_translations( SHPC_Plugin::FIELDS_HANDLE, 'shrikant-hindi-paste-converter', SHPC_PATH . 'languages' );

		wp_enqueue_script(
			self::HANDLE,
			SHPC_URL . 'assets/js/classic.js',
			array( SHPC_Plugin::FIELDS_HANDLE, 'quicktags', 'wp-a11y', 'wp-api-fetch', 'wp-i18n', 'wp-url' ),
			SHPC_VERSION,
			array( 'in_footer' => true )
		);
		wp_set_script_translations( self::HANDLE, 'shrikant-hindi-paste-converter', SHPC_PATH . 'languages' );
		wp_add_inline_script( SHPC_Plugin::CONVERTER_HANDLE, SHPC_Plugin::inline_settings( array( 'shortcodes' => self::shortcodes() ) ), 'before' );

		wp_enqueue_style( SHPC_Plugin::STYLE_HANDLE, SHPC_URL . 'assets/css/common.css', array(), SHPC_VERSION );
	}

	/**
	 * Names of the registered shortcodes, which are never converted.
	 *
	 * @return string[]
	 */
	private static function shortcodes() {
		global $shortcode_tags;
		return is_array( $shortcode_tags ) ? array_values( array_map( 'strval', array_keys( $shortcode_tags ) ) ) : array();
	}

	/**
	 * Add the TinyMCE plugin.
	 *
	 * @param array $plugins TinyMCE plugins: name => URL.
	 * @return array
	 */
	public static function mce_plugin( $plugins ) {
		if ( self::is_classic_screen() && is_array( $plugins ) ) {
			$plugins['shpc'] = add_query_arg( 'ver', SHPC_VERSION, SHPC_URL . 'assets/js/tinymce.js' );
		}
		return $plugins;
	}

	/**
	 * Add the "क ▾" button after Italic.
	 *
	 * @param array $buttons First toolbar row.
	 * @return array
	 */
	public static function mce_button( $buttons ) {
		if ( ! self::is_classic_screen() || ! is_array( $buttons ) ) {
			return $buttons;
		}
		$at = array_search( 'italic', $buttons, true );
		if ( false === $at ) {
			$buttons[] = 'shpc';
		} else {
			array_splice( $buttons, $at + 1, 0, array( 'shpc' ) );
		}
		return $buttons;
	}
}
