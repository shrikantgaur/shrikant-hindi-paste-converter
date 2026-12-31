<?php
/**
 * Plugin Name:       Shrikant Hindi Paste Converter
 * Description:       Paste Kruti Dev text from Word into WordPress and it becomes Unicode Hindi. Converts both ways, right in your browser.
 * Version:           1.0.1
 * Requires at least: 6.3
 * Requires PHP:      7.4
 * Author:            Shri Kant Gaur
 * Author URI:        https://profiles.wordpress.org/shrikantgaur/
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       shrikant-hindi-paste-converter
 * Domain Path:       /languages
 *
 * @package Shrikant_Hindi_Paste_Converter
 */

defined( 'ABSPATH' ) || exit;

define( 'SHPC_VERSION', '1.0.1' );
define( 'SHPC_FILE', __FILE__ );
define( 'SHPC_PATH', plugin_dir_path( __FILE__ ) );
define( 'SHPC_URL', plugin_dir_url( __FILE__ ) );

require_once SHPC_PATH . 'includes/class-shpc-plugin.php';

SHPC_Plugin::init();
