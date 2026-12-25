<?php
/**
 * Removes the plugin's settings when the plugin is deleted.
 * Posts are never touched: converted text is the user's content.
 *
 * @package Shrikant_Hindi_Paste_Converter
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

delete_option( 'shpc_settings' );

// "SK ePaper Manager" note closed on the Tools page (per user).
delete_metadata( 'user', 0, 'shpc_hide_epaper_note', '', true );
