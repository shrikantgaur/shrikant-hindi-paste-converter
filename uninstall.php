<?php
/**
 * Removes the plugin's settings when the plugin is deleted.
 * Posts are never touched: converted text is the user's content.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

delete_option( 'shpc_settings' );
